import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { QuestSessionRunner } from '@/modules/anti-cheat-quiz';
import { IconX, IconArrowUpRight, IconSparkles } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

/**
 * Layer3-style persistent slide-over Quest Sheet.
 * Allows users to complete the full Watch -> Quiz -> Reward cycle without leaving /feed.
 */
export default function QuestDrawer({
  campaign,
  isOpen,
  onClose,
  onRewardClaimed,
}) {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose?.();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !campaign) return null;

  const reward = Number(campaign.reward_per_view ?? campaign.reward_amount ?? 2.5);

  return createPortal(
    <div className="fixed inset-0 z-[60] flex justify-end overflow-hidden bg-[#080a0f]/80 backdrop-blur-md animate-fade-in">
      {/* Clickable backdrop */}
      <div
        className="flex-1 cursor-pointer"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over obsidian sheet */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={campaign.title || 'Quest Session'}
        className="relative w-full max-w-2xl h-full bg-[#080a0f] border-l border-white/[0.08] shadow-2xl flex flex-col animate-slide-in-right"
      >
        {/* Top ambient accent glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-emerald-500/10 to-transparent"
        />

        {/* Sticky Drawer Header */}
        <div className="relative z-10 px-5 sm:px-6 py-4 border-b border-white/[0.07] bg-[#080a0f]/90 backdrop-blur-xl flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                <IconSparkles className="w-3 h-3" /> Active Quest
              </span>
              <span className="font-mono text-[11px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-full">
                +{formatETB(reward)}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight truncate">
              {campaign.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose?.();
                navigate(`/watch/${campaign.id}`);
              }}
              title="Open Fullscreen Page"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] font-semibold text-slate-300 hover:text-white transition"
            >
              <span>Fullscreen</span>
              <IconArrowUpRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close quest drawer"
              className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] flex items-center justify-center text-slate-400 hover:text-white transition"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Quest Body */}
        <div className="relative z-10 flex-1 overflow-y-auto p-5 sm:p-6">
          <QuestSessionRunner
            campaignId={campaign.id}
            campaignPreview={campaign}
            showBackHeader={false}
            onRewardClaimed={onRewardClaimed}
            onContinue={onClose}
            onViewWallet={() => {
              onClose?.();
              navigate('/wallet');
            }}
          />
        </div>
      </aside>
    </div>,
    document.body
  );
}
