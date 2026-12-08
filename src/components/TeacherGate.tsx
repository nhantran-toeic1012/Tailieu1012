import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';

interface TeacherGateProps {
  expectedPin: string;
  defaultRemember: boolean;
  onUnlock: (remember: boolean) => void;
}

export function TeacherGate({
  expectedPin,
  defaultRemember,
  onUnlock,
}: TeacherGateProps) {
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [remember, setRemember] = useState(defaultRemember);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) {
      setError('Vui lòng nhập Mã PIN hoặc mật khẩu giáo viên.');
      return;
    }
    if (pinInput.trim() !== expectedPin) {
      setError('Mã PIN chưa chính xác. Vui lòng kiểm tra lại.');
      return;
    }
    setError('');
    onUnlock(remember);
  };

  return (
    <div className="min-h-screen bg-[#FFF7F7] flex flex-col">
      {/* Signature TOEIC 1012 Pastel Red Top Strip */}
      <header className="bg-[#FCE4E4] border-b-[3px] border-[#6B1D26] px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="./assets/logo-toeic-1012.png"
              alt="TOEIC 1012"
              referrerPolicy="no-referrer"
              className="h-11 w-auto object-contain shrink-0"
            />
            <span className="font-display font-extrabold text-lg tracking-tight text-[#1A1A1A] whitespace-nowrap">
              TOEIC 1012
            </span>
          </div>
          <span className="text-xs font-medium text-[#6E3B41] hidden sm:inline whitespace-nowrap">
            Cổng Quản trị Tài liệu Giảng dạy
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <section
          aria-labelledby="teacher-gate-heading"
          className="w-full max-w-md bg-white rounded-[20px] border border-[#F2C6C6] shadow-soft-red p-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1
                id="teacher-gate-heading"
                className="font-display text-xl font-bold text-[#1A1A1A] leading-tight"
              >
                Xác thực Giáo viên
              </h1>
              <p className="text-sm text-[#6E3B41] mt-0.5">
                Nhập mã PIN để truy cập kho tài liệu nội bộ
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="teacher-pin-input"
                className="block text-sm font-semibold text-[#1A1A1A] mb-2"
              >
                Mã PIN / Mật khẩu Giáo viên
              </label>
              <div className="relative">
                <input
                  id="teacher-pin-input"
                  type={showPin ? 'text' : 'password'}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Nhập mã PIN giáo viên..."
                  autoComplete="current-password"
                  autoFocus
                  className="w-full rounded-[14px] border border-[#F28482] bg-[#FFF7F7] px-4 py-3 pr-12 text-base font-mono text-[#1A1A1A] placeholder:text-[#6E3B41]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C93B4B] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? 'Ẩn mã PIN' : 'Hiện mã PIN'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-[#6E3B41] hover:text-[#C93B4B] rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C93B4B]"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && (
                <p role="alert" className="mt-2 text-sm font-medium text-[#B81D24]">
                  {error}
                </p>
              )}
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="w-4 h-4 rounded accent-[#C93B4B] cursor-pointer"
              />
              <span className="text-sm text-[#6E3B41]">
                Ghi nhớ trạng thái đăng nhập trên trình duyệt này
              </span>
            </label>

            <button
              type="submit"
              className="w-full py-3 px-6 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] active:scale-[0.99] text-white font-display font-semibold text-sm transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#C93B4B]"
            >
              Mở khóa Teacher Portal
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#FCE4E4] flex items-start gap-2.5 text-xs text-[#6E3B41]">
            <ShieldCheck className="w-4 h-4 text-[#C93B4B] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              Mã PIN mặc định cho lần truy cập đầu tiên là{' '}
              <strong className="font-mono text-[#6B1D26]">1012</strong>. Giáo viên có thể thay đổi
              bất cứ lúc nào trong mục <em>Cài đặt bảo mật</em>.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
