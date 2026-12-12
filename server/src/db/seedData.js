import bcrypt from 'bcryptjs';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';

function createRoyalCardSvg({ title, subtitle, category, bgFrom, bgTo, motif }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgFrom}"/>
      <stop offset="100%" stop-color="${bgTo}"/>
    </linearGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E7CF94"/>
      <stop offset="50%" stop-color="#C5A15B"/>
      <stop offset="100%" stop-color="#9A7534"/>
    </linearGradient>
    <pattern id="alpana" width="120" height="120" patternUnits="userSpaceOnUse">
      <circle cx="60" cy="60" r="44" fill="none" stroke="#C5A15B" stroke-opacity="0.12" stroke-width="1.2"/>
      <circle cx="60" cy="60" r="18" fill="none" stroke="#C5A15B" stroke-opacity="0.16" stroke-width="1"/>
      <path d="M60 10 Q75 35 60 60 Q45 35 60 10 Z" fill="#C5A15B" fill-opacity="0.06"/>
      <path d="M60 110 Q75 85 60 60 Q45 85 60 110 Z" fill="#C5A15B" fill-opacity="0.06"/>
      <path d="M10 60 Q35 45 60 60 Q35 75 10 60 Z" fill="#C5A15B" fill-opacity="0.06"/>
      <path d="M110 60 Q85 45 60 60 Q85 75 110 60 Z" fill="#C5A15B" fill-opacity="0.06"/>
    </pattern>
  </defs>
  <rect width="1200" height="800" fill="url(#bg)"/>
  <rect width="1200" height="800" fill="url(#alpana)"/>
  <rect x="36" y="36" width="1128" height="728" fill="none" stroke="url(#gold)" stroke-width="2" rx="12"/>
  <rect x="52" y="52" width="1096" height="696" fill="none" stroke="url(#gold)" stroke-opacity="0.45" stroke-width="1" rx="8"/>
  <g transform="translate(600, 290)">
    <circle cx="0" cy="0" r="118" fill="none" stroke="url(#gold)" stroke-width="1.5" stroke-dasharray="6 6"/>
    <circle cx="0" cy="0" r="96" fill="#27151A" fill-opacity="0.5" stroke="url(#gold)" stroke-width="1.5"/>
    <text x="0" y="18" text-anchor="middle" font-size="68" fill="#E7CF94" font-family="Georgia, serif">${motif}</text>
  </g>
  <text x="600" y="475" text-anchor="middle" font-size="22" letter-spacing="8" fill="#C5A15B" font-family="Georgia, serif">${category.toUpperCase()}</text>
  <text x="600" y="545" text-anchor="middle" font-size="56" fill="#F7F0E8" font-family="Georgia, serif" font-weight="bold">${title}</text>
  <line x1="420" y1="580" x2="780" y2="580" stroke="url(#gold)" stroke-width="1.5"/>
  <text x="600" y="630" text-anchor="middle" font-size="26" fill="#E7CF94" font-family="Georgia, serif" font-style="italic">${subtitle}</text>
