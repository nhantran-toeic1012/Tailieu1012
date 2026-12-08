import React, { useState } from 'react';
import {
  Check,
  Copy,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  generateBatchStudentCodes,
  parseBatchStudentCodesInput,
  validateBatchStudentCodeIssue,
} from '../utils/portalLogic';

interface StudentCodesPanelProps {
  codes: string[];
  verifiedTeacherCode: string;
  expectedTeacherCode: string;
  onUpdateCodes: (nextCodes: string[]) => void;
  onAuthInvalid?: () => void;
  compact?: boolean;
}

const QUICK_QUANTITIES = [3, 5, 10, 20] as const;

export function StudentCodesPanel({
  codes,
  verifiedTeacherCode,
  expectedTeacherCode,
  onUpdateCodes,
  onAuthInvalid,
  compact = false,
}: StudentCodesPanelProps) {
  const [batchCount, setBatchCount] = useState<number>(5);
  const [prefix, setPrefix] = useState('HV');
  const [manualInput, setManualInput] = useState('');
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, value: string, msg?: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      if (msg) setStatusMsg(msg);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleGenerateBatch = () => {
    const newBatch = generateBatchStudentCodes(batchCount, codes, prefix);
    const validation = validateBatchStudentCodeIssue({
      teacherCodeInput: verifiedTeacherCode,
      expectedTeacherCode,
      codesToAdd: newBatch,
    });
    if (!validation.valid) {
      if (validation.errors.teacherCode) {
        onAuthInvalid?.();
        return;
      }
      setError(validation.errors.codes ?? 'Không thể tạo mã xác thực.');
      return;
    }

    const nextCodes = [...codes, ...newBatch];
    onUpdateCodes(nextCodes);
    setError('');
    setStatusMsg(`Đã tạo và cấp thêm ${newBatch.length} mã học viên mới.`);
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseBatchStudentCodesInput(manualInput);
    const validation = validateBatchStudentCodeIssue({
      teacherCodeInput: verifiedTeacherCode,
      expectedTeacherCode,
      codesToAdd: parsed,
    });

    if (!validation.valid) {
      if (validation.errors.teacherCode) {
        onAuthInvalid?.();
        return;
      }
      setError(validation.errors.codes ?? 'Mã nhập vào chưa hợp lệ.');
      return;
    }

    const existingSet = new Set(codes.map((c) => c.trim()));
    const fresh = parsed.filter((c) => !existingSet.has(c));
    if (fresh.length === 0) {
      setError('Các mã này đã có sẵn trong danh sách đang hoạt động.');
      return;
    }

    onUpdateCodes([...codes, ...fresh]);
    setManualInput('');
    setError('');
    setStatusMsg(`Đã thêm ${fresh.length} mã học viên vào danh sách.`);
  };

  const handleRemoveCode = (targetCode: string) => {
    const validation = validateBatchStudentCodeIssue({
      teacherCodeInput: verifiedTeacherCode,
      expectedTeacherCode,
      codesToAdd: ['VALID_AUTH_CHECK'],
    });
    if (!validation.valid && validation.errors.teacherCode) {
      onAuthInvalid?.();
      return;
    }
    onUpdateCodes(codes.filter((c) => c !== targetCode));
    setStatusMsg(`Đã thu hồi mã ${targetCode}.`);
  };

  const handleClearAll = () => {
    const validation = validateBatchStudentCodeIssue({
      teacherCodeInput: verifiedTeacherCode,
      expectedTeacherCode,
      codesToAdd: ['VALID_AUTH_CHECK'],
    });
    if (!validation.valid && validation.errors.teacherCode) {
      onAuthInvalid?.();
      return;
    }
    onUpdateCodes([]);
    setStatusMsg('Đã xóa toàn bộ mã học viên cũ.');
  };

  return (
    <div className="space-y-4">
      {/* Batch Generator Block */}
      <div className="p-3.5 rounded-[16px] bg-[#FFF7F7] border border-[#F2D2D2] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#6B1D26]">
            Tạo nhiều mã cùng lúc
          </span>
          <div className="flex items-center gap-1">
            {QUICK_QUANTITIES.map((qty) => (
              <button
                key={qty}
                type="button"
                onClick={() => setBatchCount(qty)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                  batchCount === qty
                    ? 'bg-[#C93B4B] text-white'
                    : 'bg-white border border-[#F2C6C6] text-[#6E3B41] hover:border-[#F28482]'
                }`}
              >
                +{qty}
              </button>
            ))}
          </div>
        </div>

        <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
          <div>
            <label className="block text-[11px] font-semibold text-[#6E3B41] mb-1">
              Số lượng mã (1–50)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={batchCount}
              onChange={(e) => {
                const v = Number.parseInt(e.target.value, 10);
                setBatchCount(Number.isNaN(v) ? 1 : Math.max(1, Math.min(50, v)));
              }}
              className="w-full rounded-xl border border-[#F2C6C6] bg-white px-3 py-1.5 text-xs font-mono font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#6E3B41] mb-1">
              Tiền tố mã
            </label>
            <input
              type="text"
              maxLength={6}
              value={prefix}
              onChange={(e) => setPrefix(e.target.value.toUpperCase())}
              placeholder="HV"
              className="w-full rounded-xl border border-[#F2C6C6] bg-white px-3 py-1.5 text-xs font-mono uppercase font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
            />
          </div>

          <div className={compact ? 'col-span-2' : 'col-span-2 sm:col-span-1 flex items-end'}>
            <button
              type="button"
              onClick={handleGenerateBatch}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tạo {batchCount} mã</span>
            </button>
          </div>
        </div>
      </div>

      {/* Manual Multi-Code Input */}
      <form onSubmit={handleAddManual} className="space-y-2" noValidate>
        <label className="block text-xs font-semibold text-[#1A1A1A]">
          Hoặc nhập nhiều mã thủ công (cách nhau bởi dấu phẩy hoặc xuống dòng)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <textarea
            rows={2}
            value={manualInput}
            onChange={(e) => {
              setManualInput(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ví dụ: HV-LOP1A, HV-LOP1B, HV-LOP1C"
            className="flex-1 rounded-xl border border-[#F2C6C6] bg-[#FFF7F7] focus:bg-white px-3 py-2 text-xs font-mono text-[#1A1A1A] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4] text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer shrink-0 self-start sm:self-stretch"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Thêm mã</span>
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="text-xs font-semibold text-[#B81D24]">
          {error}
        </p>
      )}

      {statusMsg && (
        <p
          role="status"
          className="px-3 py-2 rounded-xl bg-[#DCFCE7] text-xs font-semibold text-[#14532D] flex items-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{statusMsg}</span>
        </p>
      )}

      {/* Active Codes List */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#1A1A1A]">
            Danh sách mã đang hoạt động ({codes.length})
          </span>
          {codes.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  copyText(
                    'all-codes',
                    codes.join('\n'),
                    `Đã sao chép tất cả ${codes.length} mã học viên.`,
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] hover:border-[#F28482] text-[11px] font-semibold text-[#6B1D26] cursor-pointer"
              >
                {copiedKey === 'all-codes' ? (
                  <Check className="w-3 h-3 text-[#15803D]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copiedKey === 'all-codes' ? 'Đã chép' : 'Chép tất cả'}</span>
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] hover:bg-[#FEE2E2] text-[11px] font-semibold text-[#B81D24] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Xóa hết</span>
              </button>
            </div>
          )}
        </div>

        {codes.length === 0 ? (
          <p className="p-3 rounded-xl bg-[#FEE2E2]/60 text-xs font-medium text-[#B81D24]">
            Chưa có mã học viên nào. Vui lòng tạo ít nhất 1 mã để học viên có thể truy cập.
          </p>
        ) : (
          <div className="max-h-48 overflow-y-auto p-2.5 rounded-[14px] bg-[#FFF7F7] border border-[#FCE4E4] flex flex-wrap gap-2">
            {codes.map((code) => {
              const isCopied = copiedKey === `code-${code}`;
              return (
                <div
                  key={code}
                  className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-white border border-[#F2C6C6] text-xs font-mono font-bold text-[#6B1D26]"
                >
                  <span>{code}</span>
                  <button
                    type="button"
                    onClick={() => copyText(`code-${code}`, code)}
                    aria-label={`Sao chép mã ${code}`}
                    title="Sao chép mã"
                    className="p-1 rounded-full text-[#6E3B41] hover:bg-[#FFF7F7] hover:text-[#C93B4B] cursor-pointer"
                  >
                    {isCopied ? (
                      <Check className="w-3 h-3 text-[#15803D]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveCode(code)}
                    aria-label={`Xóa mã ${code}`}
                    title="Thu hồi mã"
                    className="p-1 rounded-full text-[#6E3B41] hover:bg-[#FEE2E2] hover:text-[#B81D24] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
