import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { db, getDbMode } from '../db/store.js';
import { requireAdmin, signAdminToken } from '../middleware/auth.js';
import {
  getFaceEngineStatus,
  indexSingleMediaFaces
} from '../services/faceRecognition.js';
import { syncDriveFolderToStore } from '../services/googleDriveSync.js';
import {
  deleteStoredMedia,
  getStorageStatus,
  mediaUploadMiddleware,
  saveUploadedMedia
} from '../storage/mediaStorage.js';

const router = Router();
const VALID_CATEGORIES = new Set(['Bidhhi', 'Haldi', 'Mehendi', 'Wedding', 'Reception']);

router.post('/login', async (req, res) => {
  const { username = '', password = '' } = req.body || {};
  if (username.trim() !== env.adminUsername || password !== env.adminPassword) {
    return res.status(401).json({ error: 'Invalid administrator username or password.' });
  }
  const token = signAdminToken(username.trim());
  res.json({ token, username: username.trim() });
});

router.use(requireAdmin);

router.get('/overview', async (_req, res, next) => {
  try {
    const [media, albums, leaderboard, faceIndexes, deletionRequests, feedbacks] = await Promise.all([
      db.listMedia(),
      db.listAlbums(),
      db.listLeaderboard(200),
      db.listFaceIndexes(),
      db.listDeletionRequests(),
      db.listFeedbacks()
    ]);

    const totalPhotos = media.filter((m) => m.mediaType === 'photo').length;
    const totalVideos = media.filter((m) => m.mediaType === 'video').length;
    const pendingUploads = media.filter((m) => m.status === 'pending').length;
    const approvedUploads = media.filter((m) => m.status === 'approved').length;
    const indexedPhotos = faceIndexes.length;

    res.json({
      stats: {
        totalPhotos,
        totalVideos,
        totalAlbums: albums.length,
        pendingUploads,
        approvedUploads,
        quizParticipants: leaderboard.length,
        indexedPhotos,
        pendingDeletionRequests: deletionRequests.filter((r) => r.status === 'pending').length,
        totalFeedbacks: feedbacks.length
      },
      system: {
        dbMode: getDbMode(),
        storage: getStorageStatus(),
        faceEngine: getFaceEngineStatus()
      }
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- ALBUMS ----------------
router.get('/albums', async (_req, res, next) => {
  try {
    const albums = await db.listAlbums();
    res.json({ albums });
  } catch (err) {
    next(err);
  }
});

router.post('/albums', mediaUploadMiddleware.single('cover'), async (req, res, next) => {
  try {
    const { title = '', category = '', description = '', isPublished = 'true', order = '5' } =
      req.body || {};
    if (!title.trim() || !VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Album title and valid event category are required.' });
    }

    let coverImage = '';
    let coverPublicId = '';
    if (req.file) {
      const stored = await saveUploadedMedia(req.file, 'albums');
      coverImage = stored.url;
      coverPublicId = stored.publicId;
    }

    const album = await db.createAlbum({
      title: title.trim(),
      category,
      description: description.trim(),
      coverImage,
      coverPublicId,
      isPublished: isPublished === 'true' || isPublished === true,
      order: Number(order) || 5
    });
    res.status(201).json({ album });
  } catch (err) {
    next(err);
  }
});

router.put('/albums/:id', mediaUploadMiddleware.single('cover'), async (req, res, next) => {
  try {
    const existing = await db.getAlbum(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Album not found.' });

    const { title, category, description, isPublished, order } = req.body || {};
    const patch = {};
    if (title !== undefined) patch.title = title.trim();
    if (category && VALID_CATEGORIES.has(category)) patch.category = category;
    if (description !== undefined) patch.description = description.trim();
    if (isPublished !== undefined) patch.isPublished = isPublished === 'true' || isPublished === true;
    if (order !== undefined) patch.order = Number(order);

    if (req.file) {
      const stored = await saveUploadedMedia(req.file, 'albums');
      patch.coverImage = stored.url;
      patch.coverPublicId = stored.publicId;
    }

    const album = await db.updateAlbum(req.params.id, patch);
    res.json({ album });
  } catch (err) {
    next(err);
  }
});

router.delete('/albums/:id', async (req, res, next) => {
  try {
    await db.deleteAlbum(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- MEDIA & GUEST APPROVALS ----------------
router.get('/media', async (req, res, next) => {
  try {
    const {
      status = '',
      category = '',
      source = '',
      mediaType = '',
      search = '',
      page = '1',
      limit = '48'
    } = req.query;
    const allMedia = await db.listMedia({ status, category, source, mediaType, search });
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 48));
    const total = allMedia.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const start = (pageNum - 1) * limitNum;

    res.json({
      media: allMedia.slice(start, start + limitNum),
      total,
      page: pageNum,
      totalPages,
      hasMore: pageNum < totalPages
    });
  } catch (err) {
    next(err);
  }
});

router.post('/media/sync-drive', async (req, res, next) => {
  try {
    const { folderUrl = '', category = 'Wedding', albumId = '' } = req.body || {};
    if (!folderUrl.trim() || !VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Valid Google Drive folder URL and category are required.' });
    }
    const result = await syncDriveFolderToStore({
      db,
      folderUrlOrId: folderUrl.trim(),
      category,
      albumId
    });
    res.json({
      ...result,
      message: `Synced ${result.imported} new items (${result.photosImported} photos, ${result.videosImported} videos) into ${category}.`
    });
  } catch (err) {
    next(err);
  }
});

router.post('/media', mediaUploadMiddleware.array('files', 20), async (req, res, next) => {
  try {
    const {
      category = 'Wedding',
      albumId = '',
      caption = '',
      taggedPeople = '',
      tags = '',
      isPublished = 'true',
      isFeatured = 'false'
    } = req.body || {};

    if (!VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Valid event category is required.' });
    }
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: 'Please select at least one file.' });
    }

    const parsedPeople = taggedPeople
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedTags = tags
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const created = [];
    for (const file of files) {
      const stored = await saveUploadedMedia(file, 'photos');
      const item = await db.createMedia({
        title: file.originalname.replace(/\.[^/.]+$/, ''),
        caption: caption.trim(),
        category,
        albumId,
        ...stored,
        uploadedBy: 'Wedding Photographer',
        source: 'admin',
        status: 'approved',
        isPublished: isPublished === 'true' || isPublished === true,
        isFeatured: isFeatured === 'true' || isFeatured === true,
        tags: parsedTags.length > 0 ? parsedTags : [category.toLowerCase()],
        taggedPeople: parsedPeople
      });

      // Automatically index faces for uploaded JPG/PNG photos
      if (item.mediaType === 'photo') {
        try {
          const indexed = await indexSingleMediaFaces(item, db);
          if (!indexed.skipped) {
            item.faceIndexed = true;
            item.faceCount = indexed.facesCount;
          }
        } catch {
          // Non-fatal: admin can re-index later in Face Search Management
        }
      }
      created.push(item);
    }

    res.status(201).json({ created });
  } catch (err) {
    next(err);
  }
});

router.put('/media/:id', async (req, res, next) => {
  try {
    const existing = await db.getMediaById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Media item not found.' });

    const { title, caption, category, albumId, isPublished, isFeatured, taggedPeople, tags, status } =
      req.body || {};
    const patch = {};
    if (title !== undefined) patch.title = title.trim();
    if (caption !== undefined) patch.caption = caption.trim();
    if (category && VALID_CATEGORIES.has(category)) patch.category = category;
    if (albumId !== undefined) patch.albumId = albumId;
    if (typeof isPublished === 'boolean') patch.isPublished = isPublished;
    if (typeof isFeatured === 'boolean') patch.isFeatured = isFeatured;
    if (status && ['pending', 'approved', 'rejected'].includes(status)) patch.status = status;
    if (Array.isArray(taggedPeople)) patch.taggedPeople = taggedPeople;
    if (Array.isArray(tags)) patch.tags = tags;

    const updated = await db.updateMedia(req.params.id, patch);
    res.json({ media: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/uploads/:id/approve', async (req, res, next) => {
  try {
    const existing = await db.getMediaById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Upload not found.' });

    const updated = await db.updateMedia(req.params.id, {
      status: 'approved',
      isPublished: true
    });

    if (updated.mediaType === 'photo') {
      try {
        await indexSingleMediaFaces(updated, db);
      } catch {
        // Admin can index later
      }
    }

    const refreshed = await db.getMediaById(req.params.id);
    res.json({ media: refreshed });
  } catch (err) {
    next(err);
  }
});

router.post('/uploads/:id/reject', async (req, res, next) => {
  try {
    const updated = await db.updateMedia(req.params.id, {
      status: 'rejected',
      isPublished: false
    });
    if (!updated) return res.status(404).json({ error: 'Upload not found.' });
    res.json({ media: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/media/:id', async (req, res, next) => {
  try {
    const existing = await db.getMediaById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Media item not found.' });
    await deleteStoredMedia(existing);
    await db.deleteMedia(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/media/:id/comments/:commentId', async (req, res, next) => {
  try {
    await db.deletePhotoComment(req.params.id, req.params.commentId);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- FACE SEARCH MANAGEMENT ----------------
router.get('/faces/status', async (_req, res, next) => {
  try {
    const [settings, photos, indexes, consentLogs, deletionRequests] = await Promise.all([
      db.getSettings(),
      db.listMedia({ status: 'approved', mediaType: 'photo' }),
      db.listFaceIndexes(),
      db.listConsentLogs(),
      db.listDeletionRequests()
    ]);

    const indexMap = new Map(indexes.map((i) => [i.mediaId, i]));
    const indexablePhotos = photos.filter(
      (p) => p.mimeType !== 'image/svg+xml' && !p.url.endsWith('.svg')
    );

    res.json({
      faceSearchEnabled: settings.faceSearchEnabled,
      engine: getFaceEngineStatus(),
      totalApprovedPhotos: photos.length,
      indexablePhotosCount: indexablePhotos.length,
      indexedPhotosCount: indexablePhotos.filter((p) => indexMap.has(p.id)).length,
      consentLogs: consentLogs.slice(0, 30),
      deletionRequests,
      photoIndexStates: indexablePhotos.slice(0, 60).map((p) => ({
        id: p.id,
        title: p.title || p.caption || 'Wedding Photo',
        category: p.category,
        url: p.thumbnailUrl || p.url,
        faceIndexed: Boolean(indexMap.has(p.id)),
        faceCount: indexMap.get(p.id)?.faces?.length || 0,
        indexedAt: indexMap.get(p.id)?.indexedAt || null
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.post('/faces/index-all', async (req, res, next) => {
  try {
    const batchSize = Math.min(100, Math.max(1, Number(req.body?.batchSize) || 25));
    const [photos, existingIndexes] = await Promise.all([
      db.listMedia({ status: 'approved', mediaType: 'photo' }),
      db.listFaceIndexes()
    ]);

    const indexedIds = new Set(existingIndexes.map((i) => i.mediaId));
    const unindexed = photos.filter(
      (p) => !indexedIds.has(p.id) && p.mimeType !== 'image/svg+xml' && !p.url.endsWith('.svg')
    );

    const batch = unindexed.slice(0, batchSize);
    let indexed = 0;
    let skipped = 0;
    let failed = 0;

    for (const photo of batch) {
      try {
        const result = await indexSingleMediaFaces(photo, db);
        if (result.skipped) skipped += 1;
        else indexed += 1;
      } catch {
        failed += 1;
      }
    }

    const remaining = Math.max(0, unindexed.length - batch.length);
    res.json({
      message: `Batch complete: ${indexed} indexed, ${failed} failed. ${remaining} unindexed photos remaining.`,
      indexed,
      skipped,
      failed,
      remaining
    });
  } catch (err) {
    next(err);
  }
});

router.post('/faces/index/:mediaId', async (req, res, next) => {
  try {
    const photo = await db.getMediaById(req.params.mediaId);
    if (!photo) return res.status(404).json({ error: 'Photo not found.' });
    const result = await indexSingleMediaFaces(photo, db);
    res.json({ result });
  } catch (err) {
    next(err);
  }
});

router.post('/faces/clear-index', async (_req, res, next) => {
  try {
    await db.clearAllFaceIndexes();
    res.json({ message: 'All indexed face descriptors have been cleared.' });
  } catch (err) {
    next(err);
  }
});

router.post('/faces/deletion-requests/:id/resolve', async (req, res, next) => {
  try {
    const resolved = await db.resolveDeletionRequest(req.params.id);
    if (!resolved) return res.status(404).json({ error: 'Request not found.' });
    res.json({ request: resolved });
  } catch (err) {
    next(err);
  }
});

// ---------------- QUIZ & LEADERBOARD MANAGEMENT ----------------
router.get('/quiz', async (_req, res, next) => {
  try {
    const questions = await db.listQuizQuestions();
    res.json({ questions });
  } catch (err) {
    next(err);
  }
});

router.post('/quiz', async (req, res, next) => {
  try {
    const { question = '', options = [], correctIndex = 0, order = 99 } = req.body || {};
    if (!question.trim() || !Array.isArray(options) || options.length !== 4 || options.some((o) => !o.trim())) {
      return res.status(400).json({ error: 'Question and all 4 non-empty options are required.' });
    }
    const created = await db.createQuizQuestion({
      question: question.trim(),
      options: options.map((o) => o.trim()),
      correctIndex: Number(correctIndex),
      order: Number(order)
    });
    res.status(201).json({ question: created });
  } catch (err) {
    next(err);
  }
});

router.put('/quiz/:id', async (req, res, next) => {
  try {
    const { question, options, correctIndex, order } = req.body || {};
    const patch = {};
    if (question !== undefined) patch.question = question.trim();
    if (Array.isArray(options) && options.length === 4) patch.options = options.map((o) => o.trim());
    if (correctIndex !== undefined) patch.correctIndex = Number(correctIndex);
    if (order !== undefined) patch.order = Number(order);

    const updated = await db.updateQuizQuestion(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Question not found.' });
    res.json({ question: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/quiz/:id', async (req, res, next) => {
  try {
    await db.deleteQuizQuestion(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

router.get('/leaderboard', async (_req, res, next) => {
  try {
    const entries = await db.listLeaderboard(200);
    res.json({ entries });
  } catch (err) {
    next(err);
  }
});

router.delete('/leaderboard/:id', async (req, res, next) => {
  try {
    await db.deleteLeaderboardEntry(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

router.post('/leaderboard/reset', async (_req, res, next) => {
  try {
    await db.resetLeaderboard();
    res.json({ reset: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- WEDDING GUEST FEEDBACK ----------------
router.get('/feedback', async (_req, res, next) => {
  try {
    const feedbacks = await db.listFeedbacks();
    res.json({ feedbacks, total: feedbacks.length });
  } catch (err) {
    next(err);
  }
});

router.put('/feedback/:id', async (req, res, next) => {
  try {
    const status = req.body?.status === 'reviewed' ? 'reviewed' : 'new';
    const updated = await db.updateFeedbackStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'Feedback not found.' });
    res.json({ feedback: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/feedback/:id', async (req, res, next) => {
  try {
    await db.deleteFeedback(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- WEBSITE & GUEST ACCESS SETTINGS ----------------
router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await db.getSettings();
    const { guestPasswordHash, ...safeSettings } = settings;
    res.json({ settings: safeSettings });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const body = req.body || {};
    const patch = {};

    const stringFields = [
      'coupleNames',
      'brideName',
      'groomName',
      'weddingDate',
      'heroTitle',
      'heroSubtitle',
      'welcomeHeading',
      'welcomeMessage',
      'footerCopyright',
      'guestPasswordHint'
    ];
    for (const field of stringFields) {
      if (typeof body[field] === 'string') {
        patch[field] = body[field].trim();
      }
    }

    if (typeof body.faceSearchEnabled === 'boolean') patch.faceSearchEnabled = body.faceSearchEnabled;
    if (typeof body.quizEnabled === 'boolean') patch.quizEnabled = body.quizEnabled;
    if (typeof body.quizAllowRetakes === 'boolean') patch.quizAllowRetakes = body.quizAllowRetakes;

    if (['private', 'link', 'public'].includes(body.guestAccessMode)) {
      patch.guestAccessMode = body.guestAccessMode;
    }
    if (typeof body.newGuestPassword === 'string' && body.newGuestPassword.trim().length >= 4) {
      patch.guestPasswordHash = await bcrypt.hash(body.newGuestPassword.trim(), 10);
    }
    if (body.regenerateInviteToken) {
      patch.shareInviteToken = uuidv4().replace(/-/g, '').slice(0, 16);
    }

    const updated = await db.updateSettings(patch);
    const { guestPasswordHash, ...safeSettings } = updated;
    res.json({ settings: safeSettings });
  } catch (err) {
    next(err);
  }
});

export default router;
