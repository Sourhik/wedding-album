import jwt from 'jsonwebtoken';
import { Router } from 'express';
import { env } from '../config/env.js';
import { db } from '../db/store.js';
import { requireGuestAccess } from '../middleware/auth.js';
import {
  extractFacesFromBuffer,
  getFaceEngineStatus,
  matchSelfieDescriptors
} from '../services/faceRecognition.js';
import {
  mediaUploadMiddleware,
  saveUploadedMedia,
  selfieUploadMiddleware
} from '../storage/mediaStorage.js';

const router = Router();
router.use(requireGuestAccess);

const VALID_CATEGORIES = new Set(['Bidhhi', 'Haldi', 'Mehendi', 'Wedding', 'Reception']);

function getGuestSessionId(req) {
  const raw = (req.headers['x-guest-session'] || '').toString().trim();
  return raw.slice(0, 80) || 'anonymous';
}

async function enrichWithInteractions(items, guestSession) {
  if (!items || items.length === 0) return [];
  const interactionsMap = await db.getInteractionsMap(items.map((i) => i.id));
  return items.map((item) => {
    const inter = interactionsMap[item.id];
    const likedBy = inter?.likedBy || [];
    const savedBy = inter?.savedBy || [];
    const comments = inter?.comments || [];
    return {
      ...item,
      likesCount: likedBy.length,
      isLiked: likedBy.includes(guestSession),
      isSaved: savedBy.includes(guestSession),
      commentsCount: comments.length,
      latestComments: comments.slice(-2)
    };
  });
}

router.get('/home', async (req, res, next) => {
  try {
    const [settings, albums, approvedPhotos] = await Promise.all([
      db.getSettings(),
      db.listAlbums({ publishedOnly: true }),
      db.listMedia({ status: 'approved', isPublished: true, mediaType: 'photo' })
    ]);

    const countsByCategory = { Bidhhi: 0, Haldi: 0, Mehendi: 0, Wedding: 0, Reception: 0 };
    for (const photo of approvedPhotos) {
      if (countsByCategory[photo.category] !== undefined) {
        countsByCategory[photo.category] += 1;
      }
    }

    const featured = approvedPhotos.filter((m) => m.isFeatured).slice(0, 8);
    const rawPreview = featured.length > 0 ? featured : approvedPhotos.slice(0, 8);
    const memoriesPreview = await enrichWithInteractions(rawPreview, getGuestSessionId(req));

    res.json({
      settings: {
        coupleNames: settings.coupleNames,
        brideName: settings.brideName,
        groomName: settings.groomName,
        weddingDate: settings.weddingDate,
        heroTitle: settings.heroTitle,
        heroSubtitle: settings.heroSubtitle,
        welcomeHeading: settings.welcomeHeading,
        welcomeMessage: settings.welcomeMessage,
        footerCopyright: settings.footerCopyright,
        faceSearchEnabled: settings.faceSearchEnabled,
        quizEnabled: settings.quizEnabled
      },
      albums: albums.map((a) => ({
        ...a,
        photoCount: countsByCategory[a.category] || 0
      })),
      memoriesPreview,
      countsByCategory
    });
  } catch (err) {
    next(err);
  }
});

