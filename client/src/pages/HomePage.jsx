import { ArrowRight, Bookmark, Camera, Heart, Images, MessageCircle, Sparkles, Trophy, UploadCloud } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroVideoSection } from '../components/HeroVideoSection';
import { LightboxModal } from '../components/LightboxModal';
import { FloralCorner, GoldDivider } from '../components/Ornament';
import { apiRequest, resolveMediaUrl } from '../lib/api';

const EVENT_FALLBACKS = [
  {
    category: 'Mehendi',
    title: 'Mehendi',
    subtitle: 'Henna Art & Folk Melodies',
    cover: '/uploads/seed/mehendi-cover.svg'
  },
  {
    category: 'Bidhhi',
    title: 'Bidhhi',
    subtitle: 'Morning Prayers & Sacred Rituals',
    cover: '/uploads/seed/haldi-cover.svg'
  },
  {
    category: 'Haldi',
    title: 'Haldi',
    subtitle: 'Gaye Holud & Morning Blessings',
    cover: '/uploads/seed/haldi-cover.svg'
  },
  {
    category: 'Wedding',
    title: 'Wedding',
    subtitle: 'Subho Bibaho & Sacred Vows',
    cover: '/uploads/seed/wedding-cover.svg'
  },
  {
    category: 'Reception',
    title: 'Reception',
    subtitle: 'Bou Bhat & Royal Celebration',
    cover: '/uploads/seed/reception-cover.svg'
  }
];

const SPECIAL_FEATURES = [
  {
    title: 'Wedding Photo Gallery',
    description: 'Browse curated & guest-shared memories organized by every ceremony.',
    icon: Images,
    to: '/gallery',
    cta: 'Open Gallery'
  },
  {
    title: 'Upload Your Memories',
    description: 'Share candid photos and videos from your phone straight to our family album.',
    icon: UploadCloud,
    to: '/upload',
    cta: 'Share Photos & Videos'
  },
  {
    title: 'Saved Wedding Photos',
    description: 'Bookmark your favorite portraits, like cherished moments, and share warm comments.',
    icon: Bookmark,
    to: '/saved',
    cta: 'View Saved Photos'
  },
  {
    title: 'Wedding Puzzle Moment',
    description: 'Solve a random Wedding or Reception photo puzzle and race for the fastest time.',
    icon: Trophy,
    to: '/quiz',
    cta: 'Play Puzzle Moment'
  }
];

