import { Bookmark, Download, Heart, MessageCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LightboxModal } from '../components/LightboxModal';
import { GoldDivider } from '../components/Ornament';
import { apiRequest, resolveMediaUrl } from '../lib/api';

export function SavedPhotosPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const loadSaved = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/wedding/saved');
      setItems(res.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const handleToggleLike = async (item) => {
    try {
      const res = await apiRequest(`/api/wedding/media/${item.id}/like`, { method: 'POST' });
      setItems((prev) =>
        prev.map((p) =>
          p.id === item.id ? { ...p, isLiked: res.liked, likesCount: res.likesCount } : p
        )
      );
    } catch {
      // ignore
    }
  };

  const handleToggleSave = async (item) => {
    try {
      const res = await apiRequest(`/api/wedding/media/${item.id}/save`, { method: 'POST' });
      if (!res.saved) {
        setItems((prev) => prev.filter((p) => p.id !== item.id));
        setLightboxIndex(null);
      }
    } catch {
      // ignore
    }
  };

  const handleInteractionChange = (mediaId, patch) => {
    if (patch.isSaved === false) {
      setItems((prev) => prev.filter((p) => p.id !== mediaId));
      setLightboxIndex(null);
      return;
    }
    setItems((prev) => prev.map((p) => (p.id === mediaId ? { ...p, ...patch } : p)));
  };

  const photoItems = items.filter((i) => i.mediaType === 'photo');

  return (
    <div className="min-h-screen bg-[#F7F0E8] text-[#27151A] pb-16">
      <div className="bg-gradient-to-b from-[#4A101F] to-[#27151A] text-[#F7F0E8] py-12 px-4 sm:px-6 lg:px-8 border-b border-[#C5A15B]/30">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs tracking-[0.28em] uppercase text-[#C5A15B]">Your Collection</p>
          <h1 className="font-serif-royal text-3xl sm:text-5xl font-bold mt-2">
            Saved Wedding Photos
          </h1>
          <GoldDivider />
          <p className="text-sm sm:text-base text-[#F7F0E8]/80">
            All the cherished photographs you bookmarked while exploring the celebration.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, idx) => (
              <div key={idx} className="h-64 rounded-2xl bg-[#4A101F]/10 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-[#C5A15B]/40 shadow-sm max-w-xl mx-auto px-6">
            <Bookmark className="w-10 h-10 text-[#C5A15B] mx-auto mb-3" />
            <h2 className="font-serif-royal text-2xl font-bold text-[#4A101F]">
              No Saved Photos Yet
            </h2>
            <p className="text-sm text-[#27151A]/75 mt-1.5">
              Tap the bookmark icon on any photo in the Gallery to save your favorite wedding
              moments here!
            </p>
            <Link
              to="/gallery"
              className="inline-block mt-5 px-6 py-2.5 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold hover:bg-[#701C32] transition"
            >
              Browse Wedding Gallery
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const photoIdx = photoItems.findIndex((p) => p.id === item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl overflow-hidden bg-white border border-[#C5A15B]/40 shadow-md flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(photoIdx)}
                    className="block w-full aspect-[4/3] overflow-hidden cursor-zoom-in bg-[#27151A]"
                  >
                    <img
                      src={resolveMediaUrl(item.thumbnailUrl || item.url)}
                      alt={item.caption || item.title}
                      loading="lazy"
                      className="w-full h-full object-cover hover:scale-105 transition duration-500"
                    />
                  </button>

                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3.5">
                        <button
                          type="button"
                          onClick={() => handleToggleLike(item)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A101F] cursor-pointer"
                        >
                          <Heart
                            className={`w-5 h-5 ${
                              item.isLiked ? 'fill-rose-600 text-rose-600' : 'text-[#4A101F]'
                            }`}
                          />
                          <span>{item.likesCount || 0}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(photoIdx)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A101F] cursor-pointer"
                        >
                          <MessageCircle className="w-5 h-5 text-[#701C32]" />
                          <span>{item.commentsCount || 0}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSave(item)}
                          className="p-1.5 rounded-lg border border-[#C5A15B]/50 text-[#4A101F] hover:bg-[#F7F0E8] cursor-pointer"
                          title="Remove from Saved"
                        >
                          <Bookmark className="w-4 h-4 fill-[#4A101F]" />
                        </button>
                        <a
                          href={resolveMediaUrl(item.downloadUrl || item.url)}
                          target={item.downloadUrl ? '_blank' : undefined}
                          rel={item.downloadUrl ? 'noopener noreferrer' : undefined}
                          download={!item.downloadUrl}
                          className="p-1.5 rounded-lg border border-[#C5A15B]/50 text-[#4A101F] hover:bg-[#4A101F] hover:text-[#E7CF94] transition"
                          title="Download"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      </div>
                    </div>

                    <div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#4A101F] text-[#E7CF94]">
                        {item.category}
                      </span>
                      <p className="text-sm font-medium text-[#27151A] mt-1.5 line-clamp-1">
                        {item.caption || item.title}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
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
