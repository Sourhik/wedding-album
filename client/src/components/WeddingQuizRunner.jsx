import { Award, ChevronLeft, ChevronRight, RotateCcw, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';

function getSessionFingerprint() {
  let id = localStorage.getItem('wedding_quiz_session');
  if (!id) {
    id = `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('wedding_quiz_session', id);
  }
  return id;
}

export function WeddingQuizRunner({ autoStart = false, onResetFlow }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [guestName, setGuestName] = useState('');
  const [started, setStarted] = useState(autoStart);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    apiRequest('/api/quiz/questions')
      .then((res) => setQuestions(res.questions || []))
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;

  const handleSelectOption = (questionId, optionIdx) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitQuiz = async () => {
    setSubmitError('');
    if (guestName.trim().length < 2) {
      setSubmitError('Please enter your name (at least 2 characters) to submit your score.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/quiz/submit', {
        method: 'POST',
        body: {
          guestName: guestName.trim(),
          answers,
          sessionId: getSessionFingerprint()
        }
      });
      setResult(res);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlayAgain = () => {
    setResult(null);
    setAnswers({});
    setCurrentIdx(0);
    setSubmitError('');
    setStarted(autoStart);
  };

  const getResultMessage = (pct) => {
    if (pct >= 85) return 'Royal Inner Circle! You know the couple inside and out!';
    if (pct >= 60) return 'Wonderful! You share many cherished memories with the couple!';
    return 'A lovely effort! Time to celebrate and learn even more tonight!';
  };

  if (loading) {
    return <p className="text-center py-10 text-[#4A101F]">Loading couple quiz...</p>;
  }

  if (loadError) {
    return (
      <div className="text-center py-10 space-y-3">
        <p className="text-red-800 font-medium">{loadError}</p>
        <Link to="/leaderboard" className="text-sm text-[#4A101F] underline">
          View Leaderboard
        </Link>
      </div>
    );
  }

  if (result) {
    return (
      <div className="text-center space-y-6 animate-fade-up">
        <div className="w-16 h-16 mx-auto rounded-full royal-gold-gradient text-[#27151A] flex items-center justify-center shadow-lg">
          <Award className="w-8 h-8" />
        </div>

        <div>
          <p className="text-xs uppercase tracking-widest text-[#701C32] font-semibold">
            Quiz Complete • Rank #{result.rank}
          </p>
          <h2 className="font-serif-royal text-4xl font-bold text-[#4A101F] mt-1">
            {result.score} / {result.totalQuestions} ({result.percentage}%)
          </h2>
          <p className="text-base text-[#27151A]/85 mt-2">{getResultMessage(result.percentage)}</p>
        </div>

        <div className="text-left space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {result.breakdown?.map((item, i) => (
            <div
              key={item.questionId}
              className={`p-3 rounded-xl border text-sm ${
                item.isCorrect
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              <p className="font-semibold">
                {i + 1}. {item.question}
              </p>
              <p className="text-xs mt-1">
                {item.isCorrect ? 'Correct answer!' : 'Missed this one'}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/leaderboard"
            className="px-6 py-3 rounded-xl bg-[#4A101F] text-[#E7CF94] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#701C32] transition"
          >
            <Trophy className="w-4 h-4" />
            View Leaderboard
          </Link>
          <button
            type="button"
            onClick={handlePlayAgain}
            className="px-6 py-3 rounded-xl border border-[#C5A15B]/70 text-[#4A101F] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#F7F0E8] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
          {onResetFlow && (
            <button
              type="button"
              onClick={onResetFlow}
              className="px-4 py-3 rounded-xl text-xs font-semibold text-[#701C32] hover:underline cursor-pointer"
            >
              Back
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!started) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (guestName.trim().length >= 2) setStarted(true);
        }}
        className="space-y-5 text-center animate-fade-up"
      >
        <Trophy className="w-12 h-12 text-[#C5A15B] mx-auto" />
        <div>
          <h2 className="font-serif-royal text-2xl font-bold text-[#4A101F]">
            Ready to Test Your Knowledge?
          </h2>
          <p className="text-sm text-[#27151A]/75 mt-1">
            {questions.length} fun multiple-choice questions about Saptabarna &amp; Ayan.
          </p>
        </div>

        <div className="text-left max-w-sm mx-auto">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#4A101F] mb-1.5">
            Your Name for the Leaderboard *
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={50}
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Enter your name"
            className="w-full px-4 py-3 rounded-xl border border-[#C5A15B]/60 bg-[#F7F0E8]/40 text-[#27151A] focus:outline-none focus:border-[#4A101F]"
          />
        </div>

        <button
          type="submit"
          disabled={questions.length === 0}
          className="px-8 py-3 rounded-xl bg-[#4A101F] text-[#E7CF94] font-semibold hover:bg-[#701C32] transition cursor-pointer disabled:opacity-50"
        >
          Start Couple Quiz
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Progress Indicator */}
      <div>
        <div className="flex justify-between text-xs font-semibold text-[#701C32] mb-2">
          <span>
            Question {currentIdx + 1} of {questions.length}
          </span>
          <span>{answeredCount} answered</span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#4A101F]/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#701C32] to-[#C5A15B] transition-all duration-300"
            style={{ width: `${questions.length ? ((currentIdx + 1) / questions.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {currentQuestion && (
        <div>
          <h2 className="font-serif-royal text-2xl font-bold text-[#4A101F]">
            {currentQuestion.question}
          </h2>

          <div className="mt-5 space-y-3">
            {currentQuestion.options.map((opt, optIdx) => {
              const selected = answers[currentQuestion.id] === optIdx;
              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectOption(currentQuestion.id, optIdx)}
                  className={`w-full text-left p-4 rounded-xl border transition flex items-center gap-3 cursor-pointer ${
                    selected
                      ? 'bg-[#4A101F] text-[#F7F0E8] border-[#4A101F] shadow'
                      : 'bg-[#F7F0E8]/50 text-[#27151A] border-[#C5A15B]/45 hover:border-[#4A101F]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      selected
                        ? 'royal-gold-gradient text-[#27151A]'
                        : 'bg-white border border-[#C5A15B]/60 text-[#4A101F]'
                    }`}
                  >
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <span className="text-sm sm:text-base font-medium">{opt}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* When autoStart is true (home page YES flow), ask guest name right on the final step */}
      {autoStart && currentIdx === questions.length - 1 && (
        <div className="pt-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#4A101F] mb-1.5">
            Your Name for the Leaderboard *
          </label>
          <input
            type="text"
            minLength={2}
            maxLength={50}
            value={guestName}
            onChange={(e) => {
              setGuestName(e.target.value);
              if (submitError) setSubmitError('');
            }}
            placeholder="Enter your name to record your score"
            className="w-full px-4 py-3 rounded-xl border border-[#C5A15B]/60 bg-[#F7F0E8]/40 text-[#27151A] focus:outline-none focus:border-[#4A101F]"
          />
        </div>
      )}

      {submitError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">
          {submitError}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-[#C5A15B]/25">
        <button
          type="button"
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          disabled={currentIdx === 0}
          className="px-4 py-2.5 rounded-xl border border-[#C5A15B]/55 text-sm font-medium text-[#4A101F] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>

        <div className="flex items-center gap-2">
          {onResetFlow && (
            <button
              type="button"
              onClick={onResetFlow}
              className="px-3 py-2 text-xs font-semibold text-[#701C32] hover:underline cursor-pointer"
            >
              Exit
            </button>
          )}
          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="px-5 py-2.5 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold inline-flex items-center gap-1 hover:bg-[#701C32] cursor-pointer"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmitQuiz}
              disabled={submitting || answeredCount < questions.length}
              className="px-6 py-2.5 rounded-xl royal-gold-gradient text-[#27151A] text-sm font-bold hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
