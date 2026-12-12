import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FloralCorner, GoldDivider } from './Ornament';

export function GuestGate() {
  const { bootstrap, unlockGuest } = useAuth();
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isLinkOnly = bootstrap?.guestAccessMode === 'link';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await unlockGuest(isLinkOnly ? { inviteToken: inviteCode } : { password });
    } catch (err) {
      setError(err.message || 'Unable to unlock album.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#27151A] alpana-bg flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="max-w-lg w-full relative bg-gradient-to-b from-[#4A101F] to-[#27151A] border border-[#C5A15B]/45 rounded-2xl p-8 sm:p-10 shadow-2xl text-center">
        <FloralCorner className="w-20 h-20 absolute top-2 left-2" />
        <FloralCorner className="w-20 h-20 absolute bottom-2 right-2 rotate-180" />

        <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-[#C5A15B]/15 border border-[#C5A15B]/50 flex items-center justify-center text-[#E7CF94]">
          <Lock className="w-6 h-6" />
        </div>

        <p className="text-xs tracking-[0.28em] uppercase text-[#C5A15B] mb-2">
          Private Family Wedding Album
        </p>
        <h1 className="font-serif-royal text-3xl sm:text-4xl font-semibold text-[#F7F0E8]">
          {bootstrap?.coupleNames || 'Wedding Memories'}
        </h1>
        <p className="text-sm text-[#E7CF94]/85 mt-1">{bootstrap?.weddingDate}</p>

        <GoldDivider />

        <p className="text-sm text-[#F7F0E8]/85 leading-relaxed mb-6">
          {isLinkOnly
            ? 'This celebration album is reserved for invited family & friends. Please enter your invitation code or open your private invitation link.'
            : 'To protect our family photographs and guest memories, please enter the wedding passcode shared with your invitation.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#E7CF94] mb-1.5">
              {isLinkOnly ? 'Invitation Token' : 'Family Wedding Passcode'}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#C5A15B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={isLinkOnly ? 'text' : 'password'}
                value={isLinkOnly ? inviteCode : password}
                onChange={(e) =>
                  isLinkOnly ? setInviteCode(e.target.value) : setPassword(e.target.value)
                }
                placeholder={isLinkOnly ? 'Paste invitation token' : 'Enter wedding passcode'}
                required
                className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#27151A]/90 border border-[#C5A15B]/40 text-[#F7F0E8] placeholder-[#F7F0E8]/40 focus:outline-none focus:border-[#E7CF94]"
              />
            </div>
            {bootstrap?.guestPasswordHint && !isLinkOnly && (
              <p className="text-xs text-[#E7CF94]/70 mt-2">{bootstrap.guestPasswordHint}</p>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-950/70 border border-red-400/40 text-red-200 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg royal-gold-gradient text-[#27151A] font-semibold tracking-wide hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Verifying...' : 'Enter Wedding Celebration'}
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-[#C5A15B]/20 flex items-center justify-between text-xs text-[#F7F0E8]/65">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#C5A15B]" />
            Protected Family Space
          </span>
          <Link to="/admin/login" className="text-[#E7CF94] hover:underline">
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
