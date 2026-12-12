import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FloralCorner, GoldDivider } from '../../components/Ornament';
import { useAuth } from '../../context/AuthContext';

export function AdminLoginPage() {
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginAdmin(username, password);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#27151A] alpana-bg flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full relative bg-gradient-to-b from-[#4A101F] to-[#27151A] border border-[#C5A15B]/50 rounded-2xl p-8 shadow-2xl">
        <FloralCorner className="w-16 h-16 absolute top-2 left-2" />
        <FloralCorner className="w-16 h-16 absolute bottom-2 right-2 rotate-180" />

        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#C5A15B]/20 border border-[#C5A15B]/60 flex items-center justify-center text-[#E7CF94]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <p className="text-xs tracking-[0.26em] uppercase text-[#C5A15B]">Protected Portal</p>
          <h1 className="font-serif-royal text-3xl font-bold text-[#F7F0E8] mt-1">
            Admin Dashboard Login
          </h1>
          <GoldDivider />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#E7CF94] mb-1.5">
              Admin Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-[#27151A]/90 border border-[#C5A15B]/45 text-[#F7F0E8] focus:outline-none focus:border-[#E7CF94]"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#E7CF94] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#C5A15B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full pl-10 pr-4 py-3 rounded-lg bg-[#27151A]/90 border border-[#C5A15B]/45 text-[#F7F0E8] focus:outline-none focus:border-[#E7CF94]"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-950/70 border border-red-400/40 text-red-200 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg royal-gold-gradient text-[#27151A] font-semibold hover:brightness-110 transition cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#E7CF94] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Wedding Website
          </Link>
        </div>
      </div>
    </div>
  );
}
