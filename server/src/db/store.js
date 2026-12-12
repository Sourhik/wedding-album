import fs from 'fs/promises';
import mongoose from 'mongoose';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import {
  AlbumModel,
  FaceConsentLogModel,
  FaceDeletionRequestModel,
  FaceIndexModel,
  GuestFeedbackModel,
  LeaderboardModel,
  MediaModel,
  PhotoInteractionModel,
  QuizQuestionModel,
  SiteSettingsModel
} from './models.js';
import { buildInitialSeedData, ensureSeedAssets } from './seedData.js';

const JSON_DB_PATH = path.join(env.serverDir, 'data', 'db.json');

let mode = 'json'; // 'mongo' | 'json'
let memoryCache = null;
let writeQueue = Promise.resolve();

function cleanDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj._id;
  delete obj.__v;
  return obj;
}

async function readJsonDb() {
  if (memoryCache) return memoryCache;
  try {
    const raw = await fs.readFile(JSON_DB_PATH, 'utf8');
    memoryCache = JSON.parse(raw);
    if (!Array.isArray(memoryCache.guestFeedbacks)) {
      memoryCache.guestFeedbacks = [];
    }
    if (!memoryCache.photoInteractions || typeof memoryCache.photoInteractions !== 'object') {
      memoryCache.photoInteractions = {};
    }
    return memoryCache;
  } catch {
    const seed = await buildInitialSeedData();
    memoryCache = seed;
    await writeJsonDb(seed);
    return memoryCache;
  }
}

