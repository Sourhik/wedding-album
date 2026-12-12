import { v4 as uuidv4 } from 'uuid';

const IMAGE_EXT_RE = /\.(jpe?g|png|webp)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm)$/i;

export function extractDriveFolderId(input) {
  const str = (input || '').trim();
  const match = str.match(/folders\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9_-]{15,}$/.test(str)) return str;
  throw new Error('Invalid Google Drive folder URL or ID.');
}

export async function fetchPublicDriveFolderEntries(folderId) {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${folderId}`);
  if (!res.ok) {
    throw new Error(`Could not access Google Drive folder (HTTP ${res.status}).`);
  }
  const html = await res.text();
  if (html.includes('ServiceLogin') || html.includes('accounts.google.com/v3/signin')) {
    throw new Error(
      'This Google Drive folder is private. Please set sharing to "Anyone with the link -> Viewer".'
    );
  }

  const entries = [];
  const regex = /id="entry-([^"]+)"[^>]*>.*?<div class="flip-entry-title">([^<]+)<\/div>/gs;
  for (const m of html.matchAll(regex)) {
    const fileId = m[1];
    const name = m[2].trim();
    if (IMAGE_EXT_RE.test(name)) {
      entries.push({ fileId, name, mediaType: 'photo' });
    } else if (VIDEO_EXT_RE.test(name)) {
      entries.push({ fileId, name, mediaType: 'video' });
    }
  }
  return entries;
}

export async function syncDriveFolderToStore({
  db,
  folderUrlOrId,
  category,
  albumId = '',
  uploadedBy = 'Wedding Photographer',
  featureTopCount = 4
}) {
  const folderId = extractDriveFolderId(folderUrlOrId);
  const entries = await fetchPublicDriveFolderEntries(folderId);
  if (entries.length === 0) {
    return { imported: 0, skipped: 0, totalFound: 0 };
  }

  const existingMedia = await db.listMedia({ category });
  const existingDriveIds = new Set(
    existingMedia.map((m) => m.driveFileId).filter(Boolean)
  );

  // Also ensure target album exists
  let targetAlbumId = albumId;
  if (!targetAlbumId) {
    const albums = await db.listAlbums({ category });
    targetAlbumId = albums[0]?.id || '';
  }

  const newItems = [];
  let skipped = 0;

  // Sort photos before videos for featured selection; keep order stable
  entries.forEach((entry, idx) => {
    if (existingDriveIds.has(entry.fileId)) {
      skipped += 1;
      return;
    }

    const baseTitle = entry.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
    const isPhoto = entry.mediaType === 'photo';

    newItems.push({
      id: `media-gd-${entry.fileId.slice(0, 12)}-${uuidv4().slice(0, 4)}`,
      title: baseTitle,
      caption: `${category} Ceremony — ${baseTitle}`,
      category,
      albumId: targetAlbumId,
      mediaType: entry.mediaType,
      url: isPhoto
        ? `https://lh3.googleusercontent.com/d/${entry.fileId}=w1400`
        : `https://drive.google.com/uc?export=download&id=${entry.fileId}`,
      thumbnailUrl: isPhoto
        ? `https://lh3.googleusercontent.com/d/${entry.fileId}=w600`
        : `https://lh3.googleusercontent.com/d/${entry.fileId}=w600`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${entry.fileId}`,
      embedUrl: isPhoto ? '' : `https://drive.google.com/file/d/${entry.fileId}/preview`,
      driveFileId: entry.fileId,
      publicId: entry.fileId,
      storageProvider: 'gdrive',
      mimeType: isPhoto ? 'image/jpeg' : 'video/mp4',
      sizeBytes: 0,
      uploadedBy,
      source: 'admin',
      status: 'approved',
      isPublished: true,
      isFeatured: isPhoto && idx < featureTopCount,
      tags: [category.toLowerCase(), 'google-drive'],
      taggedPeople: [],
      faceIndexed: false,
      faceCount: 0,
      createdAt: new Date(Date.now() - idx * 1000).toISOString()
    });
  });

  if (newItems.length > 0) {
    await db.bulkCreateMedia(newItems);
  }

  // Update album cover with the first real Drive photo if currently using SVG placeholder
  const firstPhoto = newItems.find((m) => m.mediaType === 'photo');
  if (firstPhoto && targetAlbumId) {
    const album = await db.getAlbum(targetAlbumId);
    if (album && (!album.coverImage || album.coverImage.endsWith('.svg'))) {
      await db.updateAlbum(targetAlbumId, {
        coverImage: firstPhoto.thumbnailUrl || firstPhoto.url
      });
    }
  }

  return {
    imported: newItems.length,
    skipped,
    totalFound: entries.length,
    photosImported: newItems.filter((i) => i.mediaType === 'photo').length,
    videosImported: newItems.filter((i) => i.mediaType === 'video').length
  };
}
