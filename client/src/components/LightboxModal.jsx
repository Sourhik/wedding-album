import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  MessageCircle,
  RotateCcw,
  Send,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, resolveMediaUrl } from '../lib/api';

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
  onInteractionChange
}) {
  const [zoom, setZoom] = useState(1);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const [guestName, setGuestName] = useState(
    () => localStorage.getItem('wedding_comment_name') || ''
  );
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState('');

  const item = activeIndex !== null ? items[activeIndex] : null;

  useEffect(() => {
    setZoom(1);
    setCommentError('');
    if (!item) return;

    setLikesCount(item.likesCount || 0);
    setIsLiked(Boolean(item.isLiked));
    setIsSaved(Boolean(item.isSaved));
    setLoadingComments(true);

    apiRequest(`/api/wedding/media/${item.id}/comments`)
      .then((res) => {
        setComments(res.comments || []);
        setLikesCount(res.likesCount ?? 0);
        setIsLiked(Boolean(res.isLiked));
        setIsSaved(Boolean(res.isSaved));
      })
      .catch(() => setComments(item.latestComments || []))
      .finally(() => setLoadingComments(false));
  }, [activeIndex, item?.id]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') onClose();
        return;
      }
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % items.length);
      if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + items.length) % items.length);
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
      if (e.key === '-') setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onClose, onChangeIndex]);

  if (!item) return null;

  const handleDownload = async () => {
    const targetUrl = resolveMediaUrl(item.downloadUrl || item.url);
    if (item.downloadUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const res = await fetch(targetUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      const ext = item.url.split('.').pop()?.split('?')[0] || 'jpg';
      a.download = `${(item.title || item.category || 'wedding-memory').replace(/\s+/g, '-')}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleToggleLike = async () => {
    try {
      const res = await apiRequest(`/api/wedding/media/${item.id}/like`, { method: 'POST' });
      setIsLiked(res.liked);
      setLikesCount(res.likesCount);
      onInteractionChange?.(item.id, { isLiked: res.liked, likesCount: res.likesCount });
    } catch {
      // ignore transient error
    }
  };

  const handleToggleSave = async () => {
    try {
      const res = await apiRequest(`/api/wedding/media/${item.id}/save`, { method: 'POST' });
      setIsSaved(res.saved);
      onInteractionChange?.(item.id, { isSaved: res.saved });
    } catch {
      // ignore transient error
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    setCommentError('');
    if (guestName.trim().length < 2) {
      setCommentError('Please enter your name.');
      return;
    }
    if (!commentText.trim()) {
      setCommentError('Please write a comment.');
      return;
    }

    localStorage.setItem('wedding_comment_name', guestName.trim());
    setPostingComment(true);
    try {
      const res = await apiRequest(`/api/wedding/media/${item.id}/comments`, {
        method: 'POST',
        body: { guestName: guestName.trim(), text: commentText.trim() }
      });
      setComments(res.comments || []);
      setCommentText('');
      onInteractionChange?.(item.id, {
        commentsCount: res.commentsCount,
        latestComments: (res.comments || []).slice(-2)
      });
    } catch (err) {
      setCommentError(err.message || 'Could not post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#14090C]/95 backdrop-blur-md flex flex-col">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-[#C5A15B]/25">
        <div className="min-w-0">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#4A101F] text-[#E7CF94] border border-[#C5A15B]/40">
            {item.category}
          </span>
          <p className="text-sm text-[#F7F0E8] truncate mt-1">
            {item.caption || item.title || 'Wedding Memory'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            className="p-2 rounded-lg bg-[#27151A] border border-[#C5A15B]/35 text-[#E7CF94] hover:bg-[#4A101F] cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs text-[#E7CF94] w-11 text-center hidden sm:inline">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
            className="p-2 rounded-lg bg-[#27151A] border border-[#C5A15B]/35 text-[#E7CF94] hover:bg-[#4A101F] cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-2 rounded-lg bg-[#27151A] border border-[#C5A15B]/35 text-[#E7CF94] hover:bg-[#4A101F] cursor-pointer hidden sm:inline-flex"
            title="Reset zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-3 py-2 rounded-lg royal-gold-gradient text-[#27151A] text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Download</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#27151A] border border-[#C5A15B]/35 text-[#F7F0E8] hover:bg-[#701C32] cursor-pointer"
            aria-label="Close viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Split Body: Photo on Left, Instagram-style Likes/Save/Comments on Right */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Image Canvas */}
        <div className="flex-1 relative flex items-center justify-center overflow-auto p-4 sm:p-6 bg-[#14090C]">
          {items.length > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
              className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-[#27151A]/85 border border-[#C5A15B]/50 text-[#E7CF94] hover:bg-[#4A101F] transition cursor-pointer"
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <img
            src={resolveMediaUrl(item.url)}
            alt={item.caption || item.title || 'Wedding photograph'}
            onDoubleClick={handleToggleLike}
            style={{ transform: `scale(${zoom})` }}
            className="max-h-[54vh] lg:max-h-[82vh] max-w-full object-contain rounded-lg shadow-2xl transition-transform duration-200 select-none"
          />

          {items.length > 1 && (
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
              className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-[#27151A]/85 border border-[#C5A15B]/50 text-[#E7CF94] hover:bg-[#4A101F] transition cursor-pointer"
              aria-label="Next photo"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Instagram-style Interaction Sidebar */}
        <aside className="w-full lg:w-96 bg-[#27151A] border-t lg:border-t-0 lg:border-l border-[#C5A15B]/25 flex flex-col max-h-[42vh] lg:max-h-none">
          {/* Likes, Comments Count & Save */}
          <div className="p-4 border-b border-[#C5A15B]/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleToggleLike}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold hover:scale-105 transition cursor-pointer"
                >
                  <Heart
                    className={`w-6 h-6 transition ${
                      isLiked ? 'fill-rose-500 text-rose-500' : 'text-[#F7F0E8] hover:text-rose-400'
                    }`}
                  />
                  <span className="text-[#F7F0E8]">{likesCount}</span>
                </button>

                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F7F0E8]">
                  <MessageCircle className="w-6 h-6 text-[#E7CF94]" />
                  <span>{comments.length}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleSave}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C5A15B]/40 text-xs font-semibold text-[#E7CF94] hover:bg-[#4A101F] transition cursor-pointer"
                title={isSaved ? 'Remove from Saved Photos' : 'Save Photo'}
              >
                <Bookmark
                  className={`w-4 h-4 ${isSaved ? 'fill-[#E7CF94] text-[#E7CF94]' : 'text-[#E7CF94]'}`}
                />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            <div className="text-xs text-[#F7F0E8]/75">
              <span className="font-semibold text-[#E7CF94]">
                {likesCount} {likesCount === 1 ? 'like' : 'likes'}
              </span>{' '}
              • Shared by {item.uploadedBy || 'Family Album'} ({activeIndex + 1}/{items.length})
            </div>
          </div>

          {/* Comments List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {loadingComments ? (
              <p className="text-xs text-[#F7F0E8]/60">Loading comments...</p>
            ) : comments.length === 0 ? (
              <p className="text-xs text-[#F7F0E8]/60">
                No comments yet. Be the first to leave a sweet note on this memory!
              </p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="text-sm leading-snug">
                  <span className="font-semibold text-[#E7CF94] mr-2">{c.guestName}</span>
                  <span className="text-[#F7F0E8]/90">{c.text}</span>
                  <p className="text-[10px] text-[#F7F0E8]/45 mt-0.5">
                    {new Date(c.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Add Comment Form */}
          <form
            onSubmit={handlePostComment}
            className="p-3 border-t border-[#C5A15B]/25 bg-[#1E0F13] space-y-2"
          >
            {commentError && <p className="text-xs text-rose-300">{commentError}</p>}
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your name *"
              maxLength={50}
              className="w-full px-3 py-1.5 rounded-lg bg-[#27151A] border border-[#C5A15B]/35 text-xs text-[#F7F0E8] placeholder-[#F7F0E8]/45 focus:outline-none focus:border-[#E7CF94]"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                maxLength={500}
                className="flex-1 px-3 py-2 rounded-lg bg-[#27151A] border border-[#C5A15B]/35 text-xs text-[#F7F0E8] placeholder-[#F7F0E8]/45 focus:outline-none focus:border-[#E7CF94]"
              />
              <button
                type="submit"
                disabled={postingComment}
                className="px-3.5 py-2 rounded-lg royal-gold-gradient text-[#27151A] text-xs font-bold inline-flex items-center gap-1 hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Post
              </button>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}
