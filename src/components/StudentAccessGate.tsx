import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import {
  verifyStudentAccessCode,
  verifyTeacherMasterKey,
} from '../utils/portalLogic';
import { StudentCodesPanel } from './StudentCodesPanel';

interface StudentAccessGateProps {
  expectedStudentCodes: string[];
  expectedTeacherCode: string;
  defaultRemember: boolean;
  onUnlock: (remember: boolean) => void;
  onUpdateStudentCodes: (newCodes: string[]) => void;
}

export function StudentAccessGate({
  expectedStudentCodes,
  expectedTeacherCode,
  defaultRemember,
  onUnlock,
  onUpdateStudentCodes,
}: StudentAccessGateProps) {
  const [mode, setMode] = useState<'student' | 'teacher_issue'>('student');

  // Student login state
  const [studentInput, setStudentInput] = useState('');
  const [showStudentCode, setShowStudentCode] = useState(false);
  const [remember, setRemember] = useState(defaultRemember);
  const [studentError, setStudentError] = useState('');

  // Teacher code-issuing state (strictly gated behind expectedTeacherCode)
  const [teacherInput, setTeacherInput] = useState('');
  const [showTeacherCode, setShowTeacherCode] = useState(false);
  const [verifiedTeacherCode, setVerifiedTeacherCode] = useState<string | null>(null);
  const [teacherError, setTeacherError] = useState('');

  const isTeacherVerified =
    verifiedTeacherCode !== null &&
    verifyTeacherMasterKey(verifiedTeacherCode, expectedTeacherCode);

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentInput.trim()) {
      setStudentError('Vui lòng nhập mã xác thực học viên do giáo viên cấp.');
      return;
    }
    if (!verifyStudentAccessCode(studentInput, expectedStudentCodes)) {
      setStudentError('Mã xác thực học viên không chính xác. Vui lòng liên hệ giáo viên để được cấp mã.');
      return;
    }
    setStudentError('');
    onUnlock(remember);
  };

  const handleTeacherVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyTeacherMasterKey(teacherInput, expectedTeacherCode)) {
      setVerifiedTeacherCode(null);
      setTeacherError('Mã giáo viên không chính xác. Chỉ giáo viên mới có quyền cấp hoặc đổi mã xác thực.');
      return;
    }
    setVerifiedTeacherCode(teacherInput.trim());
    setTeacherInput('');
    setShowTeacherCode(false);
    setTeacherError('');
  };

  const handleBackToStudent = () => {
    setMode('student');
    setVerifiedTeacherCode(null);
    setTeacherInput('');
    setShowTeacherCode(false);
    setTeacherError('');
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
            Cổng Học liệu Trực tuyến
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {mode === 'student' ? (
          <section
            aria-labelledby="student-gate-heading"
            className="w-full max-w-md bg-white rounded-[20px] border border-[#F2C6C6] shadow-soft-red p-7 sm:p-8"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
                <KeyRound className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h1
                  id="student-gate-heading"
                  className="font-display text-xl font-bold text-[#1A1A1A] leading-tight"
                >
                  Xác thực Học viên
                </h1>
                <p className="text-sm text-[#6E3B41] mt-0.5">
                  Nhập mã xác thực do giáo viên cấp để vào kho tài liệu
                </p>
              </div>
            </div>

            <form onSubmit={handleStudentSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="student-access-code-input"
                  className="block text-sm font-semibold text-[#1A1A1A] mb-2"
                >
                  Mã xác thực Học viên
                </label>
                <div className="relative">
                  <input
                    id="student-access-code-input"
                    type={showStudentCode ? 'text' : 'password'}
                    value={studentInput}
                    onChange={(e) => {
                      setStudentInput(e.target.value);
                      if (studentError) setStudentError('');
                    }}
                    placeholder="Nhập mã xác thực từ giáo viên..."
                    autoComplete="one-time-code"
                    autoFocus
                    className="w-full rounded-[14px] border border-[#F28482] bg-[#FFF7F7] px-4 py-3 pr-12 text-base font-mono text-[#1A1A1A] placeholder:font-sans placeholder:text-sm placeholder:text-[#6E3B41]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C93B4B] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStudentCode((v) => !v)}
                    aria-label={showStudentCode ? 'Ẩn mã xác thực' : 'Hiện mã xác thực'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-[#6E3B41] hover:text-[#C93B4B] rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C93B4B] cursor-pointer"
                  >
                    {showStudentCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {studentError && (
                  <p role="alert" className="mt-2 text-sm font-medium text-[#B81D24]">
                    {studentError}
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
                  Ghi nhớ trạng thái xác thực trên trình duyệt này
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-3 px-6 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] active:scale-[0.99] text-white font-display font-semibold text-sm transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#C93B4B]"
              >
                Truy cập kho tài liệu
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#FCE4E4] space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-[#6E3B41]">
                <ShieldCheck className="w-4 h-4 text-[#C93B4B] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  Mã xác thực học viên được cấp và thay đổi bởi giáo viên phụ trách lớp TOEIC 1012.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMode('teacher_issue');
                  setStudentError('');
                }}
                className="w-full py-2.5 px-4 rounded-full bg-[#FFF7F7] hover:bg-[#FCE4E4] border border-[#F2C6C6] text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
              >
                Giáo viên cấp / tạo nhiều mã xác thực
              </button>
            </div>
          </section>
        ) : (
          <section
            aria-labelledby="teacher-issue-heading"
            className={`w-full bg-white rounded-[20px] border border-[#F2C6C6] shadow-soft-red p-7 sm:p-8 space-y-5 transition-all ${
              isTeacherVerified ? 'max-w-lg' : 'max-w-md'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleBackToStudent}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E3B41] hover:text-[#C93B4B] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Quay lại cổng Học viên</span>
              </button>
              <span className="text-[11px] font-semibold text-[#C93B4B] bg-[#FCE4E4] px-2.5 py-1 rounded-full">
                Khu vực Giáo viên
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
                <Lock className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h1
                  id="teacher-issue-heading"
                  className="font-display text-lg font-bold text-[#1A1A1A] leading-tight"
                >
                  Cấp & Tạo nhiều mã Học viên
                </h1>
                <p className="text-xs text-[#6E3B41] mt-0.5">
                  Chỉ thực hiện được khi nhập đúng Mã Giáo viên
                </p>
              </div>
            </div>

            {!isTeacherVerified ? (
              <form onSubmit={handleTeacherVerifySubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="gate-teacher-code-input"
                    className="block text-sm font-semibold text-[#1A1A1A] mb-2"
                  >
                    Mã Giáo viên
                  </label>
                  <div className="relative">
                    <input
                      id="gate-teacher-code-input"
                      type={showTeacherCode ? 'text' : 'password'}
                      value={teacherInput}
                      onChange={(e) => {
                        setTeacherInput(e.target.value);
                        if (teacherError) setTeacherError('');
                      }}
                      placeholder="Nhập mã giáo viên để mở quyền cấp mã..."
                      autoFocus
                      className="w-full rounded-[14px] border border-[#F28482] bg-[#FFF7F7] px-4 py-3 pr-12 text-base font-mono text-[#1A1A1A] placeholder:font-sans placeholder:text-sm placeholder:text-[#6E3B41]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTeacherCode((v) => !v)}
                      aria-label={showTeacherCode ? 'Ẩn mã giáo viên' : 'Hiện mã giáo viên'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-[#6E3B41] hover:text-[#C93B4B] cursor-pointer"
                    >
                      {showTeacherCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {teacherError && (
                    <p role="alert" className="mt-2 text-xs font-semibold text-[#B81D24]">
                      {teacherError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Unlock className="w-4 h-4" aria-hidden="true" />
                  <span>Xác thực Mã Giáo viên</span>
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <StudentCodesPanel
                  codes={expectedStudentCodes}
                  verifiedTeacherCode={verifiedTeacherCode ?? ''}
                  expectedTeacherCode={expectedTeacherCode}
                  onUpdateCodes={onUpdateStudentCodes}
                  onAuthInvalid={() => setVerifiedTeacherCode(null)}
                  compact
                />

                <button
                  type="button"
                  onClick={handleBackToStudent}
                  className="w-full py-2.5 px-5 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] hover:bg-[#FCE4E4] text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
                >
                  Xong · Quay lại màn hình Học viên
                </button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
