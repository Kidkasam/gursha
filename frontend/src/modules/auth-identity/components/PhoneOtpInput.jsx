import React, { useState } from 'react';
import { Button, TextInput } from '@/shared/ui';

export default function PhoneOtpInput({ onVerify, onResend }) {
  const [otp, setOtp] = useState('');

  return (
    <div className="flex flex-col gap-3">
      <TextInput
        label="Enter SMS OTP"
        placeholder="6-digit code"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
      />
      <div className="flex justify-between items-center">
        <Button variant="secondary" onClick={onResend}>Resend</Button>
        <Button onClick={() => onVerify(otp)}>Verify</Button>
      </div>
    </div>
  );
}
