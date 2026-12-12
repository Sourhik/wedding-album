import { Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '../lib/api';
import { FloralCorner, GoldDivider } from './Ornament';
import { WeddingPuzzleRunner } from './WeddingPuzzleRunner';

export function GuestExperienceSection() {
  const [step, setStep] = useState('question'); // 'question' | 'yes-intro' | 'yes-quiz' | 'no-feedback' | 'no-thanks'
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!comment.trim()) {
      setError('দয়া করে খালি রাখবেন না — আপনার মতামত এখানে লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/wedding/feedback', {
        method: 'POST',
        body: { comment: comment.trim() }
      });
      setComment('');
      setStep('no-thanks');
    } catch (err) {
      setError(err.message || 'Could not submit your feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="guest-experience"
      className="relative bg-[#4B1026] text-[#F7F0E8] py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF69]/35 overflow-hidden"
    >
      <FloralCorner className="w-24 h-24 absolute top-3 left-3 !text-[#D4AF69]/40" />
      <FloralCorner className="w-24 h-24 absolute bottom-3 right-3 rotate-180 !text-[#D4AF69]/40" />

      <div className="max-w-3xl mx-auto relative z-10">
        <div className="rounded-3xl bg-[#3A0B1D]/85 backdrop-blur-sm border border-[#D4AF69]/55 shadow-2xl p-7 sm:p-12 text-center">
          {/* STEP 1: Initial Guest Question */}
          {step === 'question' && (
            <div className="animate-fade-up space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#D4AF69]/45 bg-[#4B1026] text-[#D4AF69] text-xs tracking-[0.22em] uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Guest Moment</span>
              </div>

              <h2 className="font-bengali text-2xl sm:text-4xl font-bold text-[#D4AF69] leading-snug">
                দাঁড়ান দাঁড়ান! বিয়েবাড়িতে মজা করলেন তো?
              </h2>

              <GoldDivider />

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('yes-intro')}
                  className="font-bengali min-w-[140px] px-8 py-3.5 rounded-full bg-gradient-to-r from-[#E7CF94] via-[#D4AF69] to-[#B89047] text-[#27151A] text-lg font-bold shadow-lg border border-[#F3DFAC]/60 hover:scale-105 hover:brightness-110 transition cursor-pointer"
                >
                  হ্যাঁ 😍
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep('no-feedback');
                  }}
                  className="font-bengali min-w-[140px] px-8 py-3.5 rounded-full bg-[#4B1026] text-[#D4AF69] text-lg font-bold border-2 border-[#D4AF69]/75 hover:bg-[#D4AF69]/15 hover:border-[#D4AF69] hover:scale-105 transition cursor-pointer"
                >
                  না 🙁
                </button>
              </div>
            </div>
          )}

          {/* STEP 2A: YES -> Quiz Invitation */}
          {step === 'yes-intro' && (
            <div className="animate-fade-up space-y-5">
              <h2 className="font-bengali text-2xl sm:text-4xl font-bold text-[#D4AF69] leading-snug">
                বাহ! 😍 তাহলে আসুন একটা মজার ছবির পাজেল খেলা যাক!
              </h2>

              <p className="text-base sm:text-lg text-[#F7F0E8]/90 font-light">
                Solve the random Wedding or Reception photo puzzle as fast as you can!
              </p>

              <GoldDivider />

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('yes-quiz')}
                  className="font-bengali px-8 py-3.5 rounded-full bg-gradient-to-r from-[#E7CF94] via-[#D4AF69] to-[#B89047] text-[#27151A] text-lg font-bold shadow-xl border border-[#F3DFAC]/60 hover:scale-105 hover:brightness-110 transition cursor-pointer"
                >
                  চলুন শুরু করা যাক! ❤️
                </button>
                <button
                  type="button"
                  onClick={() => setStep('question')}
                  className="px-5 py-3 rounded-full border border-[#D4AF69]/40 text-xs text-[#D4AF69]/85 hover:text-[#D4AF69] hover:bg-[#4B1026] transition cursor-pointer"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* STEP 2B: YES -> Random Wedding/Reception Photo Puzzle */}
          {step === 'yes-quiz' && (
            <div className="animate-fade-up text-left">
              <div className="text-center mb-6">
                <p className="font-bengali text-xl sm:text-2xl font-bold text-[#D4AF69]">
                  Puzzle Moment — Saptabarna &amp; Ayan
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#D4AF69]/60 p-5 sm:p-8 text-[#27151A] shadow-xl">
                <WeddingPuzzleRunner onResetFlow={() => setStep('question')} />
              </div>
            </div>
          )}

          {/* STEP 3A: NO -> Feedback Form */}
          {step === 'no-feedback' && (
            <form onSubmit={handleFeedbackSubmit} className="animate-fade-up space-y-5 text-center">
              <h2 className="font-bengali text-2xl sm:text-4xl font-bold text-[#D4AF69] leading-snug">
                কেন, কিছু ভুল হলো আমাদের তরফ থেকে?
              </h2>

              <p className="font-bengali text-base sm:text-lg text-[#F7F0E8]/90">
                আপনার মতামত আমাদের কাছে খুবই গুরুত্বপূর্ণ।
              </p>

              <GoldDivider />

              <div className="text-left">
                <textarea
                  rows={5}
                  value={comment}
                  onChange={(e) => {
                    setComment(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="আপনার মতামত এখানে লিখুন..."
                  className="font-bengali w-full p-4 rounded-2xl bg-[#27151A]/90 border border-[#D4AF69]/55 text-[#F7F0E8] placeholder-[#D4AF69]/55 text-base focus:outline-none focus:border-[#D4AF69] transition resize-y"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-950/75 border border-red-400/45 text-red-200 text-sm font-bengali">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="font-bengali px-9 py-3.5 rounded-full bg-gradient-to-r from-[#E7CF94] via-[#D4AF69] to-[#B89047] text-[#27151A] text-lg font-bold shadow-xl hover:scale-105 hover:brightness-110 transition inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                  <span>{submitting ? 'পাঠানো হচ্ছে...' : 'জমা দিন ❤️'}</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setStep('question')}
                  className="px-5 py-3 rounded-full border border-[#D4AF69]/40 text-xs text-[#D4AF69]/85 hover:text-[#D4AF69] hover:bg-[#4B1026] transition cursor-pointer"
                >
                  Back
                </button>
              </div>
            </form>
          )}

          {/* STEP 4: NO -> Golden Apology & Thank You Panel */}
          {step === 'no-thanks' && (
            <div className="animate-fade-up">
              <div className="rounded-2xl bg-gradient-to-br from-[#F3DFAC] via-[#D4AF69] to-[#B98E43] text-[#27151A] p-7 sm:p-10 shadow-2xl border-2 border-[#FFF1CC]/80 space-y-4">
                <p className="font-bengali text-xl sm:text-3xl font-bold leading-relaxed">
                  আমাদের তরফের কোনো ভুলের জন্য আমরা আন্তরিকভাবে দুঃখিত।
                </p>
                <div className="h-px w-28 mx-auto bg-[#4B1026]/35" />
                <p className="font-bengali text-lg sm:text-2xl font-semibold text-[#4B1026]">
                  আপনার উপস্থিতির জন্য আন্তরিক ধন্যবাদ। ❤️🙏
                </p>
              </div>

              <button
                type="button"
                onClick={() => setStep('question')}
                className="mt-6 px-5 py-2 rounded-full border border-[#D4AF69]/45 text-xs text-[#D4AF69] hover:bg-[#4B1026] transition cursor-pointer"
              >
                Back to Question
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
