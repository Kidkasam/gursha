import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6 space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-3xl font-black font-amharic border border-emerald-100 shadow-xs">
        ጉ
      </div>
      <div className="space-y-1">
        <span className="text-4xl font-black text-slate-900 tracking-tight">404</span>
        <h1 className="text-xl font-bold text-slate-800">Page Not Found</h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          The requested page does not exist or has been moved. Explore active rewarded campaigns on Gursha.
        </p>
      </div>
      <div className="pt-2 flex items-center gap-3">
        <Link to="/feed">
          <Button variant="primary" size="md" className="font-bold">
            Back to Ad Feed &rarr;
          </Button>
        </Link>
        <Link to="/wallet">
          <Button variant="secondary" size="md">
            My Wallet
          </Button>
        </Link>
      </div>
    </div>
  );
}
