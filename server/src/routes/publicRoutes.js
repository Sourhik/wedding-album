import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { db } from '../db/store.js';
import { signGuestToken } from '../middleware/auth.js';

const router = Router();

router.get('/bootstrap', async (_req, res, next) => {
  try {
    const settings = await db.getSettings();
    res.json({
      coupleNames: settings.coupleNames,
      brideName: settings.brideName,
      groomName: settings.groomName,
      weddingDate: settings.weddingDate,
      heroTitle: settings.heroTitle,
      heroSubtitle: settings.heroSubtitle,
      footerCopyright: settings.footerCopyright,
      guestAccessMode: settings.guestAccessMode,
      guestPasswordHint: settings.guestPasswordHint,
      faceSearchEnabled: settings.faceSearchEnabled,
      quizEnabled: settings.quizEnabled
    });
  } catch (err) {
    next(err);
  }
});

router.post('/guest/unlock', async (req, res, next) => {
  try {
    const { password = '', inviteToken = '' } = req.body || {};
    const settings = await db.getSettings();

    if (settings.guestAccessMode === 'public') {
      return res.json({ unlocked: true, guestToken: signGuestToken('public'), mode: 'public' });
    }

    if (
      inviteToken &&
      settings.shareInviteToken &&
      inviteToken.trim() === settings.shareInviteToken
    ) {
      return res.json({
        unlocked: true,
        guestToken: signGuestToken(settings.guestAccessMode),
        mode: settings.guestAccessMode
      });
    }

    if (settings.guestAccessMode === 'link') {
      return res.status(401).json({
        error: 'This album requires a valid shareable wedding invitation link.'
      });
    }

    if (!password || !settings.guestPasswordHash) {
      return res.status(401).json({ error: 'Please enter the family wedding passcode.' });
    }

    const valid = await bcrypt.compare(password.trim(), settings.guestPasswordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Incorrect wedding passcode. Please try again.' });
    }

    return res.json({
      unlocked: true,
      guestToken: signGuestToken('private'),
      mode: 'private'
    });
  } catch (err) {
    next(err);
  }
});

export default router;
