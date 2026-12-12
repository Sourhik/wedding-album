const GUEST_TOKEN_KEY = 'wedding_guest_token';
const INVITE_TOKEN_KEY = 'wedding_invite_token';
const ADMIN_TOKEN_KEY = 'wedding_admin_token';
const GUEST_SESSION_KEY = 'wedding_guest_session_id';

export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function resolveApiUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (
    url.startsWith('/videos/') ||
    url.startsWith('/uploads/albums/') ||
    url.startsWith('/uploads/seed/')
  ) {
    return url;
  }
  return `${API_BASE}${url.startsWith('/') ? url : `/${url}`}`;
}

export function getGuestSessionId() {
  let id = localStorage.getItem(GUEST_SESSION_KEY);
  if (!id) {
    id = `gs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(GUEST_SESSION_KEY, id);
  }
  return id;
}

export function getGuestToken() {
  return localStorage.getItem(GUEST_TOKEN_KEY) || '';
}

export function setGuestToken(token) {
  if (token) localStorage.setItem(GUEST_TOKEN_KEY, token);
  else localStorage.removeItem(GUEST_TOKEN_KEY);
}

export function getInviteToken() {
  return localStorage.getItem(INVITE_TOKEN_KEY) || '';
}

export function setInviteToken(token) {
  if (token) localStorage.setItem(INVITE_TOKEN_KEY, token);
  else localStorage.removeItem(INVITE_TOKEN_KEY);
}

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
  else localStorage.removeItem(ADMIN_TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, isFormData = false, admin = false, headers = {} } = options;

  const finalHeaders = { ...headers };
  if (!isFormData && body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const adminToken = getAdminToken();
  const guestToken = getGuestToken();
  const inviteToken = getInviteToken();

  if (admin && adminToken) {
    finalHeaders.Authorization = `Bearer ${adminToken}`;
  } else {
    finalHeaders['x-guest-session'] = getGuestSessionId();
    if (guestToken) finalHeaders['x-guest-token'] = guestToken;
    if (inviteToken) finalHeaders['x-invite-token'] = inviteToken;
    if (adminToken) finalHeaders.Authorization = `Bearer ${adminToken}`;
  }

  const response = await fetch(resolveApiUrl(path), {
    method,
    headers: finalHeaders,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export function uploadWithProgress(path, formData, onProgress, { admin = false } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', resolveApiUrl(path));

    const adminToken = getAdminToken();
    const guestToken = getGuestToken();
    const inviteToken = getInviteToken();

    if (admin && adminToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${adminToken}`);
    } else {
      if (guestToken) xhr.setRequestHeader('x-guest-token', guestToken);
      if (inviteToken) xhr.setRequestHeader('x-invite-token', inviteToken);
      if (adminToken) xhr.setRequestHeader('Authorization', `Bearer ${adminToken}`);
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new Error(data.error || `Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading media.'));
    xhr.send(formData);
  });
}
