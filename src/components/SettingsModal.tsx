import React, { useEffect, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Lock,
  Shield,
  Unlock,
  X,
} from 'lucide-react';
import { TeacherSettings } from '../types/portal';
import { verifyTeacherMasterKey } from '../utils/portalLogic';
import { StudentCodesPanel } from './StudentCodesPanel';

interface SettingsModalProps {
  open: boolean;
  settings: TeacherSettings;
  onClose: () => void;
  onSaveSettings: (updated: TeacherSettings) => void;
}

export function SettingsModal({
  open,
  settings,
  onClose,
  onSaveSettings,
}: SettingsModalProps) {
  const [teacherAuthInput, setTeacherAuthInput] = useState('');
  const [showTeacherAuth, setShowTeacherAuth] = useState(false);
  const [verifiedTeacherPin, setVerifiedTeacherPin] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState('');

  const [studentAccessCodes, setStudentAccessCodes] = useState<string[]>(
    settings.studentAccessCodes,
  );
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [rememberSession, setRememberSession] = useState(settings.rememberSession);
  const [lockDownloads, setLockDownloads] = useState(settings.lockDownloads);
  const [defaultExportBaseUrl, setDefaultExportBaseUrl] = useState(
    settings.defaultExportBaseUrl,
  );
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const isTeacherVerified =
    verifiedTeacherPin !== null &&
    verifyTeacherMasterKey(verifiedTeacherPin, settings.pin);

  useEffect(() => {
    if (!open) return;
    setTeacherAuthInput('');
    setShowTeacherAuth(false);
    setVerifiedTeacherPin(null);
    setVerifyError('');
    setStudentAccessCodes(settings.studentAccessCodes);
    setNewPin('');
    setConfirmPin('');
    setRememberSession(settings.rememberSession);
    setLockDownloads(settings.lockDownloads);
    setDefaultExportBaseUrl(settings.defaultExportBaseUrl);
    setError('');
    setSavedNotice(false);
  }, [open, settings]);

  if (!open) return null;

  const handleVerifyTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyTeacherMasterKey(teacherAuthInput, settings.pin)) {
      setVerifiedTeacherPin(null);
      setVerifyError(
        'Mã giáo viên không chính xác. Chỉ giáo viên mới có quyền cấp, đổi mã xác thực và thay đổi bảo mật.',
      );
      return;
    }
    setVerifiedTeacherPin(teacherAuthInput.trim());
    setTeacherAuthInput('');
    setShowTeacherAuth(false);
    setVerifyError('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const codesChanged =
      JSON.stringify(studentAccessCodes) !== JSON.stringify(settings.studentAccessCodes);
    const wantsPinChange = Boolean(newPin.trim() || confirmPin.trim());
    const securityChanged =
      codesChanged || wantsPinChange || lockDownloads !== settings.lockDownloads;

    if (securityChanged && !isTeacherVerified) {
      setError('Vui lòng xác thực Mã Giáo viên trước khi cấp, đổi mã hoặc thay đổi cài đặt bảo mật.');
      return;
    }

    let nextPin = settings.pin;
    if (wantsPinChange) {
      if (newPin.trim().length < 4) {
        setError('Mã Giáo viên mới cần có ít nhất 4 ký tự.');
        return;
      }
      if (newPin.trim() !== confirmPin.trim()) {
        setError('Xác nhận Mã Giáo viên mới không khớp.');
        return;
      }
      nextPin = newPin.trim();
    }

    onSaveSettings({
      pin: nextPin,
      studentAccessCodes: isTeacherVerified
        ? studentAccessCodes
        : settings.studentAccessCodes,
      rememberSession,
      defaultExportBaseUrl:
        defaultExportBaseUrl.trim() || 'https://toeic1012.github.io/materials',
      lockDownloads: isTeacherVerified ? lockDownloads : settings.lockDownloads,
    });
    setNewPin('');
    setConfirmPin('');
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 900);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A1A1A]/45 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg bg-white rounded-[20px] border border-[#F2C6C6] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-[#FCE4E4] border-b-[3px] border-[#6B1D26] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#C93B4B]" aria-hidden="true" />
            <h2 id="settings-modal-title" className="font-display text-base font-bold text-[#1A1A1A]">
              Cài đặt bảo mật & Cấp mã
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="p-1.5 rounded-full text-[#6B1D26] hover:bg-white/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Teacher Authentication Gate inside Settings */}
          {!isTeacherVerified ? (
            <form
              onSubmit={handleVerifyTeacher}
              className="p-4 rounded-[16px] bg-[#FFF7F7] border-2 border-[#F28482] space-y-3"
              noValidate
            >
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#C93B4B] shrink-0" aria-hidden="true" />
                <p className="text-xs font-bold text-[#6B1D26]">
                  Xác thực Mã Giáo viên để cấp / tạo nhiều mã
                </p>
              </div>
              <p className="text-xs text-[#6E3B41] leading-relaxed">
                Danh sách mã xác thực học viên đang được ẩn. Nhập <strong>Mã Giáo viên</strong> để
                xem, tạo hàng loạt mã mới hoặc thay đổi bảo mật.
              </p>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    id="settings-teacher-auth"
                    type={showTeacherAuth ? 'text' : 'password'}
                    value={teacherAuthInput}
                    onChange={(e) => {
                      setTeacherAuthInput(e.target.value);
                      if (verifyError) setVerifyError('');
                    }}
                    placeholder="Nhập Mã Giáo viên..."
                    className="w-full rounded-xl border border-[#F2C6C6] bg-white px-3 py-2 pr-9 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowTeacherAuth((v) => !v)}
                    aria-label={showTeacherAuth ? 'Ẩn mã giáo viên' : 'Hiện mã giáo viên'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E3B41] hover:text-[#C93B4B] cursor-pointer"
                  >
                    {showTeacherAuth ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mở khóa</span>
                </button>
              </div>

              {verifyError && (
                <p role="alert" className="text-xs font-semibold text-[#B81D24]">
                  {verifyError}
                </p>
              )}
            </form>
          ) : (
            <div className="p-3.5 rounded-[14px] bg-[#DCFCE7] border border-[#86EFAC] flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#14532D]">
                Đã xác thực quyền Giáo viên
              </span>
              <button
                type="button"
                onClick={() => {
                  setVerifiedTeacherPin(null);
                  setStudentAccessCodes(settings.studentAccessCodes);
                  setNewPin('');
                  setConfirmPin('');
                  setLockDownloads(settings.lockDownloads);
                }}
                className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
              >
                Khóa lại
              </button>
            </div>
          )}

          {/* Student Access Codes Section */}
          <div className="p-4 rounded-[16px] bg-white border border-[#F2D2D2] space-y-3">
            <p className="text-xs font-bold text-[#6B1D26]">
              Mã xác thực Học viên (Cổng vào Web)
            </p>
            {!isTeacherVerified ? (
              <div className="flex items-center gap-2 rounded-xl border border-[#F2C6C6] bg-[#FFF7F7] px-3 py-2.5 text-xs font-mono text-[#6E3B41]">
                <Lock className="w-3.5 h-3.5 text-[#C93B4B]" aria-hidden="true" />
                <span>•••••••• (Chỉ xem / cấp nhiều mã khi có Mã Giáo viên)</span>
              </div>
            ) : (
              <StudentCodesPanel
                codes={studentAccessCodes}
                verifiedTeacherCode={verifiedTeacherPin ?? ''}
                expectedTeacherCode={settings.pin}
                onUpdateCodes={setStudentAccessCodes}
                onAuthInvalid={() => setVerifiedTeacherPin(null)}
                compact
              />
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Change Teacher Code (only when Teacher verified) */}
            {isTeacherVerified && (
              <div className="p-4 rounded-[16px] bg-[#FFF7F7] border border-[#F2D2D2] space-y-3">
                <p className="text-xs font-bold text-[#6B1D26]">Đổi Mã Giáo viên</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pin-new" className="block text-xs font-medium text-[#6E3B41] mb-1">
                      Mã GV mới
                    </label>
                    <input
                      id="pin-new"
                      type="password"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      placeholder="Bỏ trống nếu giữ nguyên"
                      className="w-full rounded-xl border border-[#F2C6C6] bg-white px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                    />
                  </div>
                  <div>
                    <label htmlFor="pin-confirm" className="block text-xs font-medium text-[#6E3B41] mb-1">
                      Xác nhận Mã GV
                    </label>
                    <input
                      id="pin-confirm"
                      type="password"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      placeholder="Nhập lại mã mới"
                      className="w-full rounded-xl border border-[#F2C6C6] bg-white px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="settings-base-url"
                className="block text-xs font-semibold text-[#1A1A1A] mb-1.5"
              >
                URL gốc mặc định khi xuất MATERIALS_DATA
              </label>
              <input
                id="settings-base-url"
                type="text"
                value={defaultExportBaseUrl}
                onChange={(e) => setDefaultExportBaseUrl(e.target.value)}
                className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2 text-xs font-mono text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
              />
            </div>

            {isTeacherVerified && (
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={lockDownloads}
                  onChange={(e) => setLockDownloads(e.target.checked)}
                  className="w-4 h-4 accent-[#C93B4B] cursor-pointer"
                />
                <span className="text-xs font-medium text-[#1A1A1A]">
                  Khóa chức năng tải tài liệu xuống (Chỉ cho phép xem trực tiếp)
                </span>
              </label>
            )}

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(e) => setRememberSession(e.target.checked)}
                className="w-4 h-4 accent-[#C93B4B] cursor-pointer"
              />
              <span className="text-xs text-[#6E3B41]">
                Mặc định ghi nhớ trạng thái xác thực trên trình duyệt này
              </span>
            </label>

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#B81D24]">
                {error}
              </p>
            )}

            {savedNotice && (
              <p
                role="status"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]"
              >
                <Check className="w-4 h-4" />
                Đã lưu cài đặt thành công!
              </p>
            )}

            <div className="pt-3 border-t border-[#FCE4E4] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] text-[#6E3B41] font-semibold text-xs cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-xs cursor-pointer"
              >
                Lưu cài đặt
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
