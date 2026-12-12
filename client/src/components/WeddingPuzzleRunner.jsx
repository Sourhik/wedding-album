import { CheckCircle2, Clock, Eye, Loader2, RefreshCw, Shuffle, Sparkles, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';

function getSessionFingerprint() {
  let id = localStorage.getItem('wedding_puzzle_session');
  if (!id) {
    id = `puzzle-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('wedding_puzzle_session', id);
  }
  return id;
}

export function formatDurationMs(ms) {
  if (typeof ms !== 'number' || Number.isNaN(ms)) return '—';
  const totalSec = ms / 1000;
  if (totalSec < 60) return `${totalSec.toFixed(1)}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = (totalSec % 60).toFixed(1).padStart(4, '0');
  return `${mins}m ${secs}s`;
}

function createShuffledTiles() {
  const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  // Fisher-Yates shuffle, guarantee at least 6 tiles are out of place
  for (let attempt = 0; attempt < 10; attempt++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const correctCount = arr.filter((v, idx) => v === idx).length;
    if (correctCount <= 3) break;
  }
  return arr;
}

export function WeddingPuzzleRunner({ onResetFlow }) {
  const [photo, setPhoto] = useState(null);
  const [puzzleToken, setPuzzleToken] = useState('');
  const [aspectRatio, setAspectRatio] = useState(4 / 3);
  const [loadingPhoto, setLoadingPhoto] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [tiles, setTiles] = useState(() => createShuffledTiles());
  const [selectedTileIdx, setSelectedTileIdx] = useState(null);
  const [moves, setMoves] = useState(0);
  const [showPeek, setShowPeek] = useState(false);

  const [elapsedMs, setElapsedMs] = useState(0);
  const [solved, setSolved] = useState(false);
  const startTimeRef = useRef(null);

  const [guestName, setGuestName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submissionResult, setSubmissionResult] = useState(null);

  const loadNewPuzzle = useCallback(async (excludeId = '') => {
    setLoadingPhoto(true);
    setLoadError('');
    setSolved(false);
    setSubmissionResult(null);
    setSubmitError('');
    setSelectedTileIdx(null);
    setMoves(0);
    setElapsedMs(0);
    setShowPeek(false);
    startTimeRef.current = null;

    try {
      const qs = excludeId ? `?exclude=${encodeURIComponent(excludeId)}` : '';
      const res = await apiRequest(`/api/puzzle/random${qs}`);
      const nextPhoto = res.photo;

      // Preload image cleanly before starting timer
      await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const ratio = img.naturalWidth && img.naturalHeight
            ? Math.min(1.5, Math.max(0.72, img.naturalWidth / img.naturalHeight))
            : 4 / 3;
          setAspectRatio(ratio);
          resolve();
        };
        img.onerror = () => reject(new Error('Could not load puzzle photo.'));
        img.src = nextPhoto.url;
      });

      setPhoto(nextPhoto);
      setPuzzleToken(res.puzzleToken);
      setTiles(createShuffledTiles());
      startTimeRef.current = Date.now();
    } catch (err) {
      setLoadError(err.message || 'Unable to load wedding puzzle photo.');
    } finally {
      setLoadingPhoto(false);
    }
  }, []);

  useEffect(() => {
    loadNewPuzzle();
  }, [loadNewPuzzle]);

  // Live timer ticker while puzzle is active
  useEffect(() => {
    if (loadingPhoto || solved || !startTimeRef.current) return;
    const interval = setInterval(() => {
      if (startTimeRef.current) {
        setElapsedMs(Date.now() - startTimeRef.current);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [loadingPhoto, solved]);

  const handleTileClick = (idx) => {
    if (solved || loadingPhoto || showPeek) return;

    if (selectedTileIdx === null) {
      setSelectedTileIdx(idx);
      return;
    }

    if (selectedTileIdx === idx) {
      setSelectedTileIdx(null);
      return;
    }

    const nextTiles = [...tiles];
    [nextTiles[selectedTileIdx], nextTiles[idx]] = [nextTiles[idx], nextTiles[selectedTileIdx]];
    const nextMoves = moves + 1;

    setTiles(nextTiles);
    setSelectedTileIdx(null);
    setMoves(nextMoves);

    const isNowSolved = nextTiles.every((val, i) => val === i);
    if (isNowSolved) {
      const finalMs = startTimeRef.current ? Date.now() - startTimeRef.current : elapsedMs;
      setElapsedMs(finalMs);
      setSolved(true);
    }
  };

  const handleScoreSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (guestName.trim().length < 2) {
      setSubmitError('Please enter your name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/puzzle/submit', {
        method: 'POST',
        body: {
          guestName: guestName.trim(),
          solveTimeMs: Math.max(1000, elapsedMs),
          moves: Math.max(1, moves),
          puzzleToken,
          sessionId: getSessionFingerprint()
        }
      });
      setSubmissionResult(res);
    } catch (err) {
      setSubmitError(err.message || 'Could not save puzzle time.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="text-center py-10 space-y-4">
        <p className="text-red-800 font-medium">{loadError}</p>
        <button
          type="button"
          onClick={() => loadNewPuzzle(photo?.id || '')}
          className="px-5 py-2.5 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold cursor-pointer"
        >
          Try Another Photo
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Status Bar: Category, Timer, Moves, Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C5A15B]/30">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#4A101F] text-[#E7CF94]">
            {photo?.category || 'Wedding'} Puzzle
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F0E8] border border-[#C5A15B]/50 text-xs font-bold text-[#4A101F]">
            <Clock className="w-3.5 h-3.5 text-[#701C32]" />
            {formatDurationMs(elapsedMs)}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#F7F0E8] border border-[#C5A15B]/50 text-xs font-semibold text-[#701C32]">
            {moves} {moves === 1 ? 'Move' : 'Moves'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!solved && !loadingPhoto && (
            <button
              type="button"
              onClick={() => setShowPeek((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-[#C5A15B]/60 text-xs font-semibold text-[#4A101F] hover:bg-[#F7F0E8] inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              {showPeek ? 'Back to Puzzle' : 'Peek Photo'}
            </button>
          )}
          <button
            type="button"
            disabled={loadingPhoto}
            onClick={() => loadNewPuzzle(photo?.id || '')}
            className="px-3 py-1.5 rounded-lg bg-[#4A101F] text-[#E7CF94] text-xs font-semibold hover:bg-[#701C32] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <Shuffle className="w-3.5 h-3.5" />
            New Photo
          </button>
        </div>
      </div>

      {/* Puzzle Grid */}
      {loadingPhoto ? (
        <div className="py-20 flex flex-col items-center justify-center text-[#4A101F] space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#701C32]" />
          <p className="text-sm font-medium">Picking a random Wedding / Reception memory...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {!solved && (
            <p className="text-xs sm:text-sm text-center text-[#27151A]/75">
              Tap any two tiles to swap them and restore the wedding photograph!
            </p>
          )}

          <div
            className="w-full max-w-md mx-auto rounded-2xl overflow-hidden border-2 border-[#C5A15B] shadow-xl bg-[#27151A]"
            style={{ aspectRatio: String(aspectRatio) }}
          >
            {solved || showPeek ? (
              <img
                src={photo.url}
                alt={photo.caption || 'Wedding Puzzle Photo'}
                className="w-full h-full object-cover animate-fade-up"
              />
            ) : (
              <div className="w-full h-full grid grid-cols-3 grid-rows-3 gap-0.5 bg-[#27151A] p-0.5">
                {tiles.map((tileValue, idx) => {
                  const targetRow = Math.floor(tileValue / 3);
                  const targetCol = tileValue % 3;
                  const isSelected = selectedTileIdx === idx;
                  const isCorrectSpot = tileValue === idx;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleTileClick(idx)}
                      aria-label={`Puzzle tile ${idx + 1}`}
                      style={{
                        backgroundImage: `url("${photo.url}")`,
                        backgroundSize: '300% 300%',
                        backgroundPosition: `${targetCol * 50}% ${targetRow * 50}%`
                      }}
                      className={`relative w-full h-full transition-transform duration-150 cursor-pointer focus:outline-none ${
                        isSelected
                          ? 'ring-3 ring-[#E7CF94] scale-[0.95] z-10 brightness-110'
                          : 'hover:brightness-105'
                      }`}
                    >
                      {isCorrectSpot && (
                        <span
                          className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E7CF94]/80 shadow"
                          title="In correct spot"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Solved Banner & Leaderboard Submission */}
      {solved && (
        <div className="rounded-2xl bg-[#F7F0E8] border border-[#C5A15B] p-5 space-y-4 animate-fade-up text-center">
          <div className="inline-flex items-center gap-2 text-emerald-800 font-bold text-base">
            <CheckCircle2 className="w-5 h-5" />
            <span>
              Puzzle Solved in {formatDurationMs(elapsedMs)} ({moves} moves)!
            </span>
          </div>

          {submissionResult ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-[#C5A15B]/50">
                <p className="text-xs uppercase tracking-widest text-[#701C32] font-semibold">
                  Leaderboard Rank #{submissionResult.rank} of {submissionResult.totalParticipants}
                </p>
                <p className="font-serif-royal text-2xl font-bold text-[#4A101F] mt-1">
                  Best Time: {formatDurationMs(submissionResult.entry.solveTimeMs)}
                </p>
                <p className="text-xs text-[#27151A]/75 mt-1">
                  {submissionResult.isNewBest
                    ? 'New personal best recorded!'
                    : 'Your faster previous best time remains on the leaderboard.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => loadNewPuzzle(photo?.id || '')}
                  className="px-6 py-2.5 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#701C32] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  Play Next Photo
                </button>
                <Link
                  to="/leaderboard"
                  className="px-6 py-2.5 rounded-xl royal-gold-gradient text-[#27151A] text-sm font-bold inline-flex items-center gap-2 hover:brightness-110"
                >
                  <Trophy className="w-4 h-4" />
                  View Leaderboard
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleScoreSubmit} className="max-w-sm mx-auto space-y-3">
              <p className="text-xs text-[#4A101F] font-semibold">
                Save your solve time ({formatDurationMs(elapsedMs)}) to the Royal Leaderboard:
              </p>
              <input
                type="text"
                required
                minLength={2}
                maxLength={50}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-4 py-2.5 rounded-xl border border-[#C5A15B]/65 bg-white text-sm text-[#27151A] focus:outline-none focus:border-[#4A101F]"
              />
              {submitError && <p className="text-xs text-red-700 font-medium">{submitError}</p>}
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#701C32] cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {submitting ? 'Saving Time...' : 'Save Time to Leaderboard'}
                </button>
                <button
                  type="button"
                  onClick={() => loadNewPuzzle(photo?.id || '')}
                  className="px-4 py-2.5 rounded-xl border border-[#C5A15B]/60 text-xs font-semibold text-[#4A101F] hover:bg-white cursor-pointer"
                >
                  Next Photo
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {onResetFlow && (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={onResetFlow}
            className="text-xs font-semibold text-[#701C32] hover:underline cursor-pointer"
          >
            Back to Guest Moment
          </button>
        </div>
      )}
    </div>
  );
}
