import React, { useState } from 'react';
import { Modal, Button } from '@/shared/ui';
import { useCountdownTimer } from '../hooks/useCountdownTimer';

export default function TimedQuizModal({ isOpen, question, onSubmit }) {
  const [selected, setSelected] = useState('');
  const { secondsRemaining } = useCountdownTimer(15, isOpen);

  return (
    <Modal isOpen={isOpen} title="Quick Attention Verification">
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-500">Answer before time expires:</span>
          <span className="text-lg font-bold text-red-600">{secondsRemaining}s</span>
        </div>
        <p className="font-medium text-gray-900">{question?.text}</p>
        <div className="flex flex-col gap-2">
          {question?.options?.map((opt) => (
            <button
              key={opt}
              onClick={() => setSelected(opt)}
              className={`p-3 rounded-lg border text-left text-sm ${
                selected === opt ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
        <Button onClick={() => onSubmit(selected)} disabled={!selected}>
          Confirm Answer
        </Button>
      </div>
    </Modal>
  );
}