router.get('/gallery', async (req, res, next) => {
  try {
    const {
      category = 'All',
      albumId = '',
      search = '',
      mediaType = 'photo',
      sort = 'sequence-asc',
      page = '1',
      limit = '48'
    } = req.query;
    const [allItems, albums] = await Promise.all([
      db.listMedia({
        status: 'approved',
        isPublished: true,
        category,
        albumId,
        mediaType: mediaType === 'all' ? '' : mediaType,
        search
      }),
      db.listAlbums({ publishedOnly: true })
    ]);

    // Always place photos first and videos last, then apply selected sort order
    allItems.sort((a, b) => {
      if (a.mediaType !== b.mediaType) {
        return a.mediaType === 'photo' ? -1 : 1;
      }
      if (sort === 'newest') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (sort === 'oldest') {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sort === 'sequence-desc') {
        return (b.title || '').localeCompare(a.title || '', undefined, {
          numeric: true,
          sensitivity: 'base'
        });
      }
      // Default: sequence-asc (natural camera/file sequence)
      return (a.title || '').localeCompare(b.title || '', undefined, {
        numeric: true,
        sensitivity: 'base'
      });
    });

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 48));
    const total = allItems.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const start = (pageNum - 1) * limitNum;
    const pagedItems = allItems.slice(start, start + limitNum);
    const items = await enrichWithInteractions(pagedItems, getGuestSessionId(req));

    res.json({
      items,
      albums,
      total,
      page: pageNum,
      totalPages,
      hasMore: pageNum < totalPages
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- INSTAGRAM-STYLE SAVE, LIKE & COMMENTS ----------------
router.get('/saved', async (req, res, next) => {
  try {
    const guestSession = getGuestSessionId(req);
    const savedIds = await db.listSavedMediaIds(guestSession);
    if (savedIds.length === 0) {
      return res.json({ items: [] });
    }
    const idSet = new Set(savedIds);
    const allApproved = await db.listMedia({ status: 'approved', isPublished: true });
    const filtered = allApproved.filter((m) => idSet.has(m.id));
    const items = await enrichWithInteractions(filtered, guestSession);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/media/:id/like', async (req, res, next) => {
  try {
    const media = await db.getMediaById(req.params.id);
    if (!media || media.status !== 'approved' || !media.isPublished) {
      return res.status(404).json({ error: 'Photo not found.' });
    }
    const result = await db.togglePhotoLike(req.params.id, getGuestSessionId(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/media/:id/save', async (req, res, next) => {
  try {
    const media = await db.getMediaById(req.params.id);
    if (!media || media.status !== 'approved' || !media.isPublished) {
      return res.status(404).json({ error: 'Photo not found.' });
    }
    const result = await db.togglePhotoSave(req.params.id, getGuestSessionId(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/media/:id/comments', async (req, res, next) => {
  try {
    const media = await db.getMediaById(req.params.id);
    if (!media || media.status !== 'approved' || !media.isPublished) {
      return res.status(404).json({ error: 'Photo not found.' });
    }
    const guestSession = getGuestSessionId(req);
    const inter = await db.getPhotoInteraction(req.params.id);
    res.json({
      mediaId: req.params.id,
      likesCount: (inter.likedBy || []).length,
      isLiked: (inter.likedBy || []).includes(guestSession),
      isSaved: (inter.savedBy || []).includes(guestSession),
      comments: inter.comments || [],
      commentsCount: (inter.comments || []).length
    });
  } catch (err) {
    next(err);
  }
});

router.post('/media/:id/comments', async (req, res, next) => {
  try {
    const media = await db.getMediaById(req.params.id);
    if (!media || media.status !== 'approved' || !media.isPublished) {
      return res.status(404).json({ error: 'Photo not found.' });
    }
    const guestName = (req.body?.guestName || '').toString().trim();
    const text = (req.body?.text || '').toString().trim();

    if (guestName.length < 2 || guestName.length > 50) {
      return res.status(400).json({ error: 'Please enter your name (2–50 characters).' });
    }
    if (!text || text.length > 500) {
      return res.status(400).json({ error: 'Please write a comment (up to 500 characters).' });
    }

    const result = await db.addPhotoComment(req.params.id, guestName, text);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/upload', mediaUploadMiddleware.array('files', 15), async (req, res, next) => {
  try {
    const { guestName = '', category = '', caption = '' } = req.body || {};
    const files = req.files || [];

    if (!guestName.trim()) {
      return res.status(400).json({ error: 'Please enter your name.' });
    }
    if (!VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Please select a valid wedding event category.' });
    }
    if (files.length === 0) {
      return res.status(400).json({ error: 'Please choose at least one photo or video to upload.' });
    }

    const albums = await db.listAlbums({ category });
    const targetAlbumId = albums[0]?.id || '';

    const created = [];
    for (const file of files) {
      const stored = await saveUploadedMedia(file, 'photos');
      const media = await db.createMedia({
        title: file.originalname.replace(/\.[^/.]+$/, ''),
        caption: caption.trim(),
        category,
        albumId: targetAlbumId,
        ...stored,
        uploadedBy: guestName.trim(),
        source: 'guest',
        status: 'pending',
        isPublished: false,
        isFeatured: false,
        tags: [category.toLowerCase(), guestName.trim().toLowerCase()],
        taggedPeople: [guestName.trim()]
      });
      created.push(media);
    }

    res.status(201).json({
      message: `${created.length} ${created.length === 1 ? 'memory' : 'memories'} uploaded successfully and sent for family approval.`,
      uploadedCount: created.length
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- FIND ME IN WEDDING PHOTOS ----------------
router.get('/faces/status', async (_req, res, next) => {
  try {
    const [settings, faceIndexes, approvedPhotos] = await Promise.all([
      db.getSettings(),
      db.listFaceIndexes(),
      db.listMedia({ status: 'approved', isPublished: true, mediaType: 'photo' })
    ]);

    const engine = getFaceEngineStatus();
    const indexedPhotosCount = faceIndexes.filter((idx) =>
      approvedPhotos.some((p) => p.id === idx.mediaId)
    ).length;

    res.json({
      enabled: settings.faceSearchEnabled,
      engineReady: engine.configured,
      backend: engine.backend,
      indexedPhotosCount,
      approvedPhotosCount: approvedPhotos.length,
      error: engine.error
    });
  } catch (err) {
    next(err);
  }
});

router.get('/faces/search-by-name', async (req, res, next) => {
  try {
    const q = (req.query.q || '').toString().trim().toLowerCase();
    if (!q) {
      return res.status(400).json({ error: 'Please enter a name to search.' });
    }
    const approvedPhotos = await db.listMedia({
      status: 'approved',
      isPublished: true,
      mediaType: 'photo'
    });

    const matches = approvedPhotos.filter((photo) => {
      const fields = [
        photo.uploadedBy,
        photo.caption,
        photo.title,
        ...(photo.taggedPeople || []),
        ...(photo.tags || [])
      ]
        .join(' ')
        .toLowerCase();
      return fields.includes(q);
    });

    res.json({ matches });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/faces/search-by-selfie',
  selfieUploadMiddleware.single('selfie'),
  async (req, res, next) => {
    try {
      const settings = await db.getSettings();
      if (!settings.faceSearchEnabled) {
        return res.status(403).json({
          error: 'Selfie face search is currently disabled by the wedding host.'
        });
      }

      if (req.body?.consent !== 'true') {
        return res.status(400).json({
          error: 'Explicit consent is required before scanning your selfie.'
        });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'Please upload a clear selfie photo (JPG or PNG).' });
      }

      const engine = getFaceEngineStatus();
      if (!engine.configured) {
        return res.status(503).json({
          error:
            'AI face recognition service is not initialized on the server yet. Please use Search by Name or contact the administrator.',
          setupRequired: true
        });
      }

      // Extract selfie face descriptors strictly in memory (never written to disk)
      const selfieFaces = await extractFacesFromBuffer(req.file.buffer);
      // Clear file buffer reference promptly
      req.file.buffer = null;

      if (selfieFaces.length === 0) {
        return res.status(422).json({
          error:
            'No clear face detected in your selfie. Please try a well-lit, front-facing JPG or PNG photo.'
        });
      }

      const [faceIndexes, approvedPhotos] = await Promise.all([
        db.listFaceIndexes(),
        db.listMedia({ status: 'approved', isPublished: true, mediaType: 'photo' })
      ]);

      const approvedMap = new Map(approvedPhotos.map((p) => [p.id, p]));
      const approvedIndexes = faceIndexes.filter((idx) => approvedMap.has(idx.mediaId));

      const rawMatches = matchSelfieDescriptors(selfieFaces, approvedIndexes);
      const matches = rawMatches
        .map((m) => {
          const photo = approvedMap.get(m.mediaId);
          return photo ? { ...photo, matchConfidence: m.confidence, matchDistance: m.distance } : null;
        })
        .filter(Boolean);

      await db.addConsentLog({
        guestLabel: (req.body?.guestLabel || 'Guest Selfie Scan').toString().slice(0, 60),
        matchesFound: matches.length
      });

      res.json({
        matches,
        indexedPhotosScanned: approvedIndexes.length,
        facesDetectedInSelfie: selfieFaces.length
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/faces/deletion-request', async (req, res, next) => {
  try {
    const { guestName = '', contactInfo = '', reason = '' } = req.body || {};
    if (!guestName.trim()) {
      return res.status(400).json({ error: 'Please provide your name for the deletion request.' });
    }
    const created = await db.createDeletionRequest({
      guestName: guestName.trim(),
      contactInfo: contactInfo.trim(),
      reason: reason.trim()
    });
    res.status(201).json({
      message: 'Your privacy & photo removal request has been recorded for the wedding host.',
      requestId: created.id
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- COUPLE QUIZ & LEADERBOARD ----------------
router.get('/quiz/questions', async (_req, res, next) => {
  try {
    const [settings, questions] = await Promise.all([
      db.getSettings(),
      db.listQuizQuestions()
    ]);

    if (!settings.quizEnabled) {
      return res.status(403).json({ error: 'The couple quiz is currently paused.' });
    }

    res.json({
      questions: questions.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options
      })),
      allowRetakes: settings.quizAllowRetakes
    });
  } catch (err) {
    next(err);
  }
});

router.post('/quiz/submit', async (req, res, next) => {
  try {
    const { guestName = '', answers = {}, sessionId = '' } = req.body || {};
    const trimmedName = guestName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      return res.status(400).json({ error: 'Please enter a valid name (2–50 characters).' });
    }

    const [settings, questions] = await Promise.all([
      db.getSettings(),
      db.listQuizQuestions()
    ]);

    if (!settings.quizEnabled) {
      return res.status(403).json({ error: 'The couple quiz is currently closed.' });
    }
    if (questions.length === 0) {
      return res.status(400).json({ error: 'No quiz questions are configured yet.' });
    }

    const normalizedName = trimmedName.toLowerCase().replace(/\s+/g, ' ');
    const fingerprint = sessionId ? `${sessionId}`.slice(0, 64) : '';

    if (!settings.quizAllowRetakes) {
      const existing = await db.findLeaderboardByNameOrFingerprint(normalizedName, fingerprint);
      if (existing) {
        return res.status(409).json({
          error: `A score for "${existing.guestName}" has already been recorded on the leaderboard.`
        });
      }
    }

    let score = 0;
    const breakdown = questions.map((q) => {
      const selected = Number(answers[q.id]);
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) score += 1;
      return {
        questionId: q.id,
        question: q.question,
        selectedIndex: Number.isInteger(selected) ? selected : -1,
        correctIndex: q.correctIndex,
        isCorrect
      };
    });

    const totalQuestions = questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    const entry = await db.addLeaderboardEntry({
      guestName: trimmedName,
      normalizedName,
      sessionFingerprint: fingerprint,
      score,
      totalQuestions,
      percentage
    });

    const leaderboard = await db.listLeaderboard(50);
    const rank = leaderboard.findIndex((e) => e.id === entry.id) + 1;

    res.status(201).json({
      entry,
      rank,
      score,
      totalQuestions,
      percentage,
      breakdown
    });
  } catch (err) {
    next(err);
  }
});

router.get('/leaderboard', async (_req, res, next) => {
  try {
    const entries = await db.listLeaderboard(10);
    res.json({ entries });
  } catch (err) {
    next(err);
  }
});

// ---------------- WEDDING & RECEPTION PHOTO PUZZLE ----------------
router.get('/puzzle/random', async (req, res, next) => {
  try {
    const excludeId = (req.query.exclude || '').toString().trim();
    const [weddingPhotos, receptionPhotos] = await Promise.all([
      db.listMedia({ status: 'approved', isPublished: true, mediaType: 'photo', category: 'Wedding' }),
      db.listMedia({ status: 'approved', isPublished: true, mediaType: 'photo', category: 'Reception' })
    ]);

    const allValid = [...weddingPhotos, ...receptionPhotos].filter(
      (p) => p.mimeType !== 'image/svg+xml' && !p.url.endsWith('.svg')
    );

    if (allValid.length === 0) {
      return res.status(404).json({ error: 'No Wedding or Reception photos available for puzzle.' });
    }

    const pool =
      excludeId && allValid.length > 1
        ? allValid.filter((p) => p.id !== excludeId)
        : allValid;

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const puzzleToken = jwt.sign(
      { purpose: 'puzzle', mediaId: chosen.id, issuedAt: Date.now() },
      env.jwtSecret,
      { expiresIn: '2h' }
    );

    res.json({
      photo: {
        id: chosen.id,
        title: chosen.title || 'Wedding Memory',
        caption: chosen.caption || `${chosen.category} Memory`,
        category: chosen.category,
        url: chosen.thumbnailUrl || chosen.url,
        fullUrl: chosen.url
      },
      puzzleToken,
      poolCount: allValid.length
    });
  } catch (err) {
    next(err);
  }
});

router.post('/puzzle/submit', async (req, res, next) => {
  try {
    const {
      guestName = '',
      solveTimeMs,
      moves = 1,
      puzzleToken = '',
      sessionId = ''
    } = req.body || {};

    const trimmedName = guestName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      return res.status(400).json({ error: 'Please enter a valid name (2–50 characters).' });
    }

    let decoded;
    try {
      decoded = jwt.verify(puzzleToken, env.jwtSecret);
      if (decoded.purpose !== 'puzzle') throw new Error('Invalid token');
    } catch {
      return res.status(400).json({ error: 'Invalid or expired puzzle session. Please start a new photo.' });
    }

    const timeMs = Math.round(Number(solveTimeMs));
    const moveCount = Math.max(1, Math.round(Number(moves) || 1));
    if (!Number.isFinite(timeMs) || timeMs < 1000 || timeMs > 3600000) {
      return res.status(400).json({ error: 'Invalid puzzle solve time recorded.' });
    }

    const photo = await db.getMediaById(decoded.mediaId);
    const normalizedName = trimmedName.toLowerCase().replace(/\s+/g, ' ');
    const fingerprint = sessionId ? `${sessionId}`.slice(0, 64) : '';

    const { entry, isNewBest } = await db.savePuzzleLeaderboardEntry({
      guestName: trimmedName,
      normalizedName,
      sessionFingerprint: fingerprint,
      solveTimeMs: timeMs,
      moves: moveCount,
      photoId: photo?.id || decoded.mediaId,
      photoTitle: photo?.title || 'Wedding Memory',
      photoCategory: photo?.category || 'Wedding'
    });

    const leaderboard = await db.listLeaderboard(100);
    const rank = leaderboard.findIndex((e) => e.id === entry.id) + 1;

    res.status(201).json({
      entry,
      rank,
      isNewBest,
      totalParticipants: leaderboard.length
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- GUEST EXPERIENCE FEEDBACK ----------------
router.post('/feedback', async (req, res, next) => {
  try {
    const rawComment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    if (!rawComment) {
      return res.status(400).json({ error: 'দয়া করে আপনার মতামত লিখুন।' });
    }
    if (rawComment.length > 2000) {
      return res.status(400).json({ error: 'Feedback must be 2000 characters or less.' });
    }

    const feedback = await db.createFeedback(rawComment);
    res.status(201).json({
      feedback,
      message: 'Feedback submitted successfully.'
    });
  } catch (err) {
    next(err);
  }
});

export default router;
