import { Clock, Crown, Medal, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GoldDivider } from '../components/Ornament';
import { formatDurationMs } from '../components/WeddingPuzzleRunner';
import { apiRequest } from '../lib/api';

export function LeaderboardPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/leaderboard')
      .then((res) => setEntries(res.entries || []))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F0E8] text-[#27151A] pb-16">
      <div className="bg-gradient-to-b from-[#4A101F] to-[#27151A] text-[#F7F0E8] py-12 px-4 sm:px-6 lg:px-8 border-b border-[#C5A15B]/30">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs tracking-[0.28em] uppercase text-[#C5A15B]">Fastest Puzzle Solvers</p>
          <h1 className="font-serif-royal text-3xl sm:text-5xl font-bold mt-2">
            Puzzle Moment Leaderboard
          </h1>
          <GoldDivider />
          <p className="text-sm sm:text-base text-[#F7F0E8]/80">
            Top 10 fastest family &amp; friends who solved our Wedding &amp; Reception photo puzzles!
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="bg-white rounded-2xl border border-[#C5A15B]/45 shadow-xl overflow-hidden">
          {loading ? (
            <p className="text-center py-12 text-[#4A101F]">Loading leaderboard...</p>
          ) : entries.length === 0 ? (
            <div className="text-center py-14 px-6 space-y-3">
              <Trophy className="w-12 h-12 text-[#C5A15B] mx-auto" />
              <p className="font-serif-royal text-2xl text-[#4A101F]">No puzzle times recorded yet</p>
              <p className="text-sm text-[#27151A]/75">
                Be the first guest to solve a Wedding or Reception photo puzzle and claim Rank #1!
              </p>
              <Link
                to="/quiz"
                className="inline-block mt-2 px-6 py-2.5 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold"
              >
                Play Puzzle Moment
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#C5A15B]/20">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const isTop3 = rank <= 3;
                const hasTime = typeof entry.solveTimeMs === 'number';
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-4 px-5 sm:px-7 py-4 transition ${
                      rank === 1
                        ? 'bg-gradient-to-r from-[#C5A15B]/25 via-[#E7CF94]/15 to-white'
                        : rank === 2
                          ? 'bg-[#C5A15B]/12'
                          : rank === 3
                            ? 'bg-[#C5A15B]/6'
                            : 'hover:bg-[#F7F0E8]/60'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                          rank === 1
                            ? 'royal-gold-gradient text-[#27151A] shadow-md'
                            : rank === 2
                              ? 'bg-[#4A101F] text-[#E7CF94] border border-[#C5A15B]'
                              : rank === 3
                                ? 'bg-[#701C32] text-[#F7F0E8]'
                                : 'bg-[#F7F0E8] text-[#4A101F] border border-[#C5A15B]/40'
                        }`}
                      >
                        {rank === 1 ? (
                          <Crown className="w-5 h-5" />
                        ) : isTop3 ? (
                          <Medal className="w-5 h-5" />
                        ) : (
                          `#${rank}`
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="font-semibold text-[#27151A] truncate">{entry.guestName}</p>
                        <p className="text-xs text-[#27151A]/60">
                          {entry.photoCategory ? `${entry.photoCategory} Photo • ` : ''}
                          {new Date(entry.completedAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {hasTime ? (
                        <>
                          <p className="font-serif-royal text-xl font-bold text-[#4A101F] inline-flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-[#C5A15B]" />
                            {formatDurationMs(entry.solveTimeMs)}
                          </p>
                          <p className="text-xs font-semibold text-[#701C32]">
                            {entry.moves} {entry.moves === 1 ? 'move' : 'moves'}
                            {entry.puzzlesSolved > 1 ? ` • ${entry.puzzlesSolved} solved` : ''}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-serif-royal text-xl font-bold text-[#4A101F]">
                            {entry.score} / {entry.totalQuestions}
                          </p>
                          <p className="text-xs font-semibold text-[#701C32]">{entry.percentage}%</p>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
