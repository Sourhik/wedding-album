import {
  Check,
  CheckCircle,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FolderHeart,
  HelpCircle,
  Images,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Plus,
  RefreshCw,
  ScanFace,
  Settings,
  Star,
  Trash2,
  Trophy,
  Upload,
  UserCheck,
  X,
  XCircle
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatDurationMs } from '../../components/WeddingPuzzleRunner';
import { apiRequest, uploadWithProgress } from '../../lib/api';

const CATEGORIES = ['Mehendi', 'Bidhhi', 'Haldi', 'Wedding', 'Reception'];

const SIDEBAR_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'albums', label: 'Manage Albums', icon: FolderHeart },
  { key: 'photos', label: 'Manage Photos', icon: Images },
  { key: 'uploads', label: 'Guest Uploads', icon: UserCheck },
  { key: 'faces', label: 'Face Search Management', icon: ScanFace },
  { key: 'quiz', label: 'Quiz Management', icon: HelpCircle },
  { key: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { key: 'feedback', label: 'Wedding Guest Feedback', icon: MessageSquareHeart },
  { key: 'access', label: 'Guest Access Settings', icon: KeyRound },
  { key: 'settings', label: 'Website Settings', icon: Settings }
];

export function AdminDashboardPage() {
  const { isAdmin, logoutAdmin, refreshBootstrap } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Shared Admin State
  const [overview, setOverview] = useState(null);
  const [albums, setAlbums] = useState([]);
  const [pendingUploads, setPendingUploads] = useState([]);
  const [faceState, setFaceState] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [settings, setSettings] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [ov, al, pend, fc, qz, lb, fb, st] = await Promise.all([
        apiRequest('/api/admin/overview', { admin: true }),
        apiRequest('/api/admin/albums', { admin: true }),
        apiRequest('/api/admin/media?status=pending&limit=200', { admin: true }),
        apiRequest('/api/admin/faces/status', { admin: true }),
        apiRequest('/api/admin/quiz', { admin: true }),
        apiRequest('/api/admin/leaderboard', { admin: true }),
        apiRequest('/api/admin/feedback', { admin: true }),
        apiRequest('/api/admin/settings', { admin: true })
      ]);
      setOverview(ov);
      setAlbums(al.albums || []);
      setPendingUploads(pend.media || []);
      setFaceState(fc);
      setQuestions(qz.questions || []);
      setLeaderboard(lb.entries || []);
      setFeedbacks(fb.feedbacks || []);
      setSettings(st.settings);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        logoutAdmin();
        navigate('/admin/login');
      } else {
        notify(err.message, 'error');
      }
    }
  }, [logoutAdmin, navigate, notify]);

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin, loadAll]);

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F7F0E8] text-[#27151A] flex">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 bg-gradient-to-b from-[#4A101F] to-[#27151A] text-[#F7F0E8] border-r border-[#C5A15B]/35 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-[#C5A15B]/25 flex items-center justify-between">
          <div>
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#C5A15B]">Royal Maroon</p>
            <h2 className="font-serif-royal text-xl font-bold text-[#E7CF94]">Admin Studio</h2>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#E7CF94]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'royal-gold-gradient text-[#27151A] font-semibold shadow'
                    : 'text-[#F7F0E8]/85 hover:bg-[#701C32]/50 hover:text-[#E7CF94]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.key === 'uploads' && pendingUploads.length > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      active ? 'bg-[#27151A] text-[#E7CF94]' : 'bg-[#C5A15B] text-[#27151A]'
                    }`}
                  >
                    {pendingUploads.length}
                  </span>
                )}
                {item.key === 'feedback' && feedbacks.length > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      active ? 'bg-[#27151A] text-[#E7CF94]' : 'bg-[#C5A15B] text-[#27151A]'
                    }`}
                  >
                    {feedbacks.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#C5A15B]/25 space-y-1.5">
          <Link
            to="/"
            className="block w-full text-center px-3 py-2 rounded-lg border border-[#C5A15B]/45 text-xs font-medium text-[#E7CF94] hover:bg-[#C5A15B]/15"
          >
            View Live Wedding Site
          </Link>
          <button
            type="button"
            onClick={() => {
              logoutAdmin();
              navigate('/admin/login');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-950/60 border border-red-400/35 text-xs font-medium text-red-200 hover:bg-red-900/70 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#C5A15B]/35 px-4 sm:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#C5A15B]/50 text-[#4A101F]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif-royal text-2xl font-bold text-[#4A101F]">
              {SIDEBAR_ITEMS.find((s) => s.key === tab)?.label}
            </h1>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="px-3.5 py-2 rounded-lg border border-[#C5A15B]/55 text-xs font-semibold text-[#4A101F] hover:bg-[#F7F0E8] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </header>

        {toast && (
          <div
            className={`mx-4 sm:mx-8 mt-4 p-3.5 rounded-xl border text-sm font-medium ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-300 text-red-900'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            {toast.message}
          </div>
        )}

        <div className="p-4 sm:p-8 flex-1 overflow-y-auto space-y-6">
          {tab === 'dashboard' && (
            <DashboardOverview overview={overview} onNavigateTab={setTab} />
          )}
          {tab === 'albums' && (
            <AlbumsManager albums={albums} onRefresh={loadAll} notify={notify} />
          )}
          {tab === 'photos' && (
            <PhotosManager albums={albums} onRefresh={loadAll} notify={notify} />
          )}
          {tab === 'uploads' && (
            <GuestUploadsManager pending={pendingUploads} onRefresh={loadAll} notify={notify} />
          )}
          {tab === 'faces' && (
            <FaceManagement faceState={faceState} onRefresh={loadAll} notify={notify} />
          )}
          {tab === 'quiz' && (
            <QuizManager
              questions={questions}
              settings={settings}
              onRefresh={loadAll}
              notify={notify}
            />
          )}
          {tab === 'leaderboard' && (
            <LeaderboardManager entries={leaderboard} onRefresh={loadAll} notify={notify} />
          )}
          {tab === 'feedback' && (
            <GuestFeedbackManager feedbacks={feedbacks} onRefresh={loadAll} notify={notify} />
          )}
          {tab === 'access' && (
            <GuestAccessManager
              settings={settings}
              onRefresh={async () => {
                await loadAll();
                await refreshBootstrap();
              }}
              notify={notify}
            />
          )}
          {tab === 'settings' && (
            <WebsiteSettingsManager
              settings={settings}
              onRefresh={async () => {
                await loadAll();
                await refreshBootstrap();
              }}
              notify={notify}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------- 1. DASHBOARD OVERVIEW -------------------- */
function DashboardOverview({ overview, onNavigateTab }) {
  const stats = overview?.stats || {};
  const sys = overview?.system || {};

  const cards = [
    { label: 'Total Photos', value: stats.totalPhotos ?? 0, tab: 'photos' },
    { label: 'Total Videos', value: stats.totalVideos ?? 0, tab: 'photos' },
    { label: 'Total Albums', value: stats.totalAlbums ?? 0, tab: 'albums' },
    { label: 'Pending Uploads', value: stats.pendingUploads ?? 0, tab: 'uploads' },
    { label: 'Approved Uploads', value: stats.approvedUploads ?? 0, tab: 'photos' },
    { label: 'Quiz Participants', value: stats.quizParticipants ?? 0, tab: 'leaderboard' },
    { label: 'Guest Feedback', value: stats.totalFeedbacks ?? 0, tab: 'feedback' }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onNavigateTab(c.tab)}
            className="text-left bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm hover:border-[#4A101F] hover:shadow-md transition cursor-pointer"
          >
            <p className="text-xs uppercase tracking-wider text-[#701C32] font-semibold">{c.label}</p>
            <p className="font-serif-royal text-4xl font-bold text-[#4A101F] mt-2">{c.value}</p>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm">
        <h3 className="font-serif-royal text-xl font-bold text-[#4A101F] mb-3">
          System & Service Status
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-[#F7F0E8]">
            <p className="text-xs uppercase text-[#701C32] font-semibold">Database Engine</p>
            <p className="font-semibold mt-1">
              {sys.dbMode === 'mongo' ? 'MongoDB Connected' : 'Local Persistent Store (db.json)'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F7F0E8]">
            <p className="text-xs uppercase text-[#701C32] font-semibold">Media Storage</p>
            <p className="font-semibold mt-1">
              {sys.storage?.cloudinaryConfigured ? 'Cloudinary Cloud' : 'Local Server Storage (/uploads)'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#F7F0E8]">
            <p className="text-xs uppercase text-[#701C32] font-semibold">AI Face Recognition</p>
            <p className="font-semibold mt-1">
              {sys.faceEngine?.configured
                ? `Active (${sys.faceEngine.backend}) • ${stats.indexedPhotos ?? 0} indexed`
                : 'Models Not Loaded'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------- 2. ALBUMS MANAGER -------------------- */
function AlbumsManager({ albums, onRefresh, notify }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Wedding');
  const [description, setDescription] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const startEdit = (album) => {
    setEditingId(album.id);
    setTitle(album.title);
    setCategory(album.category);
    setDescription(album.description || '');
    setCoverFile(null);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Wedding');
    setDescription('');
    setCoverFile(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('description', description);
      if (coverFile) formData.append('cover', coverFile);

      if (editingId) {
        await apiRequest(`/api/admin/albums/${editingId}`, {
          method: 'PUT',
          body: formData,
          isFormData: true,
          admin: true
        });
        notify('Album updated.');
      } else {
        await apiRequest('/api/admin/albums', {
          method: 'POST',
          body: formData,
          isFormData: true,
          admin: true
        });
        notify('Album created.');
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this album?')) return;
    try {
      await apiRequest(`/api/admin/albums/${id}`, { method: 'DELETE', admin: true });
      notify('Album deleted.');
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm space-y-4"
      >
        <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
          {editingId ? 'Edit Album' : 'Create New Wedding Album'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Album title"
            className="px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
            className="text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#4A101F] file:text-[#E7CF94]"
          />
        </div>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short album description"
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
        />
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#4A101F] text-[#E7CF94] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Update Album' : 'Create Album'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2.5 rounded-lg border border-[#C5A15B]/55 text-sm cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {albums.map((a) => (
          <div
            key={a.id}
            className="bg-white rounded-2xl border border-[#C5A15B]/45 overflow-hidden shadow-sm flex flex-col"
          >
            <img
              src={a.coverImage || '/uploads/seed/wedding-cover.svg'}
              alt={a.title}
              className="w-full h-40 object-cover bg-[#27151A]"
            />
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#4A101F] text-[#E7CF94]">
                  {a.category}
                </span>
                <h4 className="font-serif-royal text-lg font-bold text-[#4A101F] mt-2">{a.title}</h4>
                <p className="text-xs text-[#27151A]/70 mt-1">{a.description}</p>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => startEdit(a)}
                  className="flex-1 py-2 rounded-lg border border-[#C5A15B]/55 text-xs font-semibold text-[#4A101F] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(a.id)}
                  className="px-3 py-2 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------- 3. PHOTOS MANAGER -------------------- */
function PhotosManager({ albums, onRefresh, notify }) {
  const [media, setMedia] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterCat, setFilterCat] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingList, setLoadingList] = useState(true);

  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState('Wedding');
  const [albumId, setAlbumId] = useState('');
  const [caption, setCaption] = useState('');
  const [taggedPeople, setTaggedPeople] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [editingItem, setEditingItem] = useState(null);

  const [driveUrl, setDriveUrl] = useState('');
  const [driveCategory, setDriveCategory] = useState('Wedding');
  const [syncingDrive, setSyncingDrive] = useState(false);

  const fetchMediaPage = useCallback(
    async (targetPage = page) => {
      setLoadingList(true);
      try {
        const qs = new URLSearchParams({
          page: String(targetPage),
          limit: '36',
          ...(filterCat !== 'All' ? { category: filterCat } : {}),
          ...(searchQuery.trim() ? { search: searchQuery.trim() } : {})
        });
        const res = await apiRequest(`/api/admin/media?${qs.toString()}`, { admin: true });
        setMedia(res.media || []);
        setPage(res.page || 1);
        setTotalPages(res.totalPages || 1);
        setTotal(res.total || 0);
      } catch (err) {
        notify(err.message, 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [filterCat, searchQuery, page, notify]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchMediaPage(1), 150);
    return () => clearTimeout(t);
  }, [filterCat, searchQuery]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (files.length === 0) return notify('Select files to upload.', 'error');
    const fd = new FormData();
    fd.append('category', category);
    fd.append('albumId', albumId);
    fd.append('caption', caption);
    fd.append('taggedPeople', taggedPeople);
    fd.append('isPublished', 'true');
    Array.from(files).forEach((f) => fd.append('files', f));

    setUploading(true);
    try {
      await uploadWithProgress('/api/admin/media', fd, setProgress, { admin: true });
      setFiles([]);
      setCaption('');
      setTaggedPeople('');
      notify('Photos uploaded, published, and scanned for face search!');
      await Promise.all([fetchMediaPage(1), onRefresh()]);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDriveSync = async (e) => {
    e.preventDefault();
    if (!driveUrl.trim()) return;
    setSyncingDrive(true);
    try {
      const res = await apiRequest('/api/admin/media/sync-drive', {
        method: 'POST',
        admin: true,
        body: { folderUrl: driveUrl.trim(), category: driveCategory }
      });
      setDriveUrl('');
      notify(res.message);
      await Promise.all([fetchMediaPage(1), onRefresh()]);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSyncingDrive(false);
    }
  };

  const togglePublish = async (item) => {
    try {
      await apiRequest(`/api/admin/media/${item.id}`, {
        method: 'PUT',
        admin: true,
        body: { isPublished: !item.isPublished }
      });
      await fetchMediaPage(page);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleFeatured = async (item) => {
    try {
      await apiRequest(`/api/admin/media/${item.id}`, {
        method: 'PUT',
        admin: true,
        body: { isFeatured: !item.isFeatured }
      });
      await fetchMediaPage(page);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const saveEdit = async () => {
    if (!editingItem) return;
    try {
      await apiRequest(`/api/admin/media/${editingItem.id}`, {
        method: 'PUT',
        admin: true,
        body: {
          caption: editingItem.caption,
          category: editingItem.category,
          taggedPeople: editingItem.taggedPeopleText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        }
      });
      setEditingItem(null);
      notify('Media details saved.');
      await fetchMediaPage(page);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteItem = async (id) => {
    if (!window.confirm('Permanently delete this photo/video?')) return;
    try {
      await apiRequest(`/api/admin/media/${id}`, { method: 'DELETE', admin: true });
      notify('Media deleted.');
      await Promise.all([fetchMediaPage(page), onRefresh()]);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sync Google Drive Folder */}
      <form
        onSubmit={handleDriveSync}
        className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm space-y-3"
      >
        <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
          Sync Public Google Drive Folder
        </h3>
        <p className="text-xs text-[#27151A]/75">
          Paste any public Google Drive folder link (shared as &ldquo;Anyone with the link&rdquo;)
          to import photos &amp; videos directly into an event category.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            required
            value={driveUrl}
            onChange={(e) => setDriveUrl(e.target.value)}
            placeholder="https://drive.google.com/drive/folders/..."
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
          <select
            value={driveCategory}
            onChange={(e) => setDriveCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={syncingDrive}
            className="px-5 py-2.5 rounded-lg royal-gold-gradient text-[#27151A] text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {syncingDrive ? 'Syncing...' : 'Sync Folder'}
          </button>
        </div>
      </form>

      {/* Official Direct Upload */}
      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm space-y-4"
      >
        <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
          Upload Official Wedding Photos / Videos
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={albumId}
            onChange={(e) => setAlbumId(e.target.value)}
            className="px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          >
            <option value="">Default Event Album</option>
            {albums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
            onChange={(e) => setFiles(e.target.files)}
            className="text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#4A101F] file:text-[#E7CF94]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Caption for uploaded photos"
            className="px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
          <input
            type="text"
            value={taggedPeople}
            onChange={(e) => setTaggedPeople(e.target.value)}
            placeholder="Tagged names (comma-separated, e.g. Ananya, Arnab, Baba)"
            className="px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
        </div>
        {uploading && (
          <div className="text-xs text-[#4A101F] font-semibold">Uploading... {progress}%</div>
        )}
        <button
          type="submit"
          disabled={uploading}
          className="px-5 py-2.5 rounded-lg bg-[#4A101F] text-[#E7CF94] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Upload & Publish
        </button>
      </form>

      {editingItem && (
        <div className="bg-white rounded-2xl border-2 border-[#4A101F] p-5 shadow-lg space-y-3">
          <h4 className="font-semibold text-[#4A101F]">Edit Photo Details</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={editingItem.caption}
              onChange={(e) => setEditingItem({ ...editingItem, caption: e.target.value })}
              placeholder="Caption"
              className="px-3 py-2 rounded-lg border border-[#C5A15B]/50 text-sm"
            />
            <select
              value={editingItem.category}
              onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
              className="px-3 py-2 rounded-lg border border-[#C5A15B]/50 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={editingItem.taggedPeopleText}
              onChange={(e) => setEditingItem({ ...editingItem, taggedPeopleText: e.target.value })}
              placeholder="People (comma-separated)"
              className="px-3 py-2 rounded-lg border border-[#C5A15B]/50 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={saveEdit}
              className="px-4 py-2 rounded-lg bg-[#4A101F] text-[#E7CF94] text-xs font-semibold cursor-pointer"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="px-4 py-2 rounded-lg border text-xs cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Filter & Pagination Bar */}
      <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                filterCat === cat
                  ? 'bg-[#4A101F] text-[#E7CF94]'
                  : 'bg-[#F7F0E8] text-[#4A101F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search filename or caption..."
            className="px-3 py-1.5 rounded-lg border border-[#C5A15B]/50 text-xs"
          />
          <span className="text-xs text-[#701C32] font-semibold">
            {total.toLocaleString()} items • Page {page}/{totalPages}
          </span>
        </div>
      </div>

      {loadingList ? (
        <p className="text-sm text-[#4A101F] py-6">Loading media library...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {media.map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-2xl border border-[#C5A15B]/40 overflow-hidden shadow-sm"
            >
              {m.mediaType === 'video' ? (
                m.embedUrl ? (
                  <iframe
                    src={m.embedUrl}
                    title={m.title}
                    loading="lazy"
                    className="w-full h-44 border-0 bg-[#27151A]"
                  />
                ) : (
                  <video src={m.url} controls className="w-full h-44 object-cover bg-[#27151A]" />
                )
              ) : (
                <img
                  src={m.thumbnailUrl || m.url}
                  alt={m.caption}
                  loading="lazy"
                  className="w-full h-44 object-cover bg-[#27151A]"
                />
              )}
              <div className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded-full bg-[#4A101F] text-[#E7CF94] font-semibold">
                    {m.category}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      m.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : m.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
                <p className="text-sm font-medium line-clamp-1">{m.caption || m.title}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => togglePublish(m)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#C5A15B]/50 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    {m.isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {m.isPublished ? 'Published' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFeatured(m)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs inline-flex items-center gap-1 cursor-pointer ${
                      m.isFeatured ? 'bg-[#C5A15B]/25 border-[#C5A15B]' : 'border-[#C5A15B]/50'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    {m.isFeatured ? 'Featured' : 'Feature'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingItem({
                        ...m,
                        taggedPeopleText: (m.taggedPeople || []).join(', ')
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-[#C5A15B]/50 text-xs cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(m.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => fetchMediaPage(page - 1)}
            className="px-4 py-2 rounded-lg border border-[#C5A15B]/55 text-xs font-semibold text-[#4A101F] disabled:opacity-40 cursor-pointer"
          >
            Previous Page
          </button>
          <span className="text-xs font-semibold text-[#4A101F]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => fetchMediaPage(page + 1)}
            className="px-4 py-2 rounded-lg bg-[#4A101F] text-[#E7CF94] text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            Next Page
          </button>
        </div>
      )}
    </div>
  );
}

/* -------------------- 4. GUEST UPLOADS APPROVAL -------------------- */
function GuestUploadsManager({ pending, onRefresh, notify }) {
  const act = async (id, action) => {
    try {
      if (action === 'delete') {
        await apiRequest(`/api/admin/media/${id}`, { method: 'DELETE', admin: true });
        notify('Upload deleted.');
      } else {
        await apiRequest(`/api/admin/uploads/${id}/${action}`, { method: 'POST', admin: true });
        notify(`Upload ${action}d.`);
      }
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (pending.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-12 text-center">
        <CheckCircle className="w-10 h-10 text-emerald-700 mx-auto mb-2" />
        <p className="font-serif-royal text-2xl text-[#4A101F]">All Caught Up!</p>
        <p className="text-sm text-[#27151A]/70 mt-1">No pending guest uploads waiting for review.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {pending.map((item) => (
        <div
          key={item.id}
          className="bg-white rounded-2xl border border-[#C5A15B]/45 overflow-hidden shadow-sm flex flex-col"
        >
          {item.mediaType === 'video' ? (
            <video src={item.url} controls className="w-full h-52 object-cover bg-[#27151A]" />
          ) : (
            <img src={item.url} alt={item.caption} className="w-full h-52 object-cover bg-[#27151A]" />
          )}
          <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-[#4A101F] text-[#E7CF94] font-semibold">
                  {item.category}
                </span>
                <span className="text-[#701C32] font-semibold">By {item.uploadedBy}</span>
              </div>
              <p className="text-sm mt-2">{item.caption || 'No caption provided.'}</p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => act(item.id, 'approve')}
                className="flex-1 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => act(item.id, 'reject')}
                className="flex-1 py-2 rounded-lg bg-amber-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => act(item.id, 'delete')}
                className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------- 5. FACE SEARCH MANAGEMENT -------------------- */
function FaceManagement({ faceState, onRefresh, notify }) {
  const [indexing, setIndexing] = useState(false);

  const toggleFaceSearch = async () => {
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        admin: true,
        body: { faceSearchEnabled: !faceState?.faceSearchEnabled }
      });
      notify(`Selfie face search ${!faceState?.faceSearchEnabled ? 'enabled' : 'disabled'}.`);
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const runBatchIndex = async () => {
    setIndexing(true);
    try {
      const res = await apiRequest('/api/admin/faces/index-all', { method: 'POST', admin: true });
      notify(res.message);
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setIndexing(false);
    }
  };

  const clearAllIndexes = async () => {
    if (!window.confirm('Clear all stored facial descriptors from the index?')) return;
    try {
      const res = await apiRequest('/api/admin/faces/clear-index', { method: 'POST', admin: true });
      notify(res.message);
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const resolveDeletion = async (id) => {
    try {
      await apiRequest(`/api/admin/faces/deletion-requests/${id}/resolve`, {
        method: 'POST',
        admin: true
      });
      notify('Deletion request marked completed.');
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (!faceState) return null;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
            Neural Face Recognition Engine ({faceState.engine?.configured ? 'Ready' : 'Unavailable'})
          </h3>
          <p className="text-sm text-[#27151A]/75 mt-1">
            Indexed {faceState.indexedPhotosCount} of {faceState.indexablePhotosCount} indexable
            approved JPG/PNG wedding photographs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={toggleFaceSearch}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              faceState.faceSearchEnabled
                ? 'bg-emerald-700 text-white'
                : 'bg-zinc-200 text-zinc-800'
            }`}
          >
            Selfie Search: {faceState.faceSearchEnabled ? 'Enabled' : 'Disabled'}
          </button>
          <button
            type="button"
            onClick={runBatchIndex}
            disabled={indexing}
            className="px-4 py-2 rounded-lg bg-[#4A101F] text-[#E7CF94] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {indexing ? 'Indexing Batch...' : 'Index Next 25 Photos'}
          </button>
          <button
            type="button"
            onClick={clearAllIndexes}
            className="px-4 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-semibold cursor-pointer"
          >
            Clear Face Index
          </button>
        </div>
      </div>

      {/* Photo Indexing Table */}
      <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm">
        <h4 className="font-serif-royal text-lg font-bold text-[#4A101F] mb-3">
          Approved Raster Photos Status
        </h4>
        {faceState.photoIndexStates?.length === 0 ? (
          <p className="text-sm text-[#27151A]/70">
            Upload JPG or PNG wedding photos in Manage Photos to run face indexing.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {faceState.photoIndexStates.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 p-2.5 rounded-xl border border-[#C5A15B]/30 bg-[#F7F0E8]/40"
              >
                <img src={p.url} alt={p.title} className="w-14 h-14 rounded-lg object-cover" />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-semibold truncate">{p.title}</p>
                  <p className="text-[#701C32]">{p.category}</p>
                  <p className={p.faceIndexed ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                    {p.faceIndexed ? `Indexed (${p.faceCount} faces)` : 'Pending index'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Consent & Deletion Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm">
          <h4 className="font-serif-royal text-lg font-bold text-[#4A101F] mb-3">
            Privacy Deletion Requests
          </h4>
          {faceState.deletionRequests?.length === 0 ? (
            <p className="text-sm text-[#27151A]/70">No deletion requests submitted.</p>
          ) : (
            <div className="space-y-2.5">
              {faceState.deletionRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3 rounded-xl border border-[#C5A15B]/30 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-sm">{req.guestName}</p>
                    <p className="text-[#27151A]/70">{req.contactInfo || 'No contact'} — {req.reason || 'Removal requested'}</p>
                  </div>
                  {req.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => resolveDeletion(req.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#4A101F] text-[#E7CF94] font-semibold cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                      Completed
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm">
          <h4 className="font-serif-royal text-lg font-bold text-[#4A101F] mb-3">
            Recent Selfie Consent Audit Logs
          </h4>
          {faceState.consentLogs?.length === 0 ? (
            <p className="text-sm text-[#27151A]/70">No selfie scans logged yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
              {faceState.consentLogs.map((log) => (
                <div key={log.id} className="p-2.5 rounded-lg bg-[#F7F0E8]/60 border border-[#C5A15B]/25">
                  <div className="flex justify-between font-semibold">
                    <span>{log.guestLabel}</span>
                    <span>{log.matchesFound} matches</span>
                  </div>
                  <p className="text-[#27151A]/65 mt-0.5">
                    {new Date(log.consentedAt).toLocaleString()} • {log.retentionNote}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------- 6. QUIZ MANAGER -------------------- */
function QuizManager({ questions, settings, onRefresh, notify }) {
  const [editingId, setEditingId] = useState(null);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);

  const reset = () => {
    setEditingId(null);
    setQuestion('');
    setOptions(['', '', '', '']);
    setCorrectIndex(0);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = { question, options, correctIndex };
      if (editingId) {
        await apiRequest(`/api/admin/quiz/${editingId}`, {
          method: 'PUT',
          admin: true,
          body: payload
        });
        notify('Quiz question updated.');
      } else {
        await apiRequest('/api/admin/quiz', { method: 'POST', admin: true, body: payload });
        notify('Quiz question added.');
      }
      reset();
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this quiz question?')) return;
    await apiRequest(`/api/admin/quiz/${id}`, { method: 'DELETE', admin: true });
    notify('Question deleted.');
    await onRefresh();
  };

  const toggleQuizSetting = async (field) => {
    await apiRequest('/api/admin/settings', {
      method: 'PUT',
      admin: true,
      body: { [field]: !settings?.[field] }
    });
    notify('Quiz setting updated.');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-5 flex flex-wrap gap-3 items-center justify-between">
        <span className="font-semibold text-sm text-[#4A101F]">Quiz Controls</span>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => toggleQuizSetting('quizEnabled')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              settings?.quizEnabled ? 'bg-emerald-700 text-white' : 'bg-zinc-200 text-zinc-800'
            }`}
          >
            Quiz: {settings?.quizEnabled ? 'Enabled' : 'Paused'}
          </button>
          <button
            type="button"
            onClick={() => toggleQuizSetting('quizAllowRetakes')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              settings?.quizAllowRetakes ? 'bg-[#4A101F] text-[#E7CF94]' : 'bg-zinc-200 text-zinc-800'
            }`}
          >
            Allow Multiple Attempts: {settings?.quizAllowRetakes ? 'Yes' : 'No'}
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm space-y-4"
      >
        <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
          {editingId ? 'Edit Question' : 'Add Couple Quiz Question'}
        </h3>
        <input
          type="text"
          required
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Question prompt"
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="radio"
                name="correctIndex"
                checked={Number(correctIndex) === idx}
                onChange={() => setCorrectIndex(idx)}
                className="accent-[#4A101F]"
                title="Mark as correct answer"
              />
              <input
                type="text"
                required
                value={opt}
                onChange={(e) => {
                  const next = [...options];
                  next[idx] = e.target.value;
                  setOptions(next);
                }}
                placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                className="flex-1 px-3 py-2 rounded-lg border border-[#C5A15B]/50 text-sm"
              />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#4A101F] text-[#E7CF94] text-sm font-semibold cursor-pointer"
          >
            {editingId ? 'Update Question' : 'Add Question'}
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="px-4 py-2.5 rounded-lg border text-sm">
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="bg-white rounded-2xl border border-[#C5A15B]/40 p-5 flex items-start justify-between gap-4"
          >
            <div>
              <p className="font-semibold text-[#4A101F]">
                {idx + 1}. {q.question}
              </p>
              <div className="flex flex-wrap gap-2 mt-2 text-xs">
                {q.options.map((o, oi) => (
                  <span
                    key={oi}
                    className={`px-2.5 py-1 rounded-full ${
                      oi === q.correctIndex
                        ? 'bg-emerald-100 text-emerald-900 font-semibold border border-emerald-300'
                        : 'bg-[#F7F0E8] text-[#27151A]'
                    }`}
                  >
                    {String.fromCharCode(65 + oi)}: {o}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingId(q.id);
                  setQuestion(q.question);
                  setOptions(q.options);
                  setCorrectIndex(q.correctIndex);
                }}
                className="p-2 rounded-lg border border-[#C5A15B]/50 text-[#4A101F] cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(q.id)}
                className="p-2 rounded-lg bg-red-50 text-red-700 border border-red-200 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------- 7. LEADERBOARD MANAGER -------------------- */
function LeaderboardManager({ entries, onRefresh, notify }) {
  const removeEntry = async (id) => {
    await apiRequest(`/api/admin/leaderboard/${id}`, { method: 'DELETE', admin: true });
    notify('Participant removed.');
    await onRefresh();
  };

  const resetAll = async () => {
    if (!window.confirm('Reset the entire quiz leaderboard?')) return;
    await apiRequest('/api/admin/leaderboard/reset', { method: 'POST', admin: true });
    notify('Leaderboard reset.');
    await onRefresh();
  };

  return (
    <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
          All Participants ({entries.length})
        </h3>
        <button
          type="button"
          onClick={resetAll}
          className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
        >
          Reset Leaderboard
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-[#27151A]/70">No quiz participants yet.</p>
      ) : (
        <div className="divide-y divide-[#C5A15B]/20">
          {entries.map((e, i) => (
            <div key={e.id} className="py-3 flex items-center justify-between text-sm">
              <div>
                <span className="font-bold text-[#4A101F] mr-2">#{i + 1}</span>
                <span className="font-semibold">{e.guestName}</span>
                <span className="text-xs text-[#27151A]/60 ml-2">
                  {new Date(e.completedAt).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-[#701C32]">
                  {typeof e.solveTimeMs === 'number'
                    ? `${formatDurationMs(e.solveTimeMs)} (${e.moves} moves${e.photoCategory ? ` • ${e.photoCategory}` : ''})`
                    : `${e.score}/${e.totalQuestions} (${e.percentage}%)`}
                </span>
                <button
                  type="button"
                  onClick={() => removeEntry(e.id)}
                  className="p-1.5 rounded-lg bg-red-50 text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------- 8. GUEST ACCESS SETTINGS -------------------- */
function GuestAccessManager({ settings, onRefresh, notify }) {
  const [mode, setMode] = useState(settings?.guestAccessMode || 'private');
  const [newPassword, setNewPassword] = useState('');
  const [hint, setHint] = useState(settings?.guestPasswordHint || '');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (settings) {
      setMode(settings.guestAccessMode);
      setHint(settings.guestPasswordHint || '');
    }
  }, [settings]);

  const inviteUrl = `${window.location.origin}/?invite=${settings?.shareInviteToken || ''}`;

  const saveAccess = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        admin: true,
        body: {
          guestAccessMode: mode,
          guestPasswordHint: hint,
          ...(newPassword.trim() ? { newGuestPassword: newPassword.trim() } : {})
        }
      });
      setNewPassword('');
      notify('Guest access settings saved.');
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const regenerateLink = async () => {
    await apiRequest('/api/admin/settings', {
      method: 'PUT',
      admin: true,
      body: { regenerateInviteToken: true }
    });
    notify('New shareable invite link generated.');
    await onRefresh();
  };

  return (
    <form
      onSubmit={saveAccess}
      className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm space-y-6 max-w-2xl"
    >
      <div>
        <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
          Guest Privacy & Access Mode
        </h3>
        <p className="text-sm text-[#27151A]/75 mt-1">
          Control how family members and guests access the wedding memories website.
        </p>
      </div>

      <div className="space-y-3">
        {[
          {
            id: 'private',
            title: 'Private / Password-Protected (Default)',
            desc: 'Guests enter the family wedding passcode or use a valid invite link.'
          },
          {
            id: 'link',
            title: 'Shareable Guest Invite Link Only',
            desc: 'Guests unlock automatically by opening your private invitation link.'
          },
          {
            id: 'public',
            title: 'Public Access',
            desc: 'Anyone with the website URL can view approved memories directly.'
          }
        ].map((opt) => (
          <label
            key={opt.id}
            className={`block p-4 rounded-xl border cursor-pointer transition ${
              mode === opt.id
                ? 'border-[#4A101F] bg-[#4A101F]/5'
                : 'border-[#C5A15B]/40 hover:bg-[#F7F0E8]/50'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="accessMode"
                checked={mode === opt.id}
                onChange={() => setMode(opt.id)}
                className="mt-1 accent-[#4A101F]"
              />
              <div>
                <p className="font-semibold text-sm text-[#4A101F]">{opt.title}</p>
                <p className="text-xs text-[#27151A]/70 mt-0.5">{opt.desc}</p>
              </div>
            </div>
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
            Set New Guest Passcode (min 4 chars)
          </label>
          <input
            type="text"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Leave blank to keep current passcode"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
            Guest Passcode Hint
          </label>
          <input
            type="text"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
        </div>
      </div>

      <div className="p-4 rounded-xl bg-[#F7F0E8] border border-[#C5A15B]/40 space-y-2">
        <p className="text-xs font-semibold uppercase text-[#4A101F]">Shareable Guest Invite Link</p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            readOnly
            value={inviteUrl}
            className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-white border border-[#C5A15B]/40 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(inviteUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="px-3.5 py-2 rounded-lg bg-[#4A101F] text-[#E7CF94] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={regenerateLink}
            className="px-3.5 py-2 rounded-lg border border-[#4A101F]/35 text-xs font-semibold text-[#4A101F] cursor-pointer"
          >
            Regenerate
          </button>
        </div>
      </div>

      <button
        type="submit"
        className="px-6 py-3 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold cursor-pointer"
      >
        Save Guest Access Settings
      </button>
    </form>
  );
}

/* -------------------- 9. WEBSITE SETTINGS -------------------- */
function WebsiteSettingsManager({ settings, onRefresh, notify }) {
  const [form, setForm] = useState({
    coupleNames: '',
    weddingDate: '',
    heroTitle: '',
    heroSubtitle: '',
    welcomeHeading: '',
    welcomeMessage: '',
    footerCopyright: ''
  });

  useEffect(() => {
    if (settings) {
      setForm({
        coupleNames: settings.coupleNames || '',
        weddingDate: settings.weddingDate || '',
        heroTitle: settings.heroTitle || '',
        heroSubtitle: settings.heroSubtitle || '',
        welcomeHeading: settings.welcomeHeading || '',
        welcomeMessage: settings.welcomeMessage || '',
        footerCopyright: settings.footerCopyright || ''
      });
    }
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        admin: true,
        body: form
      });
      notify('Website settings updated!');
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm space-y-4 max-w-3xl"
    >
      <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
        Couple & Homepage Content
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
            Couple Names
          </label>
          <input
            type="text"
            value={form.coupleNames}
            onChange={(e) => setForm({ ...form, coupleNames: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
            Wedding Date & Venue
          </label>
          <input
            type="text"
            value={form.weddingDate}
            onChange={(e) => setForm({ ...form, weddingDate: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
            Hero Title
          </label>
          <input
            type="text"
            value={form.heroTitle}
            onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
            Hero Subtitle
          </label>
          <input
            type="text"
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
          Welcome Heading
        </label>
        <input
          type="text"
          value={form.welcomeHeading}
          onChange={(e) => setForm({ ...form, welcomeHeading: e.target.value })}
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
          Welcome Message
        </label>
        <textarea
          rows={4}
          value={form.welcomeMessage}
          onChange={(e) => setForm({ ...form, welcomeMessage: e.target.value })}
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase text-[#4A101F] mb-1">
          Footer Copyright Note
        </label>
        <input
          type="text"
          value={form.footerCopyright}
          onChange={(e) => setForm({ ...form, footerCopyright: e.target.value })}
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 text-sm"
        />
      </div>

      <button
        type="submit"
        className="px-6 py-3 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold cursor-pointer"
      >
        Save Website Settings
      </button>
    </form>
  );
}

/* -------------------- 10. WEDDING GUEST FEEDBACK -------------------- */
function GuestFeedbackManager({ feedbacks, onRefresh, notify }) {
  const toggleStatus = async (fb) => {
    const nextStatus = fb.status === 'reviewed' ? 'new' : 'reviewed';
    try {
      await apiRequest(`/api/admin/feedback/${fb.id}`, {
        method: 'PUT',
        admin: true,
        body: { status: nextStatus }
      });
      notify(`Marked feedback as ${nextStatus}.`);
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteFeedback = async (id) => {
    if (!window.confirm('Delete this guest feedback permanently?')) return;
    try {
      await apiRequest(`/api/admin/feedback/${id}`, { method: 'DELETE', admin: true });
      notify('Feedback deleted.');
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif-royal text-xl font-bold text-[#4A101F]">
            Wedding Guest Feedback
          </h3>
          <p className="text-sm text-[#27151A]/75 mt-1">
            Private feedback submitted by guests from the Home Page guest experience prompt.
          </p>
        </div>
        <div className="px-5 py-2.5 rounded-xl bg-[#4A101F] text-[#E7CF94] text-sm font-semibold">
          Total Feedback: {feedbacks.length}
        </div>
      </div>

      {feedbacks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#C5A15B]/45 p-12 text-center">
          <MessageSquareHeart className="w-10 h-10 text-[#C5A15B] mx-auto mb-2" />
          <p className="font-serif-royal text-2xl text-[#4A101F]">No Guest Feedback Yet</p>
          <p className="text-sm text-[#27151A]/70 mt-1">
            Guest comments submitted through the home page feedback box will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {feedbacks.map((fb) => (
            <div
              key={fb.id}
              className="bg-white rounded-2xl border border-[#C5A15B]/45 p-5 shadow-sm flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold uppercase ${
                      fb.status === 'reviewed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {fb.status || 'new'}
                  </span>
                  <span className="text-[#701C32] font-medium">
                    Submitted: {new Date(fb.submittedAt).toLocaleString()}
                  </span>
                  <span className="text-[#27151A]/45">ID: {fb.id}</span>
                </div>
                <p className="font-bengali text-base text-[#27151A] whitespace-pre-wrap leading-relaxed">
                  {fb.comment}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleStatus(fb)}
                  className="px-3 py-2 rounded-lg border border-[#C5A15B]/55 text-xs font-semibold text-[#4A101F] hover:bg-[#F7F0E8] cursor-pointer"
                >
                  {fb.status === 'reviewed' ? 'Mark New' : 'Mark Reviewed'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteFeedback(fb.id)}
                  className="p-2 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer"
                  title="Delete feedback"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
