import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6 space-y-4">
      <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-amber-500 text-white flex items-center justify-center text-3xl font-black font-amharic shadow-lg shadow-emerald-500/25">
        ጉ
      </div>
      <div className="space-y-1">
        <span className="text-5xl font-black text-white tracking-tight">404</span>
        <h1 className="text-xl font-bold text-slate-200">Page Not Found</h1>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          The requested page does not exist or has been moved. Explore active rewarded campaigns on Gursha.
        </p>
      </div>
      <div className="pt-2 flex items-center gap-3">
        <Link to="/feed">
          <Button variant="primary" size="md" className="font-bold bg-emerald-600 hover:bg-emerald-500">
            Back to Ad Feed &rarr;
          </Button>
        </Link>
        <Link to="/wallet">
          <Button variant="secondary" size="md" className="bg-slate-800 border-slate-700 text-slate-200">
            My Wallet
          </Button>
        </Link>
      </div>
    </div>
  );
}
