import { Bookmark, ChevronDown, Film, Sparkles, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const HERO_CLIPS = [
  {
    src: '/videos/wedding-intro-2.mp4',
    label: 'Clip I'
  },
  {
    src: '/videos/wedding-intro-1.mp4',
    label: 'Clip II'
  }
];

export function HeroVideoSection({ heroTitle, heroSubtitle, coupleNames }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const videoRefs = useRef([]);
  const soundBlockedRef = useRef(false);

  const playWithSound = useCallback((idx) => {
    const vid = videoRefs.current[idx];
    if (!vid) return;

    vid.muted = false;
    vid.volume = 1;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          soundBlockedRef.current = false;
        })
        .catch(() => {
          // If browser blocks unmuted autoplay on a zero-interaction reload,
          // keep video playing visually and silently enable audio on first gesture.
          soundBlockedRef.current = true;
          vid.muted = true;
          vid.play().catch(() => {});
        });
    }
  }, []);

  useEffect(() => {
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      if (idx === activeIndex) {
        vid.currentTime = 0;
        playWithSound(idx);
      } else {
        vid.pause();
      }
    });
  }, [activeIndex, playWithSound]);

  useEffect(() => {
    const syncUnmute = () => {
      if (!soundBlockedRef.current) return;
      const vid = videoRefs.current[activeIndex];
      if (!vid) return;
      vid.muted = false;
      vid.volume = 1;
      vid
        .play()
        .then(() => {
          soundBlockedRef.current = false;
        })
        .catch(() => {});
    };

    window.addEventListener('pointerdown', syncUnmute, { passive: true });
    window.addEventListener('touchstart', syncUnmute, { passive: true });
    window.addEventListener('keydown', syncUnmute, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', syncUnmute);
      window.removeEventListener('touchstart', syncUnmute);
      window.removeEventListener('keydown', syncUnmute);
    };
  }, [activeIndex]);

  const handleVideoEnded = (idx) => {
    if (idx === activeIndex) {
      setActiveIndex((prev) => (prev + 1) % HERO_CLIPS.length);
    }
  };

  return (
    <section className="relative w-full overflow-hidden bg-[#27151A]">
      {/* Cinematic 16:9 / viewport-balanced container without distorting video */}
      <div className="relative w-full aspect-video min-h-[460px] max-h-[90vh]">
        {/* Poster / Loading Fallback */}
        {!isReady && (
          <div className="absolute inset-0 bg-gradient-to-br from-[#4A101F] via-[#701C32] to-[#27151A] flex items-center justify-center z-0">
            <div className="text-center space-y-2 animate-pulse">
              <Sparkles className="w-8 h-8 text-[#C5A15B] mx-auto" />
              <p className="text-xs tracking-[0.25em] uppercase text-[#E7CF94]">
                Loading Wedding Film...
              </p>
            </div>
          </div>
        )}

        {/* Dual Seamless Background Videos */}
        {HERO_CLIPS.map((clip, idx) => (
          <video
            key={clip.src}
            ref={(el) => {
              videoRefs.current[idx] = el;
            }}
            src={clip.src}
            poster="/uploads/seed/wedding-cover.svg"
            autoPlay={idx === 0}
            playsInline
            preload="auto"
            onCanPlay={() => {
              if (idx === 0) setIsReady(true);
              if (idx === activeIndex && videoRefs.current[idx]?.paused) {
                playWithSound(idx);
              }
            }}
            onVolumeChange={(e) => {
              if (!soundBlockedRef.current && (e.currentTarget.muted || e.currentTarget.volume === 0)) {
                e.currentTarget.muted = false;
                e.currentTarget.volume = 1;
              }
            }}
            onEnded={() => handleVideoEnded(idx)}
            className={`absolute inset-0 w-full h-full object-cover object-[50%_24%] transition-opacity duration-1000 ${
              idx === activeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          />
        ))}

        {/* Subtle Royal Maroon Overlay for Gold Readability */}
        <div
          className="absolute inset-0 z-20 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(39,21,26,0.62) 0%, rgba(74,16,31,0.34) 45%, rgba(39,21,26,0.84) 100%)'
          }}
        />

        {/* Hero Typography & CTA Buttons */}
        <div className="relative z-30 h-full max-w-6xl mx-auto px-4 sm:px-8 flex flex-col items-center justify-center text-center">
          <p className="animate-fade-up text-xs sm:text-sm tracking-[0.34em] uppercase text-[#E7CF94] mb-3 font-medium">
            {coupleNames || 'Subho Bibaho'}
          </p>

          <h1 className="animate-fade-up font-serif-royal text-4xl sm:text-6xl lg:text-7xl font-bold royal-gold-text drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] leading-tight">
            {heroTitle || 'A Forever Beginning'}
          </h1>

          <p className="animate-fade-up-delay-1 mt-4 max-w-2xl text-base sm:text-xl text-[#F7F0E8]/95 font-light tracking-wide drop-shadow">
            {heroSubtitle || 'Celebrating Love, Family & Beautiful Memories'}
          </p>

          <div className="animate-fade-up-delay-2 mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/gallery"
              className="px-7 py-3.5 rounded-full royal-gold-gradient text-[#27151A] font-semibold text-sm sm:text-base shadow-xl hover:scale-[1.03] hover:brightness-110 transition inline-flex items-center gap-2"
            >
              <Film className="w-4 h-4" />
              Explore Wedding Memories
            </Link>
            <Link
              to="/saved"
              className="px-7 py-3.5 rounded-full border border-[#E7CF94]/80 bg-[#27151A]/55 backdrop-blur-sm text-[#F7F0E8] font-semibold text-sm sm:text-base hover:bg-[#4A101F]/85 hover:border-[#E7CF94] transition inline-flex items-center gap-2"
            >
              <Bookmark className="w-4 h-4 text-[#E7CF94]" />
              Saved Photos
            </Link>
          </div>
        </div>

        {/* Bottom Controls: Dual-Clip Switcher & Sound Badge */}
        <div className="absolute bottom-4 left-4 right-4 z-30 flex items-center justify-between">
          <div className="flex items-center gap-2 bg-[#27151A]/65 backdrop-blur-md border border-[#C5A15B]/35 rounded-full px-2.5 py-1.5">
            {HERO_CLIPS.map((clip, idx) => (
              <button
                key={clip.src}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                  idx === activeIndex
                    ? 'royal-gold-gradient text-[#27151A]'
                    : 'text-[#F7F0E8]/80 hover:text-[#E7CF94]'
                }`}
              >
                {clip.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#27151A]/75 backdrop-blur-md border border-[#C5A15B]/55 text-[#E7CF94] text-xs sm:text-sm font-medium select-none">
            <Volume2 className="w-4 h-4" />
            <span>Sound On</span>
          </div>
        </div>
      </div>

      {/* Elegant Scroll-Down Indicator Below Hero */}
      <div className="bg-[#27151A] py-3.5 border-b border-[#C5A15B]/20 flex justify-center">
        <a
          href="#welcome-section"
          className="inline-flex flex-col items-center gap-1 text-[11px] tracking-[0.25em] uppercase text-[#C5A15B] hover:text-[#E7CF94] transition"
        >
          <span>Scroll to Celebrate</span>
          <ChevronDown className="w-4 h-4 animate-scroll-hint" />
        </a>
      </div>
    </section>
  );
}
