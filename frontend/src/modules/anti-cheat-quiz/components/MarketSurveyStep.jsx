import React, { useState } from 'react';
import { Button } from '@/shared/ui';

export default function MarketSurveyStep({ survey, onSubmit }) {
  const [selected, setSelected] = useState('');

  return (
    <div className="flex flex-col gap-4 p-4 border rounded-xl bg-white">
      <h4 className="font-semibold text-gray-900">{survey?.question}</h4>
      <div className="flex flex-col gap-2">
        {survey?.options?.map((opt) => (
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
        Complete Feedback
      </Button>
    </div>
  );
}
