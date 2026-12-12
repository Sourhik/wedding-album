import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { db } from '../db/store.js';

export function signAdminToken(username) {
  return jwt.sign({ role: 'admin', username }, env.jwtSecret, { expiresIn: '12h' });
}

export function signGuestToken(mode) {
  return jwt.sign({ role: 'guest', mode }, env.jwtSecret, { expiresIn: '7d' });
}

export function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

  if (!token) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'Admin privileges required.' });
    }
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired admin session.' });
  }
}

export async function requireGuestAccess(req, res, next) {
  try {
    const settings = await db.getSettings();

    // Allow authenticated admin to browse guest endpoints too
    const adminHeader = req.headers.authorization || '';
    if (adminHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(adminHeader.slice(7), env.jwtSecret);
        if (decoded.role === 'admin') {
          return next();
        }
      } catch {
        // Ignore invalid admin header and check guest credentials
      }
    }

    if (settings.guestAccessMode === 'public') {
      return next();
    }

    // Check shareable invite token header
    const inviteToken = req.headers['x-invite-token'];
    if (
      settings.guestAccessMode === 'link' &&
      inviteToken &&
      settings.shareInviteToken &&
      inviteToken === settings.shareInviteToken
    ) {
      return next();
    }

    // Check guest session JWT
    const guestToken = req.headers['x-guest-token'];
    if (!guestToken) {
      return res.status(403).json({
        error: 'Guest access verification required.',
        guestAccessMode: settings.guestAccessMode
      });
    }

    const decoded = jwt.verify(guestToken, env.jwtSecret);
    if (decoded.role !== 'guest') {
      return res.status(403).json({ error: 'Invalid guest session.' });
    }

    next();
  } catch {
    return res.status(403).json({ error: 'Guest session expired or invalid. Please unlock again.' });
  }
}
