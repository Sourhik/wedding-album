import mongoose from 'mongoose';

const albumSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['Bidhhi', 'Haldi', 'Mehendi', 'Wedding', 'Reception'],
      required: true
    },
    description: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    coverPublicId: { type: String, default: '' },
    isPublished: { type: Boolean, default: true },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const mediaSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, default: '' },
    caption: { type: String, default: '' },
    category: {
      type: String,
      enum: ['Bidhhi', 'Haldi', 'Mehendi', 'Wedding', 'Reception'],
      required: true
    },
    albumId: { type: String, default: '' },
    mediaType: { type: String, enum: ['photo', 'video'], required: true },
    url: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    downloadUrl: { type: String, default: '' },
    embedUrl: { type: String, default: '' },
    driveFileId: { type: String, default: '', index: true },
    publicId: { type: String, default: '' },
    storageProvider: { type: String, enum: ['local', 'cloudinary', 'seed', 'gdrive'], default: 'local' },
    mimeType: { type: String, default: '' },
    sizeBytes: { type: Number, default: 0 },
    uploadedBy: { type: String, default: 'Family Photographer' },
    source: { type: String, enum: ['admin', 'guest'], default: 'admin' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
    isPublished: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    tags: [{ type: String }],
    taggedPeople: [{ type: String }],
    faceIndexed: { type: Boolean, default: false },
    faceCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const quizQuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    question: { type: String, required: true },
    options: {
      type: [String],
      validate: [(arr) => arr.length === 4, 'Quiz question must have 4 options']
    },
    correctIndex: { type: Number, min: 0, max: 3, required: true },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const leaderboardSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    guestName: { type: String, required: true },
    normalizedName: { type: String, required: true },
    sessionFingerprint: { type: String, default: '' },
    solveTimeMs: { type: Number, default: null },
    moves: { type: Number, default: 0 },
    photoId: { type: String, default: '' },
    photoTitle: { type: String, default: '' },
    photoCategory: { type: String, default: '' },
    puzzlesSolved: { type: Number, default: 1 },
    score: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    completedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

const faceIndexSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    mediaId: { type: String, required: true, index: true },
    faces: [
      {
        descriptor: { type: [Number], required: true },
        box: {
          x: Number,
          y: Number,
          width: Number,
          height: Number
        },
        score: Number
      }
    ],
    indexedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

const faceConsentLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    guestLabel: { type: String, default: 'Anonymous Guest' },
    consentedAt: { type: Date, default: Date.now },
    matchesFound: { type: Number, default: 0 },
    retentionNote: {
      type: String,
      default: 'Ephemeral in-memory selfie scan; selfie image and biometric vector discarded immediately.'
    }
  },
  { timestamps: true }
);

const faceDeletionRequestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    guestName: { type: String, required: true },
    contactInfo: { type: String, default: '' },
    reason: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    resolvedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    coupleNames: { type: String, default: 'Saptabarna & Ayan' },
    brideName: { type: String, default: 'Saptabarna' },
    groomName: { type: String, default: 'Ayan' },
    weddingDate: { type: String, default: '5th and 7th December, Dankuni' },
    heroTitle: { type: String, default: 'A Forever Beginning' },
    heroSubtitle: { type: String, default: 'Celebrating Love, Family & Beautiful Memories' },
    welcomeHeading: { type: String, default: 'Subho Bibaho — Welcome to Our Wedding Album' },
    welcomeMessage: {
      type: String,
      default:
        'With blessings of our elders and warmth of every cherished friend and relative, we invite you to relive the laughter, rituals, sindoor, music, and timeless moments from our celebration.'
    },
    footerCopyright: {
      type: String,
      default: 'Crafted with love for our family & cherished guests.'
    },
    guestAccessMode: {
      type: String,
      enum: ['private', 'link', 'public'],
      default: 'private'
    },
    guestPasswordHash: { type: String, default: '' },
    guestPasswordHint: { type: String, default: 'Ask the family host or use your invitation link.' },
    shareInviteToken: { type: String, default: '' },
    faceSearchEnabled: { type: Boolean, default: true },
    quizEnabled: { type: Boolean, default: true },
    quizAllowRetakes: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const guestFeedbackSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    comment: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['new', 'reviewed'], default: 'new' }
  },
  { timestamps: true }
);

const photoInteractionSchema = new mongoose.Schema(
  {
    mediaId: { type: String, required: true, unique: true, index: true },
    likedBy: { type: [String], default: [] },
    savedBy: { type: [String], default: [] },
    comments: [
      {
        id: { type: String, required: true },
        guestName: { type: String, required: true },
        text: { type: String, required: true },
        createdAt: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

export const AlbumModel = mongoose.models.Album || mongoose.model('Album', albumSchema);
export const MediaModel = mongoose.models.Media || mongoose.model('Media', mediaSchema);
export const QuizQuestionModel =
  mongoose.models.QuizQuestion || mongoose.model('QuizQuestion', quizQuestionSchema);
export const LeaderboardModel =
  mongoose.models.LeaderboardEntry || mongoose.model('LeaderboardEntry', leaderboardSchema);
export const FaceIndexModel =
  mongoose.models.FaceIndex || mongoose.model('FaceIndex', faceIndexSchema);
export const FaceConsentLogModel =
  mongoose.models.FaceConsentLog || mongoose.model('FaceConsentLog', faceConsentLogSchema);
export const FaceDeletionRequestModel =
  mongoose.models.FaceDeletionRequest ||
  mongoose.model('FaceDeletionRequest', faceDeletionRequestSchema);
export const GuestFeedbackModel =
  mongoose.models.GuestFeedback || mongoose.model('GuestFeedback', guestFeedbackSchema);
export const PhotoInteractionModel =
  mongoose.models.PhotoInteraction || mongoose.model('PhotoInteraction', photoInteractionSchema);
export const SiteSettingsModel =
  mongoose.models.SiteSettings || mongoose.model('SiteSettings', siteSettingsSchema);
