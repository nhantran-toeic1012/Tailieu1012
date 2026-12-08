import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Unlock,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, FolderItem, MaterialItem } from '../types/portal';
import { storageService } from '../services/storageService';
import { getGoogleAccessToken } from '../services/googleAuthService';
import { downloadDriveFileBlob, DriveAuthExpiredError } from '../services/googleDriveService';
import {
  detectExternalPlatform,
  formatBytes,
  formatDateVi,
  getYouTubeEmbedUrl,
  verifyFileAccessKey,
} from '../utils/portalLogic';
import { FormatIcon, getExtensionLabel } from './FormatIcon';
import { PdfCanvasViewer } from './PdfCanvasViewer';
import { GoogleSignInButton } from './GoogleSignInButton';

interface PreviewModalProps {
  material: MaterialItem | null;
  folder: FolderItem | null;
  googleConnected: boolean;
  onGoogleSignIn: () => Promise<void>;
  onDriveAuthExpired: () => void;
  onClose: () => void;
  downloadsLocked: boolean;
  onDownload: (material: MaterialItem) => void;
  onGoToKeySection: () => void;
}

const PLAYBACK_RATES = [0.75, 1.0, 1.25, 1.5] as const;

export function PreviewModal({
  material,
  folder,
  googleConnected,
  onGoogleSignIn,
  onDriveAuthExpired,
  onClose,
  downloadsLocked,
  onDownload,
  onGoToKeySection,
}: PreviewModalProps) {
  const [rawBlob, setRawBlob] = useState<Blob | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [missingBlob, setMissingBlob] = useState(false);
  const [needsDriveSignIn, setNeedsDriveSignIn] = useState(false);
  const [driveLoadError, setDriveLoadError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [copiedSource, setCopiedSource] = useState(false);

  // Per-file key unlock state
  const [fileUnlocked, setFileUnlocked] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [keyError, setKeyError] = useState('');

  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const hasAccessKey = Boolean(material?.accessKey && material.accessKey.trim().length > 0);

  // Reset unlock state whenever material or its accessKey changes
  useEffect(() => {
    if (!material) return;
    const locked = Boolean(material.accessKey && material.accessKey.trim().length > 0);
    setFileUnlocked(!locked);
    setKeyInput('');
    setShowKeyInput(false);
    setKeyError('');
    setPlaybackRate(1.0);
    setIsFullscreen(material.format === 'html' || material.format === 'pdf');
  }, [material?.uid, material?.accessKey]);

  // Only load Blob from IndexedDB or Google Drive once the file key is unlocked
  useEffect(() => {
    if (!material || !fileUnlocked) {
      setRawBlob(null);
      setBlobUrl(null);
      setTextContent(null);
      setMissingBlob(false);
      setNeedsDriveSignIn(false);
      setDriveLoadError(null);
      return;
    }

    let active = true;
    let createdUrl: string | null = null;

    setRawBlob(null);
    setBlobUrl(null);
    setTextContent(null);
    setMissingBlob(false);
    setNeedsDriveSignIn(false);
    setDriveLoadError(null);

    if (material.sourceKind === 'blob') {
      setLoading(true);
      storageService
        .getFileBlob(material.uid)
        .then(async (blob) => {
          if (!active) return;
          if (!blob) {
            setMissingBlob(true);
            return;
          }
          setRawBlob(blob);
          createdUrl = URL.createObjectURL(blob);
          setBlobUrl(createdUrl);

          if (material.extension === 'tex') {
            const raw = await blob.text();
            if (active) setTextContent(raw);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (material.sourceKind === 'drive' && material.driveFileId) {
      const token = getGoogleAccessToken();
      if (!token) {
        setNeedsDriveSignIn(true);
        setLoading(false);
      } else {
        setLoading(true);
        downloadDriveFileBlob(token, material.driveFileId)
          .then(async (blob) => {
            if (!active) return;
            const typedBlob =
              blob.type || !material.mimeType
                ? blob
                : new Blob([blob], { type: material.mimeType });
            setRawBlob(typedBlob);
            createdUrl = URL.createObjectURL(typedBlob);
            setBlobUrl(createdUrl);

            if (material.extension === 'tex') {
              const raw = await typedBlob.text();
              if (active) setTextContent(raw);
            }
          })
          .catch((err) => {
            if (!active) return;
            if (err instanceof DriveAuthExpiredError) {
              setNeedsDriveSignIn(true);
              onDriveAuthExpired();
            } else {
              setDriveLoadError(
                err instanceof Error
                  ? err.message
                  : 'Không thể tải tệp từ Google Drive. Vui lòng thử lại.',
              );
            }
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      }
    }

    return () => {
      active = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      }
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.removeAttribute('src');
        videoRef.current.load();
      }
      if (createdUrl) {
        const urlToRevoke = createdUrl;
        setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1000);
      }
    };
  }, [material, fileUnlocked, googleConnected, onDriveAuthExpired]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, blobUrl]);

  if (!material) return null;

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) {
      setKeyError('Vui lòng nhập mã Key của tài liệu này.');
      return;
    }
    if (!verifyFileAccessKey(keyInput, material.accessKey)) {
      setKeyError('Mã Key tài liệu không chính xác. Vui lòng kiểm tra lại với Giáo viên.');
      return;
    }
    setKeyError('');
    setFileUnlocked(true);
  };

  const seekMedia = (deltaSeconds: number) => {
    const el = audioRef.current ?? videoRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + deltaSeconds));
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSource(true);
      setTimeout(() => setCopiedSource(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const youtubeEmbed =
    material.sourceKind === 'link' && material.externalUrl
      ? getYouTubeEmbedUrl(material.externalUrl)
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1A1A1A]/60 backdrop-blur-[2px]"
    >
      <div
        className={`bg-white border border-[#F2C6C6] shadow-2xl flex flex-col overflow-hidden transition-all ${
          isFullscreen
            ? 'w-full h-full rounded-[12px]'
            : 'w-full max-w-5xl h-[86vh] rounded-[20px]'
        }`}
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 bg-[#FCE4E4] border-b-[3px] border-[#6B1D26] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-white text-[#C93B4B] border border-[#F28482] shrink-0">
              {material.id}
            </span>
            <div className="min-w-0">
              <h2
                id="preview-modal-title"
                className="font-display text-sm sm:text-base font-bold text-[#1A1A1A] truncate"
              >
                {material.title}
              </h2>
              <p className="text-xs text-[#6E3B41] truncate">
                {folder?.name ?? 'Chưa phân loại'} · {getExtensionLabel(material.extension)} ·{' '}
                {CATEGORY_LABELS[material.category]}
                {hasAccessKey ? (fileUnlocked ? ' · Đã mở khóa' : ' · Đang khóa bằng Key') : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {fileUnlocked && (material.sourceKind === 'blob' || material.sourceKind === 'drive') ? (
              downloadsLocked ? (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Chức năng tải tài liệu xuống hiện đang bị khóa"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/75 border border-[#F2C6C6] text-[#6E3B41]/75 font-semibold text-xs cursor-not-allowed whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5 text-[#B81D24]" aria-hidden="true" />
                  <span className="hidden sm:inline">Đã khóa tải xuống</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onDownload(material)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#F28482] hover:bg-[#FFF7F7] text-[#6B1D26] font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Tải file gốc</span>
                </button>
              )
            ) : fileUnlocked && material.externalUrl ? (
              <a
                href={material.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#F28482] hover:bg-[#FFF7F7] text-[#6B1D26] font-semibold text-xs whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Mở trang gốc</span>
              </a>
            ) : null}

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              aria-label={isFullscreen ? 'Thu nhỏ khung xem trước' : 'Phóng to toàn màn hình'}
              className="p-2 rounded-full text-[#6B1D26] hover:bg-white/70 transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng xem trước"
              className="p-2 rounded-full text-[#6B1D26] hover:bg-white/70 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Preview Stage */}
        <div className="flex-1 overflow-auto bg-[#FFF7F7] flex flex-col">
          {!fileUnlocked ? (
            /* Per-File Key Unlock Screen */
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="w-full max-w-md bg-white rounded-[20px] border border-[#F2C6C6] shadow-soft-red p-7 space-y-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
                    <Lock className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-[#1A1A1A]">
                      Tài liệu được khóa bằng Key
                    </h3>
                    <p className="text-xs text-[#6E3B41] mt-0.5">
                      Nhập mã Key riêng của tệp <strong className="font-mono">{material.id}</strong> để mở xem
                    </p>
                  </div>
                </div>

                <form onSubmit={handleUnlockSubmit} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="preview-file-key-input"
                      className="block text-xs font-bold text-[#1A1A1A] mb-1.5"
                    >
                      Mã Key mở khóa tài liệu {material.id}
                    </label>
                    <div className="relative">
                      <input
                        id="preview-file-key-input"
                        type={showKeyInput ? 'text' : 'password'}
                        value={keyInput}
                        onChange={(e) => {
                          setKeyInput(e.target.value);
                          if (keyError) setKeyError('');
                        }}
                        placeholder="Nhập mã Key do giáo viên cấp..."
                        autoFocus
                        className="w-full rounded-[14px] border border-[#F28482] bg-[#FFF7F7] focus:bg-white px-4 py-3 pr-11 text-sm font-mono font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKeyInput((v) => !v)}
                        aria-label={showKeyInput ? 'Ẩn mã key' : 'Hiện mã key'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#6E3B41] hover:text-[#C93B4B] cursor-pointer"
                      >
                        {showKeyInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {keyError && (
                      <p role="alert" className="mt-2 text-xs font-semibold text-[#B81D24]">
                        {keyError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-sm transition-colors cursor-pointer"
                  >
                    <Unlock className="w-4 h-4" aria-hidden="true" />
                    <span>Mở khóa & Xem tài liệu</span>
                  </button>
                </form>

                <div className="pt-4 border-t border-[#FCE4E4] flex items-center justify-between gap-2 text-xs text-[#6E3B41]">
                  <span>Giáo viên cần xem hoặc đổi mã Key?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToKeySection();
                    }}
                    className="font-semibold text-[#C93B4B] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Tới mục Quản lý mã Key
                  </button>
                </div>
              </div>
            </div>
          ) : loading ? (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#6E3B41]">
              {material.sourceKind === 'drive'
                ? 'Đang tải tệp từ Google Drive...'
                : 'Đang tải dữ liệu từ IndexedDB...'}
            </div>
          ) : needsDriveSignIn ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center">
                <Cloud className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-md">
                <p className="font-display font-bold text-base text-[#1A1A1A]">
                  Tệp này đang được lưu trên Google Drive
                </p>
                <p className="text-xs sm:text-sm text-[#6E3B41]">
                  Đăng nhập tài khoản Google để xem trước trực tiếp nội dung tệp này ngay trong
                  cổng giảng dạy.
                </p>
              </div>
              <GoogleSignInButton onClick={onGoogleSignIn} />
            </div>
          ) : driveLoadError ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <p className="font-display font-bold text-base text-[#B81D24]">
                Không thể tải tệp từ Google Drive
              </p>
              <p className="text-sm text-[#6E3B41] max-w-md">{driveLoadError}</p>
            </div>
          ) : missingBlob ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <p className="font-display font-bold text-base text-[#1A1A1A]">
                Không tìm thấy tệp gốc trong trình duyệt này
              </p>
              <p className="text-sm text-[#6E3B41] mt-1 max-w-md">
                Nếu bạn vừa khôi phục danh mục từ file sao lưu JSON trên máy khác, hãy tải lại tệp gốc
                hoặc đính kèm đường link để xem trước trực tiếp.
              </p>
            </div>
          ) : material.format === 'html' && blobUrl ? (
            <iframe
              src={blobUrl}
              title={material.title}
              sandbox="allow-scripts allow-forms allow-modals"
              className="w-full h-full flex-1 bg-white border-0"
            />
          ) : material.format === 'pdf' && rawBlob ? (
            <PdfCanvasViewer
              blob={rawBlob}
              title={material.title}
              downloadsLocked={downloadsLocked}
            />
          ) : material.format === 'audio' && blobUrl ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="w-full max-w-xl bg-white rounded-[20px] border border-[#F2D2D2] shadow-soft-red p-7 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
                    <FormatIcon format="audio" extension={material.extension} className="w-7 h-7" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-[#C93B4B]">{material.id}</p>
                    <h3 className="font-display text-lg font-bold text-[#1A1A1A] truncate">
                      {material.title}
                    </h3>
                    <p className="text-xs text-[#6E3B41] mt-0.5">
                      {material.fileName} · {formatBytes(material.fileSize)}
                    </p>
                  </div>
                </div>

                <audio
                  ref={audioRef}
                  controls
                  controlsList={downloadsLocked ? 'nodownload' : undefined}
                  onContextMenu={(e) => {
                    if (downloadsLocked) e.preventDefault();
                  }}
                  src={blobUrl}
                  className="w-full"
                />

                {/* Speed & Seek Controls */}
                <div className="pt-4 border-t border-[#FCE4E4] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5" role="group" aria-label="Tốc độ phát Audio">
                    <span className="text-xs font-semibold text-[#6E3B41] mr-1">Tốc độ:</span>
                    {PLAYBACK_RATES.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        aria-pressed={playbackRate === rate}
                        className={`px-3 py-1.5 rounded-full font-mono text-xs font-semibold transition-colors cursor-pointer ${
                          playbackRate === rate
                            ? 'bg-[#C93B4B] text-white'
                            : 'bg-[#FFF7F7] text-[#6B1D26] border border-[#F2C6C6] hover:border-[#F28482]'
                        }`}
                      >
                        {rate.toFixed(2).replace(/0$/, '')}x
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => seekMedia(-5)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] hover:border-[#F28482] text-xs font-semibold text-[#6B1D26] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>-5s</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => seekMedia(5)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] hover:border-[#F28482] text-xs font-semibold text-[#6B1D26] cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>+5s</span>
                    </button>
                  </div>
                </div>

                {material.notes && (
                  <p className="text-xs text-[#6E3B41] bg-[#FFF7F7] rounded-xl p-3 border border-[#FCE4E4]">
                    Ghi chú GV: {material.notes}
                  </p>
                )}
              </div>
            </div>
          ) : material.format === 'video' && blobUrl ? (
            <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 gap-4">
              <video
                ref={videoRef}
                controls
                controlsList={downloadsLocked ? 'nodownload' : undefined}
                disablePictureInPicture={downloadsLocked}
                onContextMenu={(e) => {
                  if (downloadsLocked) e.preventDefault();
                }}
                src={blobUrl}
                className="w-full max-w-4xl max-h-[64vh] rounded-[16px] bg-black shadow-lg"
              />
              <div className="flex flex-wrap items-center justify-center gap-2 bg-white px-4 py-2.5 rounded-full border border-[#F2D2D2]">
                <span className="text-xs font-semibold text-[#6E3B41] mr-1">Tốc độ phát:</span>
                {PLAYBACK_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    aria-pressed={playbackRate === rate}
                    className={`px-3 py-1 rounded-full font-mono text-xs font-semibold transition-colors cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-[#C93B4B] text-white'
                        : 'bg-[#FFF7F7] text-[#6B1D26] border border-[#F2C6C6]'
                    }`}
                  >
                    {rate.toFixed(2).replace(/0$/, '')}x
                  </button>
                ))}
              </div>
            </div>
          ) : material.sourceKind === 'link' && material.externalUrl ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6">
              {youtubeEmbed ? (
                <div className="w-full max-w-4xl aspect-video rounded-[16px] overflow-hidden shadow-lg bg-black">
                  <iframe
                    src={youtubeEmbed}
                    title={material.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="w-full max-w-xl bg-white rounded-[20px] border border-[#F2D2D2] shadow-soft-red p-7 space-y-5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] text-[#166534] flex items-center justify-center shrink-0">
                      <FormatIcon format="link" extension="url" className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#6E3B41]">
                        {detectExternalPlatform(material.externalUrl)}
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#1A1A1A]">
                        {material.title}
                      </h3>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-[14px] bg-[#FFF7F7] border border-[#FCE4E4] font-mono text-xs text-[#6B1D26] break-all">
                    {material.externalUrl}
                  </div>

                  {material.notes && (
                    <p className="text-sm text-[#6E3B41] leading-relaxed">{material.notes}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <a
                      href={material.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-xs transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      <span>Mở liên kết trong tab mới</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyText(material.externalUrl ?? '')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4] text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
                    >
                      {copiedSource ? (
                        <Check className="w-4 h-4 text-[#15803D]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      <span>{copiedSource ? 'Đã sao chép' : 'Sao chép đường link'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* .docx / .xlsx / .tex Info & Source Preview */
            <div className="flex-1 p-6 max-w-4xl w-full mx-auto space-y-5">
              <div className="bg-white rounded-[20px] border border-[#F2D2D2] shadow-soft-red p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FCE4E4] text-[#6B1D26] flex items-center justify-center shrink-0">
                    <FormatIcon
                      format={material.format}
                      extension={material.extension}
                      className="w-6 h-6"
                    />
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold text-[#C93B4B]">
                      {material.id} · {getExtensionLabel(material.extension)}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#1A1A1A] mt-0.5">
                      {material.fileName ?? material.title}
                    </h3>
                    <p className="text-xs text-[#6E3B41] mt-0.5">
                      Dung lượng: {formatBytes(material.fileSize)} · Cập nhật: {formatDateVi(material.updatedAt)}
                    </p>
                  </div>
                </div>
                {downloadsLocked ? (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Chức năng tải tài liệu xuống hiện đang bị khóa"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] text-[#6E3B41]/75 font-display font-semibold text-xs cursor-not-allowed shrink-0"
                  >
                    <Lock className="w-4 h-4 text-[#B81D24]" aria-hidden="true" />
                    <span>Đã khóa tải xuống</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDownload(material)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-xs transition-colors cursor-pointer shrink-0"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Tải file gốc về máy</span>
                  </button>
                )}
              </div>

              {material.notes && (
                <div className="bg-white rounded-[16px] border border-[#F2D2D2] p-4 text-sm text-[#6E3B41]">
                  <strong className="text-[#1A1A1A]">Ghi chú giáo viên:</strong> {material.notes}
                </div>
              )}

              {textContent !== null ? (
                <div className="bg-white rounded-[20px] border border-[#F2D2D2] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#FFF7F7] border-b border-[#FCE4E4] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#6B1D26]">
                      Nội dung nguồn LaTeX ({material.fileName})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(textContent)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#F2C6C6] text-xs font-semibold text-[#6B1D26] hover:bg-[#FCE4E4] cursor-pointer"
                    >
                      {copiedSource ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedSource ? 'Đã sao chép' : 'Sao chép mã'}</span>
                    </button>
                  </div>
                  <pre className="p-4 text-xs font-mono text-[#1A1A1A] overflow-x-auto leading-relaxed whitespace-pre-wrap">
                    {textContent}
                  </pre>
                </div>
              ) : (
                <div className="bg-white rounded-[20px] border border-[#F2D2D2] p-6 text-sm text-[#6E3B41]">
                  Định dạng <strong className="font-mono text-[#1A1A1A]">{getExtensionLabel(material.extension)}</strong>{' '}
                  không hỗ trợ hiển thị trực tiếp trên trình duyệt.{' '}
                  {downloadsLocked
                    ? 'Chức năng tải file gốc về máy hiện đang được khóa để bảo vệ bản quyền tài liệu.'
                    : 'Hãy nhấn nút Tải file gốc về máy để mở bằng Microsoft Word / Excel.'}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