async function writeJsonDb(data) {
  memoryCache = data;
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(JSON_DB_PATH), { recursive: true });
    const tmpPath = `${JSON_DB_PATH}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmpPath, JSON_DB_PATH);
  });
  await writeQueue;
}

export async function initDatabase() {
  await ensureSeedAssets();

  if (env.mongoUri) {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
      mode = 'mongo';
      console.log('[DB] Connected to MongoDB.');

      const existingSettings = await SiteSettingsModel.findOne({ key: 'main' });
      if (!existingSettings) {
        let seed;
        try {
          const raw = await fs.readFile(JSON_DB_PATH, 'utf8');
          seed = JSON.parse(raw);
          console.log('[DB] Migrating local wedding data snapshot into MongoDB...');
        } catch {
          seed = await buildInitialSeedData();
        }
        await SiteSettingsModel.create(seed.settings);
        if ((await AlbumModel.countDocuments()) === 0 && seed.albums?.length) {
          await AlbumModel.insertMany(seed.albums);
        }
        if ((await MediaModel.countDocuments()) === 0 && seed.media?.length) {
          await MediaModel.insertMany(seed.media);
        }
        if ((await QuizQuestionModel.countDocuments()) === 0 && seed.quizQuestions?.length) {
          await QuizQuestionModel.insertMany(seed.quizQuestions);
        }
        console.log('[DB] Seeded initial MongoDB wedding data.');
      }
      return { mode };
    } catch (err) {
      console.warn(
        `[DB] Could not connect to MongoDB (${err.message}). Falling back to local file store.`
      );
    }
  }

  mode = 'json';
  await readJsonDb();
  console.log(`[DB] Using local persistent file store at ${JSON_DB_PATH}`);
  return { mode };
}

export function getDbMode() {
  return mode;
}

export const db = {
  // ---------------- SETTINGS ----------------
  async getSettings() {
    if (mode === 'mongo') {
      const doc = await SiteSettingsModel.findOne({ key: 'main' });
      return cleanDoc(doc);
    }
    const data = await readJsonDb();
    return { ...data.settings };
  },

  async updateSettings(patch) {
    if (mode === 'mongo') {
      const updated = await SiteSettingsModel.findOneAndUpdate(
        { key: 'main' },
        { $set: patch },
        { new: true }
      );
      return cleanDoc(updated);
    }
    const data = await readJsonDb();
    data.settings = { ...data.settings, ...patch };
    await writeJsonDb(data);
    return { ...data.settings };
  },

  // ---------------- ALBUMS ----------------
  async listAlbums({ publishedOnly = false, category = '' } = {}) {
    if (mode === 'mongo') {
      const filter = {};
      if (publishedOnly) filter.isPublished = true;
      if (category && category !== 'All') filter.category = category;
      const docs = await AlbumModel.find(filter).sort({ order: 1, createdAt: 1 });
      return docs.map(cleanDoc);
    }
    const data = await readJsonDb();
    return data.albums
      .filter((a) => (!publishedOnly || a.isPublished) && (!category || category === 'All' || a.category === category))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  async getAlbum(id) {
    if (mode === 'mongo') {
      return cleanDoc(await AlbumModel.findOne({ id }));
    }
    const data = await readJsonDb();
    return data.albums.find((a) => a.id === id) || null;
  },

  async createAlbum(payload) {
    const album = {
      id: `album-${uuidv4().slice(0, 8)}`,
      title: payload.title,
      category: payload.category,
      description: payload.description || '',
      coverImage: payload.coverImage || '',
      coverPublicId: payload.coverPublicId || '',
      isPublished: payload.isPublished ?? true,
      order: Number(payload.order) || 99,
      createdAt: new Date().toISOString()
    };
    if (mode === 'mongo') {
      return cleanDoc(await AlbumModel.create(album));
    }
    const data = await readJsonDb();
    data.albums.push(album);
    await writeJsonDb(data);
    return album;
  },

  async updateAlbum(id, patch) {
    if (mode === 'mongo') {
      return cleanDoc(await AlbumModel.findOneAndUpdate({ id }, { $set: patch }, { new: true }));
    }
    const data = await readJsonDb();
    const idx = data.albums.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    data.albums[idx] = { ...data.albums[idx], ...patch };
    await writeJsonDb(data);
    return data.albums[idx];
  },

  async deleteAlbum(id) {
    if (mode === 'mongo') {
      await AlbumModel.deleteOne({ id });
      return true;
    }
    const data = await readJsonDb();
    data.albums = data.albums.filter((a) => a.id !== id);
    await writeJsonDb(data);
    return true;
  },

  // ---------------- MEDIA ----------------
  async listMedia({ status, isPublished, category, albumId, mediaType, source, featuredOnly, search } = {}) {
    if (mode === 'mongo') {
      const filter = {};
      if (status) filter.status = status;
      if (typeof isPublished === 'boolean') filter.isPublished = isPublished;
      if (category && category !== 'All') filter.category = category;
      if (albumId) filter.albumId = albumId;
      if (mediaType) filter.mediaType = mediaType;
      if (source) filter.source = source;
      if (featuredOnly) filter.isFeatured = true;
      let docs = await MediaModel.find(filter).sort({ createdAt: -1 });
      docs = docs.map(cleanDoc);
      if (search) {
        const q = search.toLowerCase();
        docs = docs.filter((m) => matchesSearch(m, q));
      }
      return docs;
    }

    const data = await readJsonDb();
    const q = search ? search.toLowerCase() : '';
    return data.media
      .filter((m) => {
        if (status && m.status !== status) return false;
        if (typeof isPublished === 'boolean' && m.isPublished !== isPublished) return false;
        if (category && category !== 'All' && m.category !== category) return false;
        if (albumId && m.albumId !== albumId) return false;
        if (mediaType && m.mediaType !== mediaType) return false;
        if (source && m.source !== source) return false;
        if (featuredOnly && !m.isFeatured) return false;
        if (q && !matchesSearch(m, q)) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async getMediaById(id) {
    if (mode === 'mongo') {
      return cleanDoc(await MediaModel.findOne({ id }));
    }
    const data = await readJsonDb();
    return data.media.find((m) => m.id === id) || null;
  },

  async createMedia(payload) {
    const item = {
      id: `media-${uuidv4().slice(0, 10)}`,
      title: payload.title || '',
      caption: payload.caption || '',
      category: payload.category,
      albumId: payload.albumId || '',
      mediaType: payload.mediaType,
      url: payload.url,
      thumbnailUrl: payload.thumbnailUrl || '',
      downloadUrl: payload.downloadUrl || '',
      embedUrl: payload.embedUrl || '',
      driveFileId: payload.driveFileId || '',
      publicId: payload.publicId || '',
      storageProvider: payload.storageProvider || 'local',
      mimeType: payload.mimeType || '',
      sizeBytes: payload.sizeBytes || 0,
      uploadedBy: payload.uploadedBy || 'Guest',
      source: payload.source || 'guest',
      status: payload.status || 'pending',
      isPublished: Boolean(payload.isPublished),
      isFeatured: Boolean(payload.isFeatured),
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      taggedPeople: Array.isArray(payload.taggedPeople) ? payload.taggedPeople : [],
      faceIndexed: Boolean(payload.faceIndexed),
      faceCount: Number(payload.faceCount) || 0,
      createdAt: new Date().toISOString()
    };
    if (mode === 'mongo') {
      return cleanDoc(await MediaModel.create(item));
    }
    const data = await readJsonDb();
    data.media.unshift(item);
    await writeJsonDb(data);
    return item;
  },

  async bulkCreateMedia(items) {
    if (!items || items.length === 0) return [];
    if (mode === 'mongo') {
      await MediaModel.insertMany(items);
      return items;
    }
    const data = await readJsonDb();
    data.media = [...items, ...data.media];
    await writeJsonDb(data);
    return items;
  },

  async updateMedia(id, patch) {
    if (mode === 'mongo') {
      return cleanDoc(await MediaModel.findOneAndUpdate({ id }, { $set: patch }, { new: true }));
    }
    const data = await readJsonDb();
    const idx = data.media.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    data.media[idx] = { ...data.media[idx], ...patch };
    await writeJsonDb(data);
    return data.media[idx];
  },

  async deleteMedia(id) {
    if (mode === 'mongo') {
      await MediaModel.deleteOne({ id });
      await FaceIndexModel.deleteOne({ mediaId: id });
      return true;
    }
    const data = await readJsonDb();
    data.media = data.media.filter((m) => m.id !== id);
    data.faceIndexes = data.faceIndexes.filter((f) => f.mediaId !== id);
    await writeJsonDb(data);
    return true;
  },

  // ---------------- QUIZ ----------------
  async listQuizQuestions() {
    if (mode === 'mongo') {
      const docs = await QuizQuestionModel.find().sort({ order: 1, createdAt: 1 });
      return docs.map(cleanDoc);
    }
    const data = await readJsonDb();
    return [...data.quizQuestions].sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  async createQuizQuestion(payload) {
    const q = {
      id: `q-${uuidv4().slice(0, 8)}`,
      question: payload.question,
      options: payload.options,
      correctIndex: Number(payload.correctIndex),
      order: Number(payload.order) || 99,
      createdAt: new Date().toISOString()
    };
    if (mode === 'mongo') {
      return cleanDoc(await QuizQuestionModel.create(q));
    }
    const data = await readJsonDb();
    data.quizQuestions.push(q);
    await writeJsonDb(data);
    return q;
  },

  async updateQuizQuestion(id, patch) {
    if (mode === 'mongo') {
      return cleanDoc(
        await QuizQuestionModel.findOneAndUpdate({ id }, { $set: patch }, { new: true })
      );
    }
    const data = await readJsonDb();
    const idx = data.quizQuestions.findIndex((q) => q.id === id);
    if (idx === -1) return null;
    data.quizQuestions[idx] = { ...data.quizQuestions[idx], ...patch };
    await writeJsonDb(data);
    return data.quizQuestions[idx];
  },

  async deleteQuizQuestion(id) {
    if (mode === 'mongo') {
      await QuizQuestionModel.deleteOne({ id });
      return true;
    }
    const data = await readJsonDb();
    data.quizQuestions = data.quizQuestions.filter((q) => q.id !== id);
    await writeJsonDb(data);
    return true;
  },

  // ---------------- LEADERBOARD (PUZZLE SOLVE TIME) ----------------
  async listLeaderboard(limit = 50) {
    if (mode === 'mongo') {
      const docs = await LeaderboardModel.find()
        .sort({ solveTimeMs: 1, moves: 1, completedAt: 1 })
        .limit(limit);
      return docs.map(cleanDoc);
    }
    const data = await readJsonDb();
    return [...data.leaderboard]
      .sort((a, b) => {
        const ta = typeof a.solveTimeMs === 'number' ? a.solveTimeMs : Number.MAX_SAFE_INTEGER;
        const tb = typeof b.solveTimeMs === 'number' ? b.solveTimeMs : Number.MAX_SAFE_INTEGER;
        if (ta !== tb) return ta - tb;
        if ((a.moves || 0) !== (b.moves || 0)) return (a.moves || 0) - (b.moves || 0);
        return new Date(a.completedAt) - new Date(b.completedAt);
      })
      .slice(0, limit);
  },

  async savePuzzleLeaderboardEntry(payload) {
    const existing = await this.findLeaderboardByNameOrFingerprint(
      payload.normalizedName,
      payload.sessionFingerprint
    );

    if (existing) {
      const isNewBest =
        typeof existing.solveTimeMs !== 'number' || payload.solveTimeMs < existing.solveTimeMs;
      const patch = {
        guestName: payload.guestName,
        puzzlesSolved: (existing.puzzlesSolved || 1) + 1,
        ...(isNewBest
          ? {
              solveTimeMs: payload.solveTimeMs,
              moves: payload.moves,
              photoId: payload.photoId,
              photoTitle: payload.photoTitle,
              photoCategory: payload.photoCategory,
              completedAt: new Date().toISOString()
            }
          : {})
      };

      if (mode === 'mongo') {
        const updated = await LeaderboardModel.findOneAndUpdate(
          { id: existing.id },
          { $set: patch },
          { new: true }
        );
        return { entry: cleanDoc(updated), isNewBest };
      }

      const data = await readJsonDb();
      const idx = data.leaderboard.findIndex((e) => e.id === existing.id);
      if (idx !== -1) {
        data.leaderboard[idx] = { ...data.leaderboard[idx], ...patch };
        await writeJsonDb(data);
        return { entry: data.leaderboard[idx], isNewBest };
      }
    }

    const entry = {
      id: `lb-${uuidv4().slice(0, 8)}`,
      guestName: payload.guestName,
      normalizedName: payload.normalizedName,
      sessionFingerprint: payload.sessionFingerprint || '',
      solveTimeMs: payload.solveTimeMs,
      moves: payload.moves,
      photoId: payload.photoId || '',
      photoTitle: payload.photoTitle || '',
      photoCategory: payload.photoCategory || '',
      puzzlesSolved: 1,
      score: 0,
      totalQuestions: 0,
      percentage: 0,
      completedAt: new Date().toISOString()
    };

    if (mode === 'mongo') {
      return { entry: cleanDoc(await LeaderboardModel.create(entry)), isNewBest: true };
    }
    const data = await readJsonDb();
    data.leaderboard.push(entry);
    await writeJsonDb(data);
    return { entry, isNewBest: true };
  },

  async findLeaderboardByNameOrFingerprint(normalizedName, sessionFingerprint) {
    if (mode === 'mongo') {
      return cleanDoc(
        await LeaderboardModel.findOne({
          $or: [
            { normalizedName },
            ...(sessionFingerprint ? [{ sessionFingerprint }] : [])
          ]
        })
      );
    }
    const data = await readJsonDb();
    return (
      data.leaderboard.find(
        (e) =>
          e.normalizedName === normalizedName ||
          (sessionFingerprint && e.sessionFingerprint === sessionFingerprint)
      ) || null
    );
  },

  async addLeaderboardEntry(payload) {
    const entry = {
      id: `lb-${uuidv4().slice(0, 8)}`,
      guestName: payload.guestName,
      normalizedName: payload.normalizedName,
      sessionFingerprint: payload.sessionFingerprint || '',
      score: payload.score,
      totalQuestions: payload.totalQuestions,
      percentage: payload.percentage,
      completedAt: new Date().toISOString()
    };
    if (mode === 'mongo') {
      return cleanDoc(await LeaderboardModel.create(entry));
    }
    const data = await readJsonDb();
    data.leaderboard.push(entry);
    await writeJsonDb(data);
    return entry;
  },

  async deleteLeaderboardEntry(id) {
    if (mode === 'mongo') {
      await LeaderboardModel.deleteOne({ id });
      return true;
    }
    const data = await readJsonDb();
    data.leaderboard = data.leaderboard.filter((e) => e.id !== id);
    await writeJsonDb(data);
    return true;
  },

  async resetLeaderboard() {
    if (mode === 'mongo') {
      await LeaderboardModel.deleteMany({});
      return true;
    }
    const data = await readJsonDb();
    data.leaderboard = [];
    await writeJsonDb(data);
    return true;
  },

  // ---------------- FACE INDEXES & PRIVACY ----------------
  async listFaceIndexes() {
    if (mode === 'mongo') {
      const docs = await FaceIndexModel.find();
      return docs.map(cleanDoc);
    }
    const data = await readJsonDb();
    return [...data.faceIndexes];
  },

  async upsertFaceIndex(mediaId, faces) {
    const record = {
      id: `face-${uuidv4().slice(0, 8)}`,
      mediaId,
      faces,
      indexedAt: new Date().toISOString()
    };
    if (mode === 'mongo') {
      const existing = await FaceIndexModel.findOne({ mediaId });
      if (existing) {
        existing.faces = faces;
        existing.indexedAt = new Date();
        await existing.save();
        return cleanDoc(existing);
      }
      return cleanDoc(await FaceIndexModel.create(record));
    }
    const data = await readJsonDb();
    const idx = data.faceIndexes.findIndex((f) => f.mediaId === mediaId);
    if (idx !== -1) {
      data.faceIndexes[idx] = { ...data.faceIndexes[idx], faces, indexedAt: record.indexedAt };
    } else {
      data.faceIndexes.push(record);
    }
    await writeJsonDb(data);
    return record;
  },

  async clearAllFaceIndexes() {
    if (mode === 'mongo') {
      await FaceIndexModel.deleteMany({});
      await MediaModel.updateMany({}, { $set: { faceIndexed: false, faceCount: 0 } });
      return true;
    }
    const data = await readJsonDb();
    data.faceIndexes = [];
    data.media = data.media.map((m) => ({ ...m, faceIndexed: false, faceCount: 0 }));
    await writeJsonDb(data);
    return true;
  },

  async addConsentLog(payload) {
    const log = {
      id: `consent-${uuidv4().slice(0, 8)}`,
      guestLabel: payload.guestLabel || 'Anonymous Guest',
      consentedAt: new Date().toISOString(),
      matchesFound: payload.matchesFound || 0,
      retentionNote:
        'Ephemeral in-memory selfie scan; selfie image and biometric vector discarded immediately.'
    };
    if (mode === 'mongo') {
      return cleanDoc(await FaceConsentLogModel.create(log));
    }
    const data = await readJsonDb();
    data.faceConsentLogs.unshift(log);
    if (data.faceConsentLogs.length > 200) {
      data.faceConsentLogs = data.faceConsentLogs.slice(0, 200);
    }
    await writeJsonDb(data);
    return log;
  },

  async listConsentLogs() {
    if (mode === 'mongo') {
      const docs = await FaceConsentLogModel.find().sort({ consentedAt: -1 }).limit(100);
      return docs.map(cleanDoc);
    }
    const data = await readJsonDb();
    return [...data.faceConsentLogs];
  },

  async createDeletionRequest(payload) {
    const req = {
      id: `delreq-${uuidv4().slice(0, 8)}`,
      guestName: payload.guestName,
      contactInfo: payload.contactInfo || '',
      reason: payload.reason || '',
      status: 'pending',
      resolvedAt: null,
      createdAt: new Date().toISOString()
    };
    if (mode === 'mongo') {
      return cleanDoc(await FaceDeletionRequestModel.create(req));
    }
    const data = await readJsonDb();
    data.faceDeletionRequests.unshift(req);
    await writeJsonDb(data);
    return req;
  },

  async listDeletionRequests() {
    if (mode === 'mongo') {
      const docs = await FaceDeletionRequestModel.find().sort({ createdAt: -1 });
      return docs.map(cleanDoc);
    }
    const data = await readJsonDb();
    return [...data.faceDeletionRequests];
  },

  async resolveDeletionRequest(id) {
    const resolvedAt = new Date().toISOString();
    if (mode === 'mongo') {
      return cleanDoc(
        await FaceDeletionRequestModel.findOneAndUpdate(
          { id },
          { $set: { status: 'completed', resolvedAt } },
          { new: true }
        )
      );
    }
    const data = await readJsonDb();
    const idx = data.faceDeletionRequests.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    data.faceDeletionRequests[idx] = {
      ...data.faceDeletionRequests[idx],
      status: 'completed',
      resolvedAt
    };
    await writeJsonDb(data);
    return data.faceDeletionRequests[idx];
  },

  // ---------------- WEDDING GUEST FEEDBACK ----------------
  async listFeedbacks() {
    if (mode === 'mongo') {
      const docs = await GuestFeedbackModel.find().sort({ submittedAt: -1 });
      return docs.map(cleanDoc);
    }
    const data = await readJsonDb();
    return [...(data.guestFeedbacks || [])].sort(
      (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)
    );
  },

  async createFeedback(comment) {
    const feedback = {
      id: `fb-${uuidv4().slice(0, 8)}`,
      comment,
      submittedAt: new Date().toISOString(),
      status: 'new'
    };
    if (mode === 'mongo') {
      return cleanDoc(await GuestFeedbackModel.create(feedback));
    }
    const data = await readJsonDb();
    data.guestFeedbacks = data.guestFeedbacks || [];
    data.guestFeedbacks.unshift(feedback);
    await writeJsonDb(data);
    return feedback;
  },

  async updateFeedbackStatus(id, status) {
    if (mode === 'mongo') {
      return cleanDoc(
        await GuestFeedbackModel.findOneAndUpdate({ id }, { $set: { status } }, { new: true })
      );
    }
    const data = await readJsonDb();
    const idx = (data.guestFeedbacks || []).findIndex((f) => f.id === id);
    if (idx === -1) return null;
    data.guestFeedbacks[idx] = { ...data.guestFeedbacks[idx], status };
    await writeJsonDb(data);
    return data.guestFeedbacks[idx];
  },

  async deleteFeedback(id) {
    if (mode === 'mongo') {
      await GuestFeedbackModel.deleteOne({ id });
      return true;
    }
    const data = await readJsonDb();
    data.guestFeedbacks = (data.guestFeedbacks || []).filter((f) => f.id !== id);
    await writeJsonDb(data);
    return true;
  },

  // ---------------- PHOTO LIKES, SAVES & COMMENTS ----------------
  async getInteractionsMap(mediaIds = []) {
    if (mode === 'mongo') {
      const filter = mediaIds.length > 0 ? { mediaId: { $in: mediaIds } } : {};
      const docs = await PhotoInteractionModel.find(filter);
      const map = {};
      for (const d of docs) map[d.mediaId] = cleanDoc(d);
      return map;
    }
    const data = await readJsonDb();
    return data.photoInteractions || {};
  },

  async getPhotoInteraction(mediaId) {
    if (mode === 'mongo') {
      const doc = await PhotoInteractionModel.findOne({ mediaId });
      return doc ? cleanDoc(doc) : { mediaId, likedBy: [], savedBy: [], comments: [] };
    }
    const data = await readJsonDb();
    return (
      (data.photoInteractions || {})[mediaId] || {
        mediaId,
        likedBy: [],
        savedBy: [],
        comments: []
      }
    );
  },

  async togglePhotoLike(mediaId, guestSession) {
    if (mode === 'mongo') {
      let doc = await PhotoInteractionModel.findOne({ mediaId });
      if (!doc) doc = await PhotoInteractionModel.create({ mediaId, likedBy: [], savedBy: [], comments: [] });
      const idx = doc.likedBy.indexOf(guestSession);
      let liked;
      if (idx === -1) {
        doc.likedBy.push(guestSession);
        liked = true;
      } else {
        doc.likedBy.splice(idx, 1);
        liked = false;
      }
      await doc.save();
      return { mediaId, liked, likesCount: doc.likedBy.length };
    }

    const data = await readJsonDb();
    data.photoInteractions = data.photoInteractions || {};
    const entry = data.photoInteractions[mediaId] || {
      mediaId,
      likedBy: [],
      savedBy: [],
      comments: []
    };
    const idx = entry.likedBy.indexOf(guestSession);
    let liked;
    if (idx === -1) {
      entry.likedBy.push(guestSession);
      liked = true;
    } else {
      entry.likedBy.splice(idx, 1);
      liked = false;
    }
    data.photoInteractions[mediaId] = entry;
    await writeJsonDb(data);
    return { mediaId, liked, likesCount: entry.likedBy.length };
  },

  async togglePhotoSave(mediaId, guestSession) {
    if (mode === 'mongo') {
      let doc = await PhotoInteractionModel.findOne({ mediaId });
      if (!doc) doc = await PhotoInteractionModel.create({ mediaId, likedBy: [], savedBy: [], comments: [] });
      const idx = doc.savedBy.indexOf(guestSession);
      let saved;
      if (idx === -1) {
        doc.savedBy.push(guestSession);
        saved = true;
      } else {
        doc.savedBy.splice(idx, 1);
        saved = false;
      }
      await doc.save();
      return { mediaId, saved, savesCount: doc.savedBy.length };
    }

    const data = await readJsonDb();
    data.photoInteractions = data.photoInteractions || {};
    const entry = data.photoInteractions[mediaId] || {
      mediaId,
      likedBy: [],
      savedBy: [],
      comments: []
    };
    const idx = entry.savedBy.indexOf(guestSession);
    let saved;
    if (idx === -1) {
      entry.savedBy.push(guestSession);
      saved = true;
    } else {
      entry.savedBy.splice(idx, 1);
      saved = false;
    }
    data.photoInteractions[mediaId] = entry;
    await writeJsonDb(data);
    return { mediaId, saved, savesCount: entry.savedBy.length };
  },

  async listSavedMediaIds(guestSession) {
    if (mode === 'mongo') {
      const docs = await PhotoInteractionModel.find({ savedBy: guestSession });
      return docs.map((d) => d.mediaId);
    }
    const data = await readJsonDb();
    const map = data.photoInteractions || {};
    return Object.keys(map).filter((id) => (map[id].savedBy || []).includes(guestSession));
  },

  async addPhotoComment(mediaId, guestName, text) {
    const comment = {
      id: `cmt-${uuidv4().slice(0, 8)}`,
      guestName,
      text,
      createdAt: new Date().toISOString()
    };
    if (mode === 'mongo') {
      let doc = await PhotoInteractionModel.findOne({ mediaId });
      if (!doc) doc = await PhotoInteractionModel.create({ mediaId, likedBy: [], savedBy: [], comments: [] });
      doc.comments.push(comment);
      await doc.save();
      return { comment, commentsCount: doc.comments.length, comments: doc.comments.map(cleanDoc) };
    }

    const data = await readJsonDb();
    data.photoInteractions = data.photoInteractions || {};
    const entry = data.photoInteractions[mediaId] || {
      mediaId,
      likedBy: [],
      savedBy: [],
      comments: []
    };
    entry.comments.push(comment);
    data.photoInteractions[mediaId] = entry;
    await writeJsonDb(data);
    return { comment, commentsCount: entry.comments.length, comments: [...entry.comments] };
  },

  async deletePhotoComment(mediaId, commentId) {
    if (mode === 'mongo') {
      const doc = await PhotoInteractionModel.findOne({ mediaId });
      if (!doc) return false;
      doc.comments = doc.comments.filter((c) => c.id !== commentId);
      await doc.save();
      return true;
    }
    const data = await readJsonDb();
    const entry = (data.photoInteractions || {})[mediaId];
    if (!entry) return false;
    entry.comments = (entry.comments || []).filter((c) => c.id !== commentId);
    await writeJsonDb(data);
    return true;
  }
};

function matchesSearch(m, q) {
  const haystack = [
    m.title,
    m.caption,
    m.category,
    m.uploadedBy,
    ...(m.tags || []),
    ...(m.taggedPeople || [])
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}
