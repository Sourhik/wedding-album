import fs from 'fs/promises';
import jpeg from 'jpeg-js';
import { createRequire } from 'module';
import path from 'path';
import { PNG } from 'pngjs';
import { env } from '../config/env.js';

const require = createRequire(import.meta.url);
const faceapi = require('@vladmandic/face-api/dist/face-api.node-wasm.js');

let initialized = false;
let initError = null;
let initPromise = null;

const MODEL_PATH = path.join(
  env.serverDir,
  'node_modules',
  '@vladmandic',
  'face-api',
  'model'
);

export async function initFaceRecognition() {
  if (initialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await fs.access(MODEL_PATH);
      await faceapi.tf.setBackend('wasm');
      await faceapi.tf.ready();

      await faceapi.nets.ssdMobilenetv1.loadFromDisk(MODEL_PATH);
      await faceapi.nets.faceLandmark68Net.loadFromDisk(MODEL_PATH);
      await faceapi.nets.faceRecognitionNet.loadFromDisk(MODEL_PATH);

      initialized = true;
      initError = null;
      console.log(`[FaceAI] Neural face recognition ready (backend: ${faceapi.tf.getBackend()}).`);
      return true;
    } catch (err) {
      initError = err.message;
      initialized = false;
      console.warn(`[FaceAI] Face recognition unavailable: ${err.message}`);
      return false;
    }
  })();

  return initPromise;
}

export function getFaceEngineStatus() {
  return {
    configured: initialized,
    modelsLoaded: initialized,
    backend: initialized ? faceapi.tf.getBackend() : 'unavailable',
    modelPath: MODEL_PATH,
    threshold: env.faceMatchThreshold,
    error: initError
  };
}

function decodeImageToRgbTensor(buffer) {
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;

  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8;

  let width;
  let height;
  let rgba;

  if (isJpeg) {
    const decoded = jpeg.decode(buffer, { useTArray: true, formatAsRGBA: true });
    width = decoded.width;
    height = decoded.height;
    rgba = decoded.data;
  } else if (isPng) {
    const decoded = PNG.sync.read(buffer);
    width = decoded.width;
    height = decoded.height;
    rgba = decoded.data;
  } else {
    throw new Error('Face scanning supports JPEG and PNG images.');
  }

  // Downscale large images (> 960px wide) to keep inference fast & memory bounded
  const maxDim = 960;
  let step = 1;
  if (width > maxDim || height > maxDim) {
    step = Math.ceil(Math.max(width, height) / maxDim);
  }

  const outW = Math.floor(width / step);
  const outH = Math.floor(height / step);
  const rgb = new Int32Array(outW * outH * 3);

  let outIdx = 0;
  for (let y = 0; y < outH; y++) {
    const srcY = y * step;
    for (let x = 0; x < outW; x++) {
      const srcX = x * step;
      const srcIdx = (srcY * width + srcX) * 4;
      rgb[outIdx++] = rgba[srcIdx];
      rgb[outIdx++] = rgba[srcIdx + 1];
      rgb[outIdx++] = rgba[srcIdx + 2];
    }
  }

  return faceapi.tf.tensor3d(rgb, [outH, outW, 3], 'int32');
}

export async function extractFacesFromBuffer(buffer) {
  const ok = await initFaceRecognition();
  if (!ok) {
    throw new Error(initError || 'Face recognition models are not loaded.');
  }

  const tensor = decodeImageToRgbTensor(buffer);
  try {
    const detections = await faceapi
      .detectAllFaces(tensor, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.45 }))
      .withFaceLandmarks()
      .withFaceDescriptors();

    return detections.map((det) => ({
      descriptor: Array.from(det.descriptor),
      box: {
        x: Math.round(det.detection.box.x),
        y: Math.round(det.detection.box.y),
        width: Math.round(det.detection.box.width),
        height: Math.round(det.detection.box.height)
      },
      score: Number(det.detection.score.toFixed(3))
    }));
  } finally {
    tensor.dispose();
  }
}

export async function loadMediaBuffer(media) {
  if (!media || media.mediaType !== 'photo') return null;
  if (media.mimeType === 'image/svg+xml' || media.url.endsWith('.svg')) {
    return null;
  }

  if (media.storageProvider === 'local' && media.url.startsWith('/uploads/')) {
    const rel = media.url.replace(/^\/uploads\//, '');
    const filePath = path.join(env.serverDir, 'uploads', rel);
    return fs.readFile(filePath);
  }

  if (media.url.startsWith('http://') || media.url.startsWith('https://')) {
    const res = await fetch(media.url);
    if (!res.ok) throw new Error(`Failed to fetch remote photo (${res.status})`);
    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  }

  return null;
}

export async function indexSingleMediaFaces(media, db) {
  const buf = await loadMediaBuffer(media);
  if (!buf) {
    return { skipped: true, facesCount: 0 };
  }

  const faces = await extractFacesFromBuffer(buf);
  await db.upsertFaceIndex(media.id, faces);
  await db.updateMedia(media.id, { faceIndexed: true, faceCount: faces.length });
  return { skipped: false, facesCount: faces.length };
}

export function euclideanDistance(descA, descB) {
  if (!descA || !descB || descA.length !== descB.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < descA.length; i++) {
    const diff = descA[i] - descB[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export function matchSelfieDescriptors(selfieFaces, faceIndexes, threshold = env.faceMatchThreshold) {
  const matchesByMedia = new Map();

  for (const indexRecord of faceIndexes) {
    if (!indexRecord.faces || indexRecord.faces.length === 0) continue;

    let bestDistance = Infinity;
    for (const selfieFace of selfieFaces) {
      for (const targetFace of indexRecord.faces) {
        const dist = euclideanDistance(selfieFace.descriptor, targetFace.descriptor);
        if (dist < bestDistance) {
          bestDistance = dist;
        }
      }
    }

    if (bestDistance <= threshold) {
      const confidence = Math.max(
        50,
        Math.min(99, Math.round((1 - bestDistance / (threshold * 1.45)) * 100))
      );
      matchesByMedia.set(indexRecord.mediaId, {
        mediaId: indexRecord.mediaId,
        distance: Number(bestDistance.toFixed(4)),
        confidence
      });
    }
  }

  return Array.from(matchesByMedia.values()).sort((a, b) => a.distance - b.distance);
}
