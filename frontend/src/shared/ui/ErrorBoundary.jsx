import React from 'react';
import { reportClientError } from '@/shared/utils';

const BOUNDARY_COPY = {
  en: {
    title: 'Something went wrong',
    subtitle: 'We encountered an unexpected interface issue. Reload or return to the active quest feed.',
    reload: 'Reload Page',
    returnFeed: 'Return to Feed',
  },
  am: {
    title: 'ያልተጠበቀ ችግር ተከስቷል',
    subtitle: 'በገጹ ላይ ያልተጠበቀ ስህተት አጋጥሟል። ገጹን እንደገና ይጫኑ ወይም ወደ ማስታወቂያ ዝርዝር ይመለሱ።',
    reload: 'ገጹን እንደገና ጫን',
    returnFeed: 'ወደ ዝርዝር ተመለስ',
  },
};

function resolveBoundaryLang() {
  try {
    if (typeof window !== 'undefined' && window.localStorage?.getItem('gursha_lang') === 'am') {
      return 'am';
    }
  } catch {
    // Ignore storage restriction errors in sandboxed browsers
  }
  return 'en';
}

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env?.DEV) {
      console.error('Gursha UI ErrorBoundary caught an error:', error, errorInfo);
    }
    reportClientError({ error, component: 'ErrorBoundary' });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/feed';
  };

  render() {
    if (this.state.hasError) {
      const lang = resolveBoundaryLang();
      const copy = BOUNDARY_COPY[lang] || BOUNDARY_COPY.en;
      const showDevDetails = Boolean(import.meta.env?.DEV && this.state.error?.message);

      return (
        <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#111113] rounded-xl border border-white/[0.08] p-8 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center text-2xl mx-auto border border-emerald-500/30 font-bold font-amharic">
              ጉ
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">{copy.title}</h2>
              <p className="text-xs text-slate-400 mt-1">{copy.subtitle}</p>
            </div>
            {showDevDetails && (
              <div className="text-[11px] font-mono bg-[#080a0f] border border-white/[0.07] p-3 rounded-xl text-left text-red-400 break-words overflow-auto max-h-32">
                {this.state.error.message}
              </div>
            )}
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition"
              >
                {copy.reload}
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/[0.06] text-slate-200 border border-white/[0.08] hover:bg-white/[0.1] transition"
              >
                {copy.returnFeed}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
