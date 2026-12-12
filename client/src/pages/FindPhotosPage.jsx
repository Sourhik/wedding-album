import {
  AlertTriangle,
  Camera,
  Download,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LightboxModal } from '../components/LightboxModal';
import { GoldDivider } from '../components/Ornament';
import { apiRequest, uploadWithProgress } from '../lib/api';

export function FindPhotosPage() {
  const selfieInputRef = useRef(null);
  const [activeTab, setActiveTab] = useState('name'); // 'name' | 'selfie'
  const [faceStatus, setFaceStatus] = useState(null);

  // Method 1: Name search
  const [nameQuery, setNameQuery] = useState('');
  const [nameResults, setNameResults] = useState([]);
  const [nameSearched, setNameSearched] = useState(false);
  const [nameLoading, setNameLoading] = useState(false);

  // Method 2: Selfie search
  const [selfieFile, setSelfieFile] = useState(null);
  const [selfiePreview, setSelfiePreview] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [selfieResults, setSelfieResults] = useState([]);
  const [selfieMeta, setSelfieMeta] = useState(null);
  const [selfieLoading, setSelfieLoading] = useState(false);
  const [selfieError, setSelfieError] = useState('');

  // Deletion / Privacy request
  const [showPrivacyForm, setShowPrivacyForm] = useState(false);
  const [delName, setDelName] = useState('');
  const [delContact, setDelContact] = useState('');
  const [delReason, setDelReason] = useState('');
  const [delStatusMsg, setDelStatusMsg] = useState('');

  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [lightboxList, setLightboxList] = useState([]);

  useEffect(() => {
    apiRequest('/api/faces/status')
      .then(setFaceStatus)
      .catch(() => {});
  }, []);

  const handleNameSearch = async (e) => {
    e.preventDefault();
    if (!nameQuery.trim()) return;
    setNameLoading(true);
    setNameSearched(true);
    try {
      const res = await apiRequest(
        `/api/faces/search-by-name?q=${encodeURIComponent(nameQuery.trim())}`
      );
      setNameResults(res.matches || []);
    } catch {
      setNameResults([]);
    } finally {
      setNameLoading(false);
    }
  };

  const handleSelfieSelect = (file) => {
    setSelfieError('');
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      setSelfieError('Please upload a JPG or PNG selfie photo for facial recognition.');
      return;
    }
    if (selfiePreview) URL.revokeObjectURL(selfiePreview);
    setSelfieFile(file);
    setSelfiePreview(URL.createObjectURL(file));
  };

  const handleSelfieSearch = async (e) => {
    e.preventDefault();
    setSelfieError('');
    setSelfieMeta(null);

    if (!consentChecked) {
      setSelfieError('Please confirm consent before scanning your selfie.');
      return;
    }
    if (!selfieFile) {
      setSelfieError('Please choose a clear front-facing selfie image.');
      return;
    }

    const formData = new FormData();
    formData.append('consent', 'true');
    formData.append('selfie', selfieFile);

    setSelfieLoading(true);
    try {
      const res = await uploadWithProgress('/api/faces/search-by-selfie', formData);
      setSelfieResults(res.matches || []);
      setSelfieMeta({
        indexedPhotosScanned: res.indexedPhotosScanned,
        facesDetectedInSelfie: res.facesDetectedInSelfie
      });
    } catch (err) {
      setSelfieError(err.message || 'Could not complete selfie scan.');
      setSelfieResults([]);
    } finally {
      setSelfieLoading(false);
    }
  };

  const handleClearSelfie = () => {
    if (selfiePreview) URL.revokeObjectURL(selfiePreview);
    setSelfieFile(null);
    setSelfiePreview('');
    setSelfieResults([]);
    setSelfieMeta(null);
    setSelfieError('');
  };

  const handleDeletionSubmit = async (e) => {
    e.preventDefault();
    setDelStatusMsg('');
    try {
      const res = await apiRequest('/api/faces/deletion-request', {
        method: 'POST',
        body: { guestName: delName, contactInfo: delContact, reason: delReason }
      });
      setDelStatusMsg(res.message);
      setDelName('');
      setDelContact('');
      setDelReason('');
    } catch (err) {
      setDelStatusMsg(err.message);
    }
  };

  const openViewer = (list, idx) => {
    setLightboxList(list);
    setLightboxIndex(idx);
  };

  return (
    <div className="min-h-screen bg-[#F7F0E8] text-[#27151A] pb-16">
      <div className="bg-gradient-to-b from-[#4A101F] to-[#27151A] text-[#F7F0E8] py-12 px-4 sm:px-6 lg:px-8 border-b border-[#C5A15B]/30">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs tracking-[0.28em] uppercase text-[#C5A15B]">AI Memory Finder</p>
          <h1 className="font-serif-royal text-3xl sm:text-5xl font-bold mt-2">
            Find Me in Wedding Photos
          </h1>
          <GoldDivider />
          <p className="text-sm sm:text-base text-[#F7F0E8]/80 max-w-2xl mx-auto">
            Discover photos featuring you and your family—either by searching your name or by
            scanning a private selfie using real in-app neural face recognition.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6 space-y-6">
        {/* Method Switcher */}
        <div className="bg-white rounded-2xl border border-[#C5A15B]/45 shadow-lg p-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('name')}
            className={`py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
              activeTab === 'name'
                ? 'bg-[#4A101F] text-[#E7CF94] shadow'
                : 'text-[#4A101F] hover:bg-[#F7F0E8]'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Method 1: Search by Name</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('selfie')}
            className={`py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer ${
              activeTab === 'selfie'
                ? 'bg-[#4A101F] text-[#E7CF94] shadow'
                : 'text-[#4A101F] hover:bg-[#F7F0E8]'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Method 2: Find by Selfie (AI)</span>
          </button>
        </div>

        {/* METHOD 1: SEARCH BY NAME */}
        {activeTab === 'name' && (
          <div className="bg-white rounded-2xl border border-[#C5A15B]/45 shadow-md p-6 sm:p-8 space-y-6">
            <form onSubmit={handleNameSearch} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#701C32] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={nameQuery}
                  onChange={(e) => setNameQuery(e.target.value)}
                  placeholder="Enter your name, family title, or tag (e.g. Bride, Family, Riya)..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#C5A15B]/55 bg-[#F7F0E8]/40 focus:outline-none focus:border-[#4A101F]"
                />
              </div>
              <button
                type="submit"
                disabled={nameLoading}
                className="px-7 py-3 rounded-xl bg-[#4A101F] text-[#E7CF94] font-semibold hover:bg-[#701C32] transition cursor-pointer"
              >
                {nameLoading ? 'Searching...' : 'Find Photos'}
              </button>
            </form>

            {nameSearched && !nameLoading && (
              <div>
                <p className="text-sm text-[#4A101F] font-medium mb-4">
                  Found {nameResults.length} matching{' '}
                  {nameResults.length === 1 ? 'photograph' : 'photographs'} for "{nameQuery}"
                </p>
                <PhotoMatchGrid items={nameResults} onOpen={(idx) => openViewer(nameResults, idx)} />
              </div>
            )}
          </div>
        )}

        {/* METHOD 2: FIND BY SELFIE */}
        {activeTab === 'selfie' && (
          <div className="bg-white rounded-2xl border border-[#C5A15B]/45 shadow-md p-6 sm:p-8 space-y-6">
            {faceStatus && (!faceStatus.enabled || !faceStatus.engineReady) && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {!faceStatus.enabled
                      ? 'Selfie Face Search is currently disabled by the Admin.'
                      : 'AI Face Recognition models are not ready yet.'}
                  </p>
                  <p className="mt-1">
                    You can still use <strong>Method 1: Search by Name</strong> right now, or ask
                    the wedding host to enable and index approved photos in Admin Dashboard → Face
                    Search Management.
                  </p>
                </div>
              </div>
            )}

            {faceStatus?.enabled && faceStatus?.engineReady && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-[#4A101F]/5 border border-[#C5A15B]/40 text-xs text-[#4A101F]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Sparkles className="w-4 h-4 text-[#C5A15B]" />
                  Real AI Face Recognition Active ({faceStatus.indexedPhotosCount} indexed wedding
                  photos ready)
                </span>
                <span className="inline-flex items-center gap-1 text-[#701C32]">
                  <Lock className="w-3.5 h-3.5" />
                  Selfies are never saved or made public
                </span>
              </div>
            )}

            <form onSubmit={handleSelfieSearch} className="space-y-5">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div
                  onClick={() => selfieInputRef.current?.click()}
                  className="w-44 h-44 rounded-2xl border-2 border-dashed border-[#C5A15B]/70 bg-[#F7F0E8]/60 flex flex-col items-center justify-center overflow-hidden cursor-pointer hover:bg-[#F7F0E8] transition shrink-0"
                >
                  {selfiePreview ? (
                    <img
                      src={selfiePreview}
                      alt="Your selfie preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-4">
                      <UserCheck className="w-8 h-8 text-[#701C32] mx-auto mb-2" />
                      <p className="text-xs font-semibold text-[#4A101F]">Upload Selfie</p>
                      <p className="text-[11px] text-[#27151A]/60 mt-0.5">JPG or PNG</p>
                    </div>
                  )}
                  <input
                    ref={selfieInputRef}
                    type="file"
                    accept="image/jpeg,image/png"
                    capture="user"
                    onChange={(e) => handleSelfieSelect(e.target.files?.[0])}
                    className="hidden"
                  />
                </div>

                <div className="flex-1 space-y-4">
                  <h3 className="font-serif-royal text-xl font-semibold text-[#4A101F]">
                    Privacy & Biometric Consent
                  </h3>
                  <p className="text-sm text-[#27151A]/80 leading-relaxed">
                    Your selfie is processed strictly in server memory to compute a temporary facial
                    embedding and match it against approved wedding photographs. Neither your selfie
                    photo nor its facial vector is stored or shared publicly.
                  </p>

                  <label className="flex items-start gap-2.5 text-sm text-[#27151A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-1 accent-[#4A101F] w-4 h-4"
                    />
                    <span>
                      I give explicit consent to scan this selfie solely to find my wedding
                      photographs.
                    </span>
                  </label>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={selfieLoading || !faceStatus?.enabled}
                      className="px-6 py-2.5 rounded-xl bg-[#4A101F] text-[#E7CF94] font-semibold text-sm hover:bg-[#701C32] transition disabled:opacity-55 cursor-pointer"
                    >
                      {selfieLoading ? 'Scanning Wedding Album...' : 'Scan & Find My Photos'}
                    </button>
                    {selfieFile && (
                      <button
                        type="button"
                        onClick={handleClearSelfie}
                        className="px-4 py-2.5 rounded-xl border border-[#C5A15B]/55 text-sm font-medium text-[#4A101F] hover:bg-[#F7F0E8] cursor-pointer"
                      >
                        Clear Selfie
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>

            {selfieError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">
                {selfieError}
              </div>
            )}

            {selfieMeta && (
              <div className="space-y-4 pt-2 border-t border-[#C5A15B]/25">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#4A101F]">
                    Matched {selfieResults.length}{' '}
                    {selfieResults.length === 1 ? 'photograph' : 'photographs'} (scanned{' '}
                    {selfieMeta.indexedPhotosScanned} indexed wedding photos)
                  </span>
                </div>
                <PhotoMatchGrid
                  items={selfieResults}
                  showConfidence
                  onOpen={(idx) => openViewer(selfieResults, idx)}
                />
              </div>
            )}
          </div>
        )}

        {/* Privacy & Deletion Control Footer Card */}
        <div className="bg-white/80 rounded-2xl border border-[#C5A15B]/35 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#4A101F] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#4A101F]">
                  Data Protection & Removal Controls
                </p>
                <p className="text-xs text-[#27151A]/75 mt-0.5">
                  Want to remove your face index or request deletion of a photo? Submit a privacy
                  request directly to the wedding host.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPrivacyForm((v) => !v)}
              className="px-4 py-2 rounded-lg border border-[#4A101F]/35 text-xs font-semibold text-[#4A101F] hover:bg-[#4A101F] hover:text-[#E7CF94] transition self-start sm:self-auto cursor-pointer"
            >
              {showPrivacyForm ? 'Hide Form' : 'Request Data Deletion'}
            </button>
          </div>

          {showPrivacyForm && (
            <form
              onSubmit={handleDeletionSubmit}
              className="mt-4 pt-4 border-t border-[#C5A15B]/25 grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                value={delName}
                onChange={(e) => setDelName(e.target.value)}
                placeholder="Your full name *"
                className="px-3 py-2 rounded-lg border border-[#C5A15B]/50 text-sm"
              />
              <input
                type="text"
                value={delContact}
                onChange={(e) => setDelContact(e.target.value)}
                placeholder="Email or phone (optional)"
                className="px-3 py-2 rounded-lg border border-[#C5A15B]/50 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={delReason}
                  onChange={(e) => setDelReason(e.target.value)}
                  placeholder="Details (optional)"
                  className="flex-1 px-3 py-2 rounded-lg border border-[#C5A15B]/50 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#4A101F] text-[#E7CF94] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Submit
                </button>
              </div>
              {delStatusMsg && (
                <p className="sm:col-span-3 text-xs text-emerald-800 font-medium">{delStatusMsg}</p>
              )}
            </form>
          )}
        </div>
      </div>

      <LightboxModal
        items={lightboxList}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}

function PhotoMatchGrid({ items, showConfidence = false, onOpen }) {
  if (!items || items.length === 0) {
    return (
      <div className="text-center py-10 bg-[#F7F0E8]/60 rounded-xl border border-[#C5A15B]/25">
        <p className="text-sm text-[#27151A]/75">
          No matching photographs found yet. Try another name or ensure wedding photos are
          approved and face-indexed.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {items.map((photo, idx) => (
        <div
          key={photo.id}
          className="rounded-xl overflow-hidden border border-[#C5A15B]/40 bg-white shadow-sm group"
        >
          <button
            type="button"
            onClick={() => onOpen(idx)}
            className="block w-full aspect-[4/3] overflow-hidden cursor-zoom-in bg-[#27151A]"
          >
            <img
              src={photo.url}
              alt={photo.caption || photo.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
          </button>
          <div className="p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#4A101F] text-[#E7CF94]">
                  {photo.category}
                </span>
                {showConfidence && photo.matchConfidence && (
                  <span className="text-[11px] font-semibold text-emerald-800">
                    {photo.matchConfidence}% Match
                  </span>
                )}
              </div>
              <p className="text-xs text-[#27151A] truncate mt-1">
                {photo.caption || photo.title}
              </p>
            </div>
            <a
              href={photo.url}
              download
              className="p-2 rounded-lg border border-[#C5A15B]/45 text-[#4A101F] hover:bg-[#4A101F] hover:text-[#E7CF94] transition"
              title="Download photo"
            >
              <Download className="w-4 h-4" />
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