</svg>`;
}

export async function ensureSeedAssets() {
  const seedDir = path.join(env.serverDir, 'uploads', 'seed');
  await fs.mkdir(seedDir, { recursive: true });

  const assets = [
    {
      filename: 'haldi-cover.svg',
      title: 'Gaye Holud & Haldi',
      subtitle: 'Golden Turmeric Blessings & Joyful Morning',
      category: 'Haldi',
      bgFrom: '#5B2214',
      bgTo: '#3D150D',
      motif: '❀'
    },
    {
      filename: 'mehendi-cover.svg',
      title: 'Mehendi & Sangeet',
      subtitle: 'Henna Art, Folk Melodies & Evening Dance',
      category: 'Mehendi',
      bgFrom: '#4A101F',
      bgTo: '#27151A',
      motif: '❋'
    },
    {
      filename: 'wedding-cover.svg',
      title: 'Subho Bibaho',
      subtitle: 'Shubho Drishti, Mala Badal & Saat Paak',
      category: 'Wedding',
      bgFrom: '#701C32',
      bgTo: '#3B0B18',
      motif: '❖'
    },
    {
      filename: 'reception-cover.svg',
      title: 'Bou Bhat & Reception',
      subtitle: 'A Royal Evening of Feast, Toasts & Celebration',
      category: 'Reception',
      bgFrom: '#3B0B18',
      bgTo: '#27151A',
      motif: '✦'
    }
  ];

  for (const asset of assets) {
    const filePath = path.join(seedDir, asset.filename);
    try {
      await fs.access(filePath);
    } catch {
      await fs.writeFile(filePath, createRoyalCardSvg(asset), 'utf8');
    }
  }
}

export async function buildInitialSeedData() {
  const guestPasswordHash = await bcrypt.hash(env.defaultGuestPassword, 10);
  const shareInviteToken = uuidv4().replace(/-/g, '').slice(0, 16);

  const albums = [
    {
      id: 'album-bidhhi',
      title: 'Bidhhi & Morning Rituals',
      category: 'Bidhhi',
      description: 'Auspicious morning Bidhhi prayers, shankha-pola blessings, and family rituals.',
      coverImage: '/uploads/seed/haldi-cover.svg',
      coverPublicId: '',
      isPublished: true,
      order: 1
    },
    {
      id: 'album-haldi',
      title: 'Gaye Holud & Haldi Morning',
      category: 'Haldi',
      description: 'Marigold garlands, auspicious turmeric rituals, and sunlit family laughter.',
      coverImage: '/uploads/seed/haldi-cover.svg',
      coverPublicId: '',
      isPublished: true,
      order: 2
    },
    {
      id: 'album-mehendi',
      title: 'Mehendi & Sangeet Night',
      category: 'Mehendi',
      description: 'Intricate henna motifs, dhol beats, and unforgettable family performances.',
      coverImage: '/uploads/seed/mehendi-cover.svg',
      coverPublicId: '',
      isPublished: true,
      order: 3
    },
    {
      id: 'album-wedding',
      title: 'Subho Bibaho Ceremony',
      category: 'Wedding',
      description: 'Boron, Saat Paak, Shubho Drishti, and the sacred Sindoor Daan.',
      coverImage: '/uploads/seed/wedding-cover.svg',
      coverPublicId: '',
      isPublished: true,
      order: 4
    },
    {
      id: 'album-reception',
      title: 'Grand Reception & Bou Bhat',
      category: 'Reception',
      description: 'Candlelit portraits, heartfelt blessings, and a joyous wedding feast.',
      coverImage: '/uploads/seed/reception-cover.svg',
      coverPublicId: '',
      isPublished: true,
      order: 5
    }
  ];

  const media = [
    {
      id: 'seed-media-1',
      title: 'Gaye Holud Blessings',
      caption: 'Morning turmeric ceremony surrounded by marigolds and family elders.',
      category: 'Haldi',
      albumId: 'album-haldi',
      mediaType: 'photo',
      url: '/uploads/seed/haldi-cover.svg',
      publicId: '',
      storageProvider: 'seed',
      mimeType: 'image/svg+xml',
      sizeBytes: 0,
      uploadedBy: 'Wedding Album',
      source: 'admin',
      status: 'approved',
      isPublished: true,
      isFeatured: true,
      tags: ['haldi', 'gaye holud', 'ritual', 'morning'],
      taggedPeople: ['Bride', 'Family'],
      faceIndexed: false,
      faceCount: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: 'seed-media-2',
      title: 'Mehendi Celebration',
      caption: 'Intricate bridal henna and joyous evening melodies.',
      category: 'Mehendi',
      albumId: 'album-mehendi',
      mediaType: 'photo',
      url: '/uploads/seed/mehendi-cover.svg',
      publicId: '',
      storageProvider: 'seed',
      mimeType: 'image/svg+xml',
      sizeBytes: 0,
      uploadedBy: 'Wedding Album',
      source: 'admin',
      status: 'approved',
      isPublished: true,
      isFeatured: true,
      tags: ['mehendi', 'henna', 'sangeet'],
      taggedPeople: ['Bride', 'Friends'],
      faceIndexed: false,
      faceCount: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: 'seed-media-3',
      title: 'Subho Bibaho Sacred Vows',
      caption: 'Traditional Bengali Benarasi grace at the sacred wedding mandap.',
      category: 'Wedding',
      albumId: 'album-wedding',
      mediaType: 'photo',
      url: '/uploads/seed/wedding-cover.svg',
      publicId: '',
      storageProvider: 'seed',
      mimeType: 'image/svg+xml',
      sizeBytes: 0,
      uploadedBy: 'Wedding Album',
      source: 'admin',
      status: 'approved',
      isPublished: true,
      isFeatured: true,
      tags: ['wedding', 'bibaho', 'saat paak', 'sindoor'],
      taggedPeople: ['Bride', 'Groom'],
      faceIndexed: false,
      faceCount: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: 'seed-media-4',
      title: 'Royal Reception Evening',
      caption: 'Celebrating a lifetime together with family, music, and warm wishes.',
      category: 'Reception',
      albumId: 'album-reception',
      mediaType: 'photo',
      url: '/uploads/seed/reception-cover.svg',
      publicId: '',
      storageProvider: 'seed',
      mimeType: 'image/svg+xml',
      sizeBytes: 0,
      uploadedBy: 'Wedding Album',
      source: 'admin',
      status: 'approved',
      isPublished: true,
      isFeatured: true,
      tags: ['reception', 'bou bhat', 'celebration'],
      taggedPeople: ['Bride', 'Groom', 'Family'],
      faceIndexed: false,
      faceCount: 0,
      createdAt: new Date().toISOString()
    }
  ];

  const quizQuestions = [
    {
      id: 'q-1',
      question: 'Where did the couple first meet?',
      options: [
        'At a college cultural fest',
        'Through a mutual family friend',
        'At a cozy Kolkata café',
        'During an office project'
      ],
      correctIndex: 1,
      order: 1
    },
    {
      id: 'q-2',
      question: 'Who proposed first?',
      options: [
        'The Groom planned a surprise proposal',
        'The Bride popped the question first',
        'Both families decided together',
        'On a spontaneous road trip together'
      ],
      correctIndex: 0,
      order: 2
    },
    {
      id: 'q-3',
      question: "What is the couple's favourite weekend activity?",
      options: [
        'Long late-night drives with old songs',
        'Exploring new street food spots',
        'Binge-watching thrillers at home',
        'Morning walks by the lake'
      ],
      correctIndex: 1,
      order: 3
    },
    {
      id: 'q-4',
      question: 'Who is more talkative of the two?',
      options: [
        'Definitely the Bride',
        'Definitely the Groom',
        'Both talk non-stop together',
        'Neither — they communicate in glances'
      ],
      correctIndex: 0,
      order: 4
    },
    {
      id: 'q-5',
      question: 'What is their all-time favourite comfort food?',
      options: [
        'Kolkata Biryani & Mutton Kosha',
        'Butter Chicken & Garlic Naan',
        'Wood-fired Pizza & Gelato',
        'Steamed Dim Sum & Ramen'
      ],
      correctIndex: 0,
      order: 5
    }
  ];

  const settings = {
    key: 'main',
    coupleNames: 'Saptabarna & Ayan',
    brideName: 'Saptabarna',
    groomName: 'Ayan',
    weddingDate: '5th and 7th December, Dankuni',
    heroTitle: 'A Forever Beginning',
    heroSubtitle: 'Celebrating Love, Family & Beautiful Memories',
    welcomeHeading: 'Subho Bibaho — Welcome to Our Digital Wedding Album',
    welcomeMessage:
      'With the blessings of our elders and the warmth of every cherished friend and relative, we invite you to relive the laughter, rituals, music, and timeless moments of our celebration.',
    footerCopyright: 'Crafted with love for our family & cherished guests.',
    guestAccessMode: 'private',
    guestPasswordHash,
    guestPasswordHint: `Default family passcode: ${env.defaultGuestPassword} (editable in Admin Dashboard)`,
    shareInviteToken,
    faceSearchEnabled: true,
    quizEnabled: true,
    quizAllowRetakes: false
  };

  return {
    settings,
    albums,
    media,
    quizQuestions,
    leaderboard: [],
    faceIndexes: [],
    faceConsentLogs: [],
    faceDeletionRequests: [],
    guestFeedbacks: [],
    photoInteractions: {}
  };
}
