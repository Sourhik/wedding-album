import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..', '..');

dotenv.config({ path: path.join(rootDir, '.env') });

export const env = {
  rootDir,
  serverDir: path.join(rootDir, 'server'),
  clientDir: path.join(rootDir, 'client'),
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-royal-maroon-secret-change-in-production',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'RoyalWeddingAdmin@2026',
  defaultGuestPassword: process.env.DEFAULT_GUEST_PASSWORD || 'SUBHO_BIBAHO_2026',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'royal-wedding-memories',
    get isConfigured() {
      return Boolean(this.cloudName && this.apiKey && this.apiSecret);
    }
  },
  faceMatchThreshold: Number(process.env.FACE_MATCH_THRESHOLD) || 0.58
};
