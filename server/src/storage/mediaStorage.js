import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs/promises';
import path from 'path';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';

if (env.cloudinary.isConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret
  });
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
]);

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime'
]);

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
export const MAX_SELFIE_BYTES = 10 * 1024 * 1024; // 10 MB

export const mediaUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_VIDEO_BYTES,
    files: 15
  },
  fileFilter: (_req, file, cb) => {
    const isImage = ALLOWED_IMAGE_MIMES.has(file.mimetype);
    const isVideo = ALLOWED_VIDEO_MIMES.has(file.mimetype);
    if (!isImage && !isVideo) {
      return cb(
        new Error('Unsupported file type. Allowed: JPG, PNG, WebP images and MP4, WebM, MOV videos.')
      );
    }
    cb(null, true);
  }
});

export const selfieUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SELFIE_BYTES,
    files: 1
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      return cb(new Error('Selfie must be a valid JPG, PNG, or WebP image.'));
    }
    cb(null, true);
  }
});

function getSafeExtension(file) {
  const mimeMap = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/quicktime': '.mov'
  };
  return mimeMap[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.bin';
}

export function validateFileSize(file) {
  const isImage = ALLOWED_IMAGE_MIMES.has(file.mimetype);
  const isVideo = ALLOWED_VIDEO_MIMES.has(file.mimetype);
  if (isImage && file.size > MAX_IMAGE_BYTES) {
    throw new Error(`Image "${file.originalname}" exceeds the 15 MB limit.`);
  }
  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    throw new Error(`Video "${file.originalname}" exceeds the 100 MB limit.`);
  }
  return isImage ? 'photo' : 'video';
}

export async function saveUploadedMedia(file, subfolder = 'photos') {
  const mediaType = validateFileSize(file);

  if (env.cloudinary.isConfigured) {
    const resourceType = mediaType === 'video' ? 'video' : 'image';
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.cloudinary.folder}/${subfolder}`,
          resource_type: resourceType,
          transformation:
            resourceType === 'image' ? [{ quality: 'auto', fetch_format: 'auto' }] : undefined
        },
        (err, res) => {
          if (err) reject(err);
          else resolve(res);
        }
      );
      uploadStream.end(file.buffer);
    });

    return {
      mediaType,
      url: result.secure_url,
      publicId: result.public_id,
      storageProvider: 'cloudinary',
      mimeType: file.mimetype,
      sizeBytes: file.size
    };
  }

  const targetFolder = mediaType === 'video' ? 'videos' : subfolder;
  const uploadDir = path.join(env.serverDir, 'uploads', targetFolder);
  await fs.mkdir(uploadDir, { recursive: true });

  const ext = getSafeExtension(file);
  const filename = `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`;
  const fullPath = path.join(uploadDir, filename);
  await fs.writeFile(fullPath, file.buffer);

  return {
    mediaType,
    url: `/uploads/${targetFolder}/${filename}`,
    publicId: `${targetFolder}/${filename}`,
    storageProvider: 'local',
    mimeType: file.mimetype,
    sizeBytes: file.size
  };
}

export async function deleteStoredMedia(media) {
  if (!media) return;
  if (media.storageProvider === 'cloudinary' && media.publicId && env.cloudinary.isConfigured) {
    const resourceType = media.mediaType === 'video' ? 'video' : 'image';
    await cloudinary.uploader.destroy(media.publicId, { resource_type: resourceType }).catch(() => {});
    return;
  }
  if (media.storageProvider === 'local' && media.url && media.url.startsWith('/uploads/')) {
    const relPath = media.url.replace(/^\/uploads\//, '');
    const filePath = path.join(env.serverDir, 'uploads', relPath);
    await fs.unlink(filePath).catch(() => {});
  }
}

export function getStorageStatus() {
  return {
    provider: env.cloudinary.isConfigured ? 'cloudinary' : 'local',
    cloudinaryConfigured: env.cloudinary.isConfigured
  };
}