export function HomePage() {
  const [data, setData] = useState(null);
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    apiRequest('/api/wedding/home')
      .then((res) => {
        setData(res);
        setMemories(res?.memoriesPreview || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const settings = data?.settings || {};
  const albums = data?.albums || [];
  const counts = data?.countsByCategory || {};

  const handleInteractionChange = (mediaId, patch) => {
    setMemories((prev) => prev.map((m) => (m.id === mediaId ? { ...m, ...patch } : m)));
  };

  const eventCards = EVENT_FALLBACKS.map((ev) => {
    const matchedAlbum = albums.find((a) => a.category === ev.category);
    return {
      ...ev,
      cover: matchedAlbum?.coverImage || ev.cover,
      description: matchedAlbum?.description || ev.subtitle,
      count: counts[ev.category] || 0
    };
  });

  return (
    <div>
      {/* 1. Hero Video Section (Uses both uploaded MP4 videos) */}
      <HeroVideoSection
        heroTitle={settings.heroTitle}
        heroSubtitle={settings.heroSubtitle}
        coupleNames={settings.coupleNames}
      />

      {/* 2. Welcome Section (Warm Ivory Section for Readability & Contrast) */}
      <section
        id="welcome-section"
        className="relative bg-[#F7F0E8] text-[#27151A] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-hidden"
      >
        <FloralCorner className="w-28 h-28 absolute top-3 left-3 !text-[#C5A15B]/50" />
        <FloralCorner className="w-28 h-28 absolute bottom-3 right-3 rotate-180 !text-[#C5A15B]/50" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#4A101F]/10 border border-[#C5A15B]/50 text-[#701C32] text-xs font-semibold uppercase tracking-[0.22em] mb-5">
            <Heart className="w-3.5 h-3.5 fill-[#701C32]/20" />
            <span>{settings.weddingDate || 'Wedding Celebration Date'}</span>
          </div>

          <h2 className="font-serif-royal text-3xl sm:text-5xl font-bold text-[#4A101F]">
            {settings.coupleNames || 'Bride Name & Groom Name'}
          </h2>
          <p className="font-serif-royal italic text-lg sm:text-xl text-[#701C32] mt-2">
            {settings.welcomeHeading || 'Subho Bibaho — Welcome to Our Wedding Album'}
          </p>

          <GoldDivider />

          <p className="text-base sm:text-lg text-[#27151A]/85 leading-relaxed max-w-3xl mx-auto">
            {settings.welcomeMessage ||
              'With the blessings of our elders and the warmth of every cherished friend and relative, we invite you to relive the laughter, rituals, music, and timeless moments from our celebration.'}
          </p>
        </div>
      </section>

      {/* 3. Explore Wedding Events */}
      <section className="bg-[#4A101F] alpana-bg py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-y border-[#C5A15B]/25">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs tracking-[0.28em] uppercase text-[#C5A15B]">Ceremonies & Rituals</p>
            <h2 className="font-serif-royal text-3xl sm:text-4xl font-bold text-[#F7F0E8] mt-2">
              Explore Wedding Events
            </h2>
            <GoldDivider />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {eventCards.map((ev) => (
              <div
                key={ev.category}
                className="group rounded-2xl overflow-hidden bg-[#27151A] border border-[#C5A15B]/35 shadow-xl hover:-translate-y-1 hover:border-[#E7CF94] transition duration-300 flex flex-col"
              >
                <div className="relative h-56 overflow-hidden bg-[#3B0B18]">
                  <img
                    src={resolveMediaUrl(ev.cover)}
                    alt={ev.title}
                    loading="lazy"
                    className="w-full h-full object-cover object-[50%_30%] group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#27151A] via-transparent to-transparent" />
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#27151A]/80 border border-[#C5A15B]/45 text-[#E7CF94]">
                    {ev.count} {ev.count === 1 ? 'Photo' : 'Photos'}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif-royal text-2xl font-semibold text-[#E7CF94]">
                      {ev.title}
                    </h3>
                    <p className="text-sm text-[#F7F0E8]/75 mt-1.5 line-clamp-2">{ev.description}</p>
                  </div>
                  <Link
                    to={`/gallery?event=${ev.category}`}
                    className="mt-5 inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border border-[#C5A15B]/60 text-[#E7CF94] text-sm font-medium hover:bg-[#C5A15B] hover:text-[#27151A] transition"
                  >
                    <span>Explore {ev.title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Selected Wedding Memories Grid */}
      <section className="bg-[#F7F0E8] text-[#27151A] py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.28em] uppercase text-[#701C32] font-semibold">
                Curated Highlights
              </p>
              <h2 className="font-serif-royal text-3xl sm:text-4xl font-bold text-[#4A101F] mt-1">
                Wedding Memories
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4A101F] text-[#E7CF94] text-sm font-medium hover:bg-[#701C32] transition self-start sm:self-auto"
            >
              <Camera className="w-4 h-4" />
              View Full Gallery
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-56 rounded-xl bg-[#4A101F]/10 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {memories.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative rounded-xl overflow-hidden bg-[#27151A] border border-[#C5A15B]/40 shadow-md text-left cursor-pointer aspect-[4/3]"
                >
                  <img
                    src={resolveMediaUrl(photo.thumbnailUrl || photo.url)}
                    alt={photo.caption || photo.title}
                    loading="lazy"
                    className="w-full h-full object-cover object-[50%_25%] group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#27151A]/90 via-[#27151A]/20 to-transparent opacity-85 group-hover:opacity-100 transition" />
                  <div className="absolute bottom-3 left-3 right-3">
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-[#C5A15B] text-[#27151A] font-semibold mb-1">
                      {photo.category}
                    </span>
                    <p className="text-sm text-[#F7F0E8] font-medium line-clamp-1">
                      {photo.caption || photo.title}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-[#E7CF94] mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Heart className={`w-3 h-3 ${photo.isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                        {photo.likesCount || 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="w-3 h-3" />
                        {photo.commentsCount || 0}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Our Special Features */}
      <section className="bg-gradient-to-b from-[#27151A] to-[#4A101F] py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#C5A15B]/25">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-1.5 text-xs tracking-[0.26em] uppercase text-[#C5A15B]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Interactive Celebration</span>
            </div>
            <h2 className="font-serif-royal text-3xl sm:text-4xl font-bold text-[#F7F0E8] mt-2">
              Our Special Features
            </h2>
            <GoldDivider />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {SPECIAL_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <Link
                  key={feat.to}
                  to={feat.to}
                  className="group rounded-2xl bg-[#27151A]/85 border border-[#C5A15B]/35 p-6 hover:border-[#E7CF94] hover:-translate-y-1 transition duration-300 flex flex-col justify-between shadow-xl"
                >
                  <div>
                    <div className="w-12 h-12 rounded-xl royal-gold-gradient text-[#27151A] flex items-center justify-center mb-5 group-hover:scale-105 transition">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-serif-royal text-xl font-semibold text-[#E7CF94]">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-[#F7F0E8]/75 mt-2.5 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                  <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C5A15B] group-hover:text-[#E7CF94]">
                    <span>{feat.cta}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <LightboxModal
        items={memories}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        onInteractionChange={handleInteractionChange}
      />
    </div>
  );
}
