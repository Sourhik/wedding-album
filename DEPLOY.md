# Publishing Saptabarna & Ayan's Wedding Website Online

Your full-stack app is ready to go live as a public website for all wedding guests.

## Option 1: Permanent Cloud Website (Recommended — Free on Render + MongoDB Atlas)

1. **Create a free MongoDB Atlas database** (so Likes, Comments, Saved Photos, Guest Uploads, Feedback & Puzzle Leaderboard persist forever):
   - Sign up at https://www.mongodb.com/atlas (free M0 cluster).
   - Create a database user, allow network access (`0.0.0.0/0`), and copy the `MONGODB_URI` connection string.
2. **Optional Cloudinary** (for permanent guest photo/video uploads):
   - Create a free account at https://cloudinary.com and copy `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
3. **Push this folder to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Saptabarna & Ayan Wedding Memories Website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
4. **Deploy on Render** (using the included `render.yaml`):
   - Go to https://dashboard.render.com → **New +** → **Blueprint** → connect your GitHub repo.
   - Enter `MONGODB_URI`, `ADMIN_PASSWORD`, and optional `CLOUDINARY_*` keys.
   - Click **Apply** — Render runs `npm run build` and `npm start` and gives you a live `https://...onrender.com` website URL!
   - On first startup, the server automatically migrates all 4,216 imported Google Drive photos/videos, album covers, and couple details into MongoDB.

---

## Option 2: Instant Shareable Link from Your PC (Testing with Family Now)

Your server is already running locally on port `5000`, and `ngrok` is installed on your machine:
1. Open a terminal and run:
   ```bash
   ngrok http 5000
   ```
2. Share the generated `https://....ngrok-free.app` link (or add `/?invite=<token>` from Admin Dashboard → Guest Access Settings) with family members while your PC stays on!
