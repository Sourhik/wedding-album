# Royal Maroon Wedding Memories Platform

A complete, responsive Bengali wedding memories web application built with **React + Vite + Tailwind CSS**, **Node.js + Express**, **MongoDB** (with automatic local persistent JSON fallback), **Cloudinary** (with automatic local disk storage fallback), and **real in-app neural face recognition** (`@vladmandic/face-api` + TensorFlow WASM).

## Features
- **Dual Cinematic Hero Background Videos**: Streams both original uploaded MP4 videos (`client/public/videos/wedding-intro-1.mp4` and `wedding-intro-2.mp4`) seamlessly with muted autoplay, sound toggle, chapter switcher, poster fallback, and smooth fade-in Royal Maroon & Gold overlay.
- **Guest Privacy & Access Control**: Private/password-protected by default (`SUBHO_BIBAHO_2026`), plus Shareable Guest Invite Link or Public mode configurable from Admin Dashboard.
- **Wedding Photo & Video Gallery**: Filter by ceremony (`All`, `Haldi`, `Mehendi`, `Wedding`, `Reception`), search captions/guests/tags, full-screen Lightbox with zoom in/out, keyboard navigation, and photo downloads. Only approved & published items are visible to guests.
- **Guest Upload Queue**: Drag-and-drop multi-file photo/video uploads with live previews, progress bar, type/size validation, and mandatory Admin approval before publishing.
- **Find Me in Wedding Photos (Name + Real AI Selfie Scan)**:
  - **Search by Name**: Matches guest names, tagged people, captions, and tags.
  - **Find by Selfie**: Explicit biometric consent, ephemeral in-memory 128-D neural face descriptor matching against indexed approved wedding photos, plus privacy deletion request controls.
- **Couple Quiz & Top 10 Leaderboard**: Admin-editable MCQ trivia with server-side grading, duplicate submission protection, and gold-styled Top 3 leaderboard highlights.
- **Secure Admin Dashboard**: Protected by JWT admin auth with Overview stats, Album CRUD, Photo/Video management, Guest Upload approval queue, Face Search indexing & privacy request management, Quiz & Leaderboard management, Guest Access settings, and Website content settings.

## Quick Start

1. **Install dependencies** (already installed if running from this workspace):
   ```bash
   npm run install:all
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and update credentials before deploying:
   - `MONGODB_URI`: Optional MongoDB connection string. If left blank, the server automatically persists data in `server/data/db.json`.
   - `JWT_SECRET`: Strong random secret for Admin & Guest JWT sessions.
   - `ADMIN_USERNAME` / `ADMIN_PASSWORD`: Credentials for `/admin/login` (defaults in `.env.example`: `admin` / `RoyalWeddingAdmin@2026`).
   - `DEFAULT_GUEST_PASSWORD`: Initial guest access passcode (default in `.env.example`: `SUBHO_BIBAHO_2026`).
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Optional Cloudinary media storage. If blank, media is stored in `server/uploads/`.

3. **Run in development mode** (starts both Express API on `:5000` and Vite React app on `:5173`):
   ```bash
   npm run dev
   ```

4. **Build & run for production**:
   ```bash
   npm run build
   npm start
   ```
