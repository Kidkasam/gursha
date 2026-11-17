import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/shared/ui';

export default function PhoneOtpInput({ onVerify, onResend, devOtp = '', loading = false }) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (index, value) => {
    const val = value.replace(/\D/g, '');
    if (!val) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    const next = [...digits];
    next[index] = val.slice(-1);
    setDigits(next);

    // Auto advance
    if (index < 5 && val) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const next = [...digits];
    for (let i = 0; i < 6; i++) {
      next[i] = pasted[i] || '';
    }
    setDigits(next);

    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleQuickFillDev = () => {
    if (!devOtp || devOtp.length !== 6) return;
    const split = devOtp.split('');
    setDigits(split);
    inputRefs.current[5]?.focus();
  };

  const fullCode = digits.join('');
  const isComplete = fullCode.length === 6;

  const handleResend = () => {
    if (timer > 0) return;
    setTimer(60);
    onResend?.();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 6 Digit Inputs */}
      <div className="flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => (inputRefs.current[idx] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className="w-12 h-14 sm:w-14 sm:h-16 text-center text-xl sm:text-2xl font-bold rounded-xl border-2 border-slate-800 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all bg-slate-950 focus:bg-slate-900 text-white"
          />
        ))}
      </div>

      {/* Dev OTP Helper */}
      {devOtp && (
        <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-xs">
          <span className="text-emerald-300 font-medium">
            Test Code: <strong className="font-mono text-emerald-200 font-bold">{devOtp}</strong>
          </span>
          <button
            type="button"
            onClick={handleQuickFillDev}
            className="font-semibold text-emerald-700 hover:text-emerald-900 underline ml-2"
          >
            Auto-fill
          </button>
        </div>
      )}

      {/* Verify Button */}
      <Button
        type="button"
        onClick={() => onVerify(fullCode)}
        disabled={!isComplete || loading}
        className="w-full py-3 text-base shadow-lg shadow-emerald-600/20"
      >
        {loading ? 'Verifying Phone...' : 'Verify & Complete Registration'}
      </Button>

      {/* Resend Timer */}
      <div className="text-center text-xs text-slate-500">
        {timer > 0 ? (
          <span>Resend code in <strong className="text-slate-700 font-mono">0:{timer < 10 ? `0${timer}` : timer}</strong></span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            className="text-emerald-600 font-bold hover:underline"
          >
            Resend SMS Code
          </button>
        )}
      </div>
    </div>
  );
}
