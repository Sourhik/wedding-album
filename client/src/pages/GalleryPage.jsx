import {
  ArrowUpDown,
  Bookmark,
  Download,
  Film,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Search
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LightboxModal } from '../components/LightboxModal';
import { GoldDivider } from '../components/Ornament';
import { apiRequest, resolveMediaUrl } from '../lib/api';

const CATEGORIES = ['All', 'Mehendi', 'Bidhhi', 'Haldi', 'Wedding', 'Reception'];
const PAGE_SIZE = 48;

export function GalleryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialEvent = searchParams.get('event') || 'All';

  const [category, setCategory] = useState(
    CATEGORIES.includes(initialEvent) ? initialEvent : 'All'
  );
  const [mediaType, setMediaType] = useState('all');
  const [sort, setSort] = useState('sequence-asc');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const loadGallery = useCallback(
    async (targetPage = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const qs = new URLSearchParams({
          category,
          mediaType,
          sort,
          page: String(targetPage),
          limit: String(PAGE_SIZE),
          ...(search.trim() ? { search: search.trim() } : {})
        });
        const res = await apiRequest(`/api/wedding/gallery?${qs.toString()}`);
        const incoming = res.items || [];
        setItems((prev) => (append ? [...prev, ...incoming] : incoming));
        setTotal(res.total ?? incoming.length);
        setPage(res.page ?? targetPage);
        setHasMore(Boolean(res.hasMore));
      } catch {
        if (!append) setItems([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [category, mediaType, sort, search]
  );

  useEffect(() => {
    const timer = setTimeout(() => loadGallery(1, false), 180);
    return () => clearTimeout(timer);
  }, [loadGallery]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    if (cat === 'All') setSearchParams({});
    else setSearchParams({ event: cat });
  };

  const handleToggleLike = async (item) => {
    try {
      const res = await apiRequest(`/api/wedding/media/${item.id}/like`, { method: 'POST' });
      setItems((prev) =>
        prev.map((m) =>
          m.id === item.id ? { ...m, isLiked: res.liked, likesCount: res.likesCount } : m
        )
      );
    } catch {
      // ignore
    }
  };

  const handleToggleSave = async (item) => {
    try {
      const res = await apiRequest(`/api/wedding/media/${item.id}/save`, { method: 'POST' });
      setItems((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, isSaved: res.saved } : m))
      );
    } catch {
      // ignore
    }
  };

  const handleInteractionChange = (mediaId, patch) => {
    setItems((prev) => prev.map((m) => (m.id === mediaId ? { ...m, ...patch } : m)));
  };

  const photoItems = items.filter((i) => i.mediaType === 'photo');

  return (
    <div className="min-h-screen bg-[#F7F0E8] text-[#27151A] pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-b from-[#4A101F] to-[#27151A] text-[#F7F0E8] py-12 px-4 sm:px-6 lg:px-8 border-b border-[#C5A15B]/30">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-xs tracking-[0.28em] uppercase text-[#C5A15B]">Cherished Moments</p>
          <h1 className="font-serif-royal text-3xl sm:text-5xl font-bold text-[#F7F0E8] mt-2">
            Wedding Photo & Video Gallery
          </h1>
          <GoldDivider />
          <p className="text-sm sm:text-base text-[#F7F0E8]/80 max-w-2xl mx-auto">
            Explore every ceremony, like your favorite moments, leave comments, and save photos to
            your personal collection.
          </p>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white/85 backdrop-blur border border-[#C5A15B]/40 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition cursor-pointer ${
                  category === cat
                    ? 'bg-[#4A101F] text-[#E7CF94] shadow'
                    : 'bg-[#F7F0E8] text-[#4A101F] hover:bg-[#C5A15B]/20'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
            <div className="inline-flex rounded-lg border border-[#C5A15B]/40 overflow-hidden bg-[#F7F0E8]">
              {[
                { key: 'all', label: 'All Media' },
                { key: 'photo', label: 'Photos' },
                { key: 'video', label: 'Videos' }
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setMediaType(t.key)}
                  className={`px-3 py-2 text-xs font-semibold cursor-pointer ${
                    mediaType === t.key ? 'bg-[#701C32] text-[#F7F0E8]' : 'text-[#4A101F]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {(category === 'Wedding' || category === 'Reception' || category === 'All') && (
              <div className="relative inline-flex items-center">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#701C32] absolute left-3 pointer-events-none" />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  aria-label="Sort memories"
                  className="pl-8 pr-3 py-2 rounded-lg border border-[#C5A15B]/50 bg-white text-xs font-semibold text-[#4A101F] focus:outline-none focus:border-[#4A101F] cursor-pointer"
                >
                  <option value="sequence-asc">Sort: Sequence (1 → End)</option>
                  <option value="sequence-desc">Sort: Sequence (End → 1)</option>
                  <option value="newest">Sort: Newest Added</option>
                  <option value="oldest">Sort: Oldest Added</option>
                </select>
              </div>
            )}

            <div className="relative min-w-[210px]">
              <Search className="w-4 h-4 text-[#701C32] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search captions, guests, tags..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#C5A15B]/50 bg-white text-sm text-[#27151A] focus:outline-none focus:border-[#4A101F]"
              />
            </div>
          </div>
        </div>

        {!loading && total > 0 && (
          <p className="text-xs text-[#701C32] font-medium mt-4">
            Showing {items.length} of {total.toLocaleString()} {category === 'All' ? '' : `${category} `}memories
          </p>
        )}

        {/* Grid Gallery */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
            {[...Array(6)].map((_, idx) => (
              <div key={idx} className="h-64 rounded-2xl bg-[#4A101F]/10 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 bg-white/60 rounded-2xl border border-[#C5A15B]/30 mt-6">
            <ImageIcon className="w-10 h-10 text-[#C5A15B] mx-auto mb-3" />
            <p className="font-serif-royal text-2xl text-[#4A101F]">No matching memories found</p>
            <p className="text-sm text-[#27151A]/70 mt-1">
              Try clearing your filter or upload your own photos from the celebration.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-5">
              {items.map((item) => {
                const photoIdx = photoItems.findIndex((p) => p.id === item.id);
                const latestComment = item.latestComments?.[item.latestComments.length - 1];

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl overflow-hidden bg-white border border-[#C5A15B]/35 shadow-md hover:shadow-xl transition group flex flex-col"
                  >
                    {item.mediaType === 'video' ? (
                      item.embedUrl ? (
                        <div className="bg-[#27151A] aspect-video">
                          <iframe
                            src={item.embedUrl}
                            title={item.title || 'Wedding Video'}
                            allow="autoplay; encrypted-media"
                            allowFullScreen
                            loading="lazy"
                            className="w-full h-full border-0"
                          />
                        </div>
                      ) : (
                        <div className="bg-[#27151A] aspect-video">
                          <video
                            src={resolveMediaUrl(item.url)}
                            controls
                            preload="metadata"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(photoIdx)}
                        className="block w-full aspect-[4/3] text-left overflow-hidden cursor-zoom-in bg-[#27151A]/10"
                      >
                        <img
                          src={resolveMediaUrl(item.thumbnailUrl || item.url)}
                          alt={item.caption || item.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                        />
                      </button>
                    )}

                    {/* Instagram-style Interaction Bar */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleLike(item)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A101F] hover:scale-105 transition cursor-pointer"
                            title="Like"
                          >
                            <Heart
                              className={`w-5 h-5 transition ${
                                item.isLiked
                                  ? 'fill-rose-600 text-rose-600'
                                  : 'text-[#4A101F] hover:text-rose-600'
                              }`}
                            />
                            <span>{item.likesCount || 0}</span>
                          </button>

                          {item.mediaType === 'photo' && (
                            <button
                              type="button"
                              onClick={() => setLightboxIndex(photoIdx)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A101F] hover:text-[#701C32] cursor-pointer"
                              title="View & Add Comments"
                            >
                              <MessageCircle className="w-5 h-5 text-[#701C32]" />
                              <span>{item.commentsCount || 0}</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleSave(item)}
                            className={`p-1.5 rounded-lg border transition cursor-pointer ${
                              item.isSaved
                                ? 'bg-[#4A101F] border-[#4A101F] text-[#E7CF94]'
                                : 'border-[#C5A15B]/45 text-[#4A101F] hover:bg-[#F7F0E8]'
                            }`}
                            title={item.isSaved ? 'Saved' : 'Save Photo'}
                          >
                            <Bookmark
                              className={`w-4 h-4 ${item.isSaved ? 'fill-[#E7CF94]' : ''}`}
                            />
                          </button>

                          <a
                            href={resolveMediaUrl(item.downloadUrl || item.url)}
                            target={item.downloadUrl ? '_blank' : undefined}
                            rel={item.downloadUrl ? 'noopener noreferrer' : undefined}
                            download={!item.downloadUrl}
                            className="p-1.5 rounded-lg border border-[#C5A15B]/45 text-[#4A101F] hover:bg-[#4A101F] hover:text-[#E7CF94] transition shrink-0"
                            title="Download"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#4A101F] text-[#E7CF94]">
                            {item.mediaType === 'video' && <Film className="w-3 h-3" />}
                            {item.category}
                          </span>
                          <span className="text-xs text-[#27151A]/55 truncate">
                            by {item.uploadedBy}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[#27151A] mt-1.5 line-clamp-1">
                          {item.caption || item.title}
                        </p>
                        {latestComment && (
                          <button
                            type="button"
                            onClick={() => photoIdx >= 0 && setLightboxIndex(photoIdx)}
                            className="mt-1.5 text-left text-xs text-[#27151A]/75 line-clamp-1 hover:underline cursor-pointer"
                          >
                            <strong className="text-[#4A101F] mr-1">
                              {latestComment.guestName}
                            </strong>
                            {latestComment.text}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {hasMore && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => loadGallery(page + 1, true)}
                  className="px-8 py-3 rounded-full bg-[#4A101F] text-[#E7CF94] font-semibold text-sm hover:bg-[#701C32] transition shadow-lg cursor-pointer disabled:opacity-60"
                >
                  {loadingMore
                    ? 'Loading More Memories...'
                    : `Load More Memories (${items.length} of ${total.toLocaleString()})`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <LightboxModal
        items={photoItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        onInteractionChange={handleInteractionChange}
      />
    </div>
  );
}
