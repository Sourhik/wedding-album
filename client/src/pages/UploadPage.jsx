import { CheckCircle2, Film, ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { GoldDivider } from '../components/Ornament';
import { uploadWithProgress } from '../lib/api';

const CATEGORIES = ['Mehendi', 'Bidhhi', 'Haldi', 'Wedding', 'Reception'];
const MAX_IMAGE_MB = 15;
const MAX_VIDEO_MB = 100;

export function UploadPage() {
  const fileInputRef = useRef(null);
  const [guestName, setGuestName] = useState('');
  const [category, setCategory] = useState('Wedding');
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const addSelectedFiles = (fileList) => {
    setError('');
    setSuccess('');
    const incoming = Array.from(fileList || []);
    const validated = [];

    for (const file of incoming) {
      const isImage = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type);
      const isVideo = ['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type);

      if (!isImage && !isVideo) {
        setError(`"${file.name}" has an unsupported format. Use JPG, PNG, WebP, MP4, WebM, or MOV.`);
        continue;
      }
      if (isImage && file.size > MAX_IMAGE_MB * 1024 * 1024) {
        setError(`"${file.name}" exceeds the ${MAX_IMAGE_MB} MB photo limit.`);
        continue;
      }
      if (isVideo && file.size > MAX_VIDEO_MB * 1024 * 1024) {
        setError(`"${file.name}" exceeds the ${MAX_VIDEO_MB} MB video limit.`);
        continue;
      }

      validated.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        isVideo,
        previewUrl: URL.createObjectURL(file)
      });
    }

    setFiles((prev) => [...prev, ...validated].slice(0, 15));
  };

  const removeFile = (id) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!guestName.trim()) {
      setError('Please enter your name so the family knows who shared these memories.');
      return;
    }
    if (files.length === 0) {
      setError('Please select at least one photo or video to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('guestName', guestName.trim());
    formData.append('category', category);
    formData.append('caption', caption.trim());
    files.forEach((item) => formData.append('files', item.file));

    setUploading(true);
    setProgress(0);
    try {
      const res = await uploadWithProgress('/api/wedding/upload', formData, setProgress);
      files.forEach((f) => URL.revokeObjectURL(f.previewUrl));
      setFiles([]);
      setCaption('');
      setSuccess(
        res.message ||
          'Thank you! Your memories have been submitted and will appear in the gallery once approved by the family.'
      );
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F0E8] text-[#27151A] pb-16">
      <div className="bg-gradient-to-b from-[#4A101F] to-[#27151A] text-[#F7F0E8] py-12 px-4 sm:px-6 lg:px-8 border-b border-[#C5A15B]/30">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs tracking-[0.28em] uppercase text-[#C5A15B]">Share the Joy</p>
          <h1 className="font-serif-royal text-3xl sm:text-5xl font-bold mt-2">
            Upload Your Wedding Memories
          </h1>
          <GoldDivider />
          <p className="text-sm sm:text-base text-[#F7F0E8]/80 max-w-2xl mx-auto">
            Captured a candid smile, dance performance, or ritual blessing? Upload your photos &
            videos here. All submissions are reviewed by the family before appearing publicly.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-[#C5A15B]/45 shadow-xl p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4A101F] mb-1.5">
                Your Name *
              </label>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Riya Chatterjee"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 bg-[#F7F0E8]/40 focus:outline-none focus:border-[#4A101F]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#4A101F] mb-1.5">
                Event Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 bg-[#F7F0E8]/40 focus:outline-none focus:border-[#4A101F]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#4A101F] mb-1.5">
              Caption or Blessing Message
            </label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a warm note or describe the moment..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5A15B]/50 bg-[#F7F0E8]/40 focus:outline-none focus:border-[#4A101F]"
            />
          </div>

          {/* Drag & Drop Upload Box */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#4A101F] mb-1.5">
              Photos or Videos (Up to 15 files) *
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                addSelectedFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition ${
                dragOver
                  ? 'border-[#4A101F] bg-[#C5A15B]/15'
                  : 'border-[#C5A15B]/65 bg-[#F7F0E8]/50 hover:bg-[#F7F0E8]'
              }`}
            >
              <UploadCloud className="w-10 h-10 text-[#701C32] mx-auto mb-3" />
              <p className="font-medium text-[#4A101F]">
                Drag & drop your photos or videos here, or{' '}
                <span className="underline font-semibold">browse files</span>
              </p>
              <p className="text-xs text-[#27151A]/65 mt-1.5">
                JPG, PNG, WebP (max 15 MB) • MP4, WebM, MOV (max 100 MB)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                onChange={(e) => {
                  addSelectedFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>
          </div>

          {/* Previews */}
          {files.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4A101F] mb-2">
                Selected Files ({files.length})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {files.map((item) => (
                  <div
                    key={item.id}
                    className="relative rounded-xl overflow-hidden border border-[#C5A15B]/45 bg-[#27151A] aspect-square group"
                  >
                    {item.isVideo ? (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#E7CF94] p-3 text-center">
                        <Film className="w-7 h-7 mb-1.5" />
                        <span className="text-[11px] line-clamp-2">{item.file.name}</span>
                      </div>
                    ) : (
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeFile(item.id)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-red-900/90 text-white hover:bg-red-700 cursor-pointer"
                      aria-label="Remove selected file"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {uploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-[#4A101F]">
                <span>Uploading wedding memories...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#4A101F]/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#701C32] to-[#C5A15B] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Submission Received!</p>
                <p className="mt-0.5">{success}</p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="w-full py-3.5 rounded-xl bg-[#4A101F] text-[#E7CF94] font-semibold tracking-wide hover:bg-[#701C32] transition disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ImagePlus className="w-5 h-5" />
            <span>{uploading ? 'Uploading...' : 'Submit Memories for Approval'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
