import { Heart, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Saved Photos', to: '/saved' },
  { label: 'Upload Memories', to: '/upload' },
  { label: 'Puzzle Moment', to: '/quiz' },
  { label: 'Leaderboard', to: '/leaderboard' }
];

export function Layout() {
  const { bootstrap } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#27151A] text-[#F7F0E8]">
      <header className="sticky top-0 z-40 bg-[#27151A]/90 backdrop-blur-md border-b border-[#C5A15B]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-full border border-[#C5A15B]/60 bg-[#4A101F] flex items-center justify-center text-[#E7CF94] group-hover:scale-105 transition">
              <Heart className="w-4 h-4 fill-[#C5A15B]/30" />
            </span>
            <div>
              <p className="font-serif-royal text-base sm:text-lg font-semibold text-[#F7F0E8] leading-tight">
                {bootstrap?.coupleNames || 'Royal Wedding Album'}
              </p>
              <p className="text-[11px] text-[#C5A15B] tracking-widest uppercase">
                Subho Bibaho
              </p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'text-[#27151A] royal-gold-gradient shadow-sm'
                      : 'text-[#F7F0E8]/85 hover:text-[#E7CF94] hover:bg-[#4A101F]/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-[#C5A15B]/40 text-[#E7CF94]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-[#C5A15B]/20 bg-[#27151A] px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'royal-gold-gradient text-[#27151A]'
                      : 'text-[#F7F0E8]/90 hover:bg-[#4A101F]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#1C0E12] border-t border-[#C5A15B]/30 text-[#F7F0E8]/85">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            <div>
              <h3 className="font-serif-royal text-2xl text-[#E7CF94]">
                {bootstrap?.coupleNames || 'Bride & Groom'}
              </h3>
              <p className="text-sm text-[#C5A15B] mt-1">{bootstrap?.weddingDate}</p>
              <p className="text-xs text-[#F7F0E8]/60 mt-3 max-w-sm">
                A royal Bengali wedding celebration album crafted to preserve our dearest family
                memories forever.
              </p>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm md:justify-center">
              <Link to="/" className="hover:text-[#E7CF94] transition">
                Home
              </Link>
              <Link to="/gallery" className="hover:text-[#E7CF94] transition">
                Gallery
              </Link>
              <Link to="/saved" className="hover:text-[#E7CF94] transition">
                Saved Photos
              </Link>
              <Link to="/upload" className="hover:text-[#E7CF94] transition">
                Upload Memories
              </Link>
              <Link to="/quiz" className="hover:text-[#E7CF94] transition">
                Puzzle Moment
              </Link>
              <Link to="/leaderboard" className="hover:text-[#E7CF94] transition">
                Leaderboard
              </Link>
            </div>

            <div className="md:text-right text-xs text-[#F7F0E8]/60 space-y-1">
              <p>{bootstrap?.footerCopyright || 'With love from our family.'}</p>
              <p>© {new Date().getFullYear()} {bootstrap?.coupleNames || 'Royal Wedding Memories'}. All rights reserved.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
