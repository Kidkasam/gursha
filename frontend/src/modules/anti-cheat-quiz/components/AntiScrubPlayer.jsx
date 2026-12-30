import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useVisibilityDetector } from '../hooks/useVisibilityDetector';
import { useTranslation } from '@/shared/i18n';
import {
  IconPlay,
  IconPause,
  IconVolume,
  IconVolumeX,
  IconShield,
  IconShieldCheck,
  IconAlertCircle,
  IconRefresh,
  IconMaximize,
  IconMinimize,
} from '@/shared/ui';

export default function AntiScrubPlayer({
  videoUrl,
  duration = 30,
  sessionId,
  onCompleted,
  onTelemetryUpdate,
  onRetry,
  fullScreenMode = false,
  isFullscreen = false,
  onToggleFullscreen = null,
}) {
  const { t, lang } = useTranslation();
  const videoRef = useRef(null);
  const { isTabVisible, blurCount } = useVisibilityDetector();

  const [isPlaying, setIsPlaying] = useState(Boolean(videoUrl));
  const [isMuted, setIsMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [mediaDuration, setMediaDuration] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [seekCount, setSeekCount] = useState(0);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [videoError, setVideoError] = useState(!videoUrl);

  const lastTimeRef = useRef(0);
  const accumulatedSecondsRef = useRef(0);
  const isCompletedRef = useRef(false);
  const isPlayingRef = useRef(isPlaying);
  const isTabVisibleRef = useRef(isTabVisible);
  const wasPlayingBeforeBlurRef = useRef(false);
  const prevTabVisibleRef = useRef(isTabVisible);

  isPlayingRef.current = isPlaying;
  isTabVisibleRef.current = isTabVisible;

  // Enforce the declared campaign watch duration cleanly while allowing longer clips to finish early
  // and shorter clips to replay smoothly without triggering server speed-hack false positives.
  const resolvedDuration = Math.max(1, duration || mediaDuration || 30);
  const displayDuration = Math.max(1, Math.round(resolvedDuration));
  const clampedCurrentTime = Math.max(0, Math.min(currentTime, resolvedDuration));

  const latestMetricsRef = useRef({
    currentTime: 0,
    blurCount: 0,
    seekCount: 0,
    isPlaying: false,
  });

  latestMetricsRef.current = {
    currentTime: clampedCurrentTime,
    blurCount,
    seekCount,
    isPlaying,
  };

  // Reset player state when switching campaigns or retrying a broken stream
  useEffect(() => {
    setCurrentTime(0);
    setSeekCount(0);
    setMediaDuration(null);
    setIsBuffering(false);
    setHasCompleted(false);
    lastTimeRef.current = 0;
    accumulatedSecondsRef.current = 0;
    isCompletedRef.current = false;
    wasPlayingBeforeBlurRef.current = false;
    prevTabVisibleRef.current = isTabVisibleRef.current;
    setVideoError(!videoUrl);
    setIsPlaying(Boolean(videoUrl));

    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  }, [sessionId, videoUrl]);

  // Enforce focus: pause automatically whenever viewer switches tabs, and only resume if actively playing before blur
  useEffect(() => {
    if (!videoUrl || videoError || isCompletedRef.current) {
      setIsPlaying(false);
      prevTabVisibleRef.current = isTabVisible;
      return;
    }

    const wasVisible = prevTabVisibleRef.current;
    prevTabVisibleRef.current = isTabVisible;

    if (!isTabVisible) {
      if (wasVisible) {
        wasPlayingBeforeBlurRef.current = isPlayingRef.current;
      }
      setIsPlaying(false);
      videoRef.current?.pause();
    } else if (!wasVisible && wasPlayingBeforeBlurRef.current) {
      wasPlayingBeforeBlurRef.current = false;
      setIsPlaying(true);
    }
  }, [isTabVisible, videoUrl, videoError]);

  // Drive HTML5 <video> element playback state strictly (never simulate unverified completion)
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !videoUrl || videoError) return;

    if (isPlaying && isTabVisible && !isCompletedRef.current) {
      videoEl.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      videoEl.pause();
    }
  }, [isPlaying, isTabVisible, videoError, videoUrl]);

  const flushFinalTelemetry = useCallback(
    (finalSeconds) => {
      if (!sessionId || !onTelemetryUpdate || videoError || !videoUrl) return;
      const safeWatched = Math.max(0, Math.min(finalSeconds, resolvedDuration));
      onTelemetryUpdate({
        session_id: sessionId,
        duration,
        watched_duration: safeWatched,
        blur_count: blurCount,
        seek_count: seekCount,
      });
    },
    [sessionId, duration, resolvedDuration, blurCount, seekCount, onTelemetryUpdate, videoError, videoUrl]
  );

  // Send steady 4s attention heartbeats without resetting the interval on every playback tick
  useEffect(() => {
    if (!sessionId || !onTelemetryUpdate || videoError || !videoUrl) return;

    const telemetryInterval = setInterval(() => {
      const m = latestMetricsRef.current;
      if (!isCompletedRef.current && m.isPlaying && m.currentTime > 0) {
        onTelemetryUpdate({
          session_id: sessionId,
          duration,
          watched_duration: m.currentTime,
          blur_count: m.blurCount,
          seek_count: m.seekCount,
        });
      }
    }, 4000);

    return () => clearInterval(telemetryInterval);
  }, [sessionId, duration, onTelemetryUpdate, videoError, videoUrl]);

  const completePlaybackWindow = useCallback(
    (finalSeconds) => {
      if (isCompletedRef.current) return;
      isCompletedRef.current = true;
      setHasCompleted(true);
      setIsPlaying(false);
      setIsBuffering(false);
      setCurrentTime(finalSeconds);
      lastTimeRef.current = finalSeconds;
      videoRef.current?.pause();
      flushFinalTelemetry(finalSeconds);
      onCompleted?.();
    },
    [flushFinalTelemetry, onCompleted]
  );

  const handleLoadedMetadata = (e) => {
    const rawDuration = Number(e.target?.duration);
    if (Number.isFinite(rawDuration) && rawDuration > 0) {
      setMediaDuration(rawDuration);
    }
  };

  const handleTimeUpdate = (e) => {
    if (videoError || !videoUrl || isCompletedRef.current) return;

    const mediaTime = e.target.currentTime;
    const timeDelta = mediaTime - lastTimeRef.current;

    if (timeDelta > 1.5) {
      setSeekCount((prev) => prev + 1);
      e.target.currentTime = lastTimeRef.current;
      return;
    }

    lastTimeRef.current = mediaTime;
    const totalWatched = Math.max(0, Math.min(accumulatedSecondsRef.current + mediaTime, resolvedDuration));
    setCurrentTime(totalWatched);

    if (totalWatched >= resolvedDuration - 0.15) {
      completePlaybackWindow(resolvedDuration);
    }
  };

  const handleVideoEnded = () => {
    if (videoError || !videoUrl || isCompletedRef.current) return;

    const clipLength = mediaDuration && mediaDuration > 0 ? mediaDuration : lastTimeRef.current;
    const totalWatched = Math.max(0, Math.min(accumulatedSecondsRef.current + clipLength, resolvedDuration));

    // Continue fulfilling required campaign watch seconds cleanly when the video file is shorter than declared duration
    if (totalWatched + 0.15 < resolvedDuration && videoRef.current) {
      accumulatedSecondsRef.current = totalWatched;
      lastTimeRef.current = 0;
      setCurrentTime(totalWatched);
      videoRef.current.currentTime = 0;
      if (isTabVisible && isPlayingRef.current) {
        videoRef.current.play().catch(() => {
          setIsPlaying(false);
        });
      }
      return;
    }

    completePlaybackWindow(totalWatched);
  };

  const handleVideoError = () => {
    // Fail closed: broken or unreachable streams cannot earn rewards via a fallback timer
    setVideoError(true);
    setIsPlaying(false);
    setIsBuffering(false);
  };

  const handleRetryStream = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    if (videoUrl) {
      setVideoError(false);
      setIsPlaying(true);
      videoRef.current?.load();
    }
  };

  const togglePlay = () => {
    if (!isTabVisible || videoError || !videoUrl || isCompletedRef.current) return;
    setIsPlaying((prev) => !prev);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted((prev) => !prev);
  };

  const progressPercent = Math.min(100, Math.max(0, (clampedCurrentTime / resolvedDuration) * 100));
  const remainingSeconds = Math.max(0, Math.ceil(resolvedDuration - clampedCurrentTime));
  const hasPlayableMedia = Boolean(videoUrl) && !videoError;

  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#07090e] shadow-[0_24px_64px_rgba(0,0,0,0.65)] border border-white/[0.08] select-none">
      {/* Top Integrity Header Bar (outside video frame so video content is never occluded) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0c1018] border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border font-mono text-[11px] font-bold tracking-wide ${
              hasPlayableMedia
                ? isTabVisible
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <IconShieldCheck className="w-3.5 h-3.5" />
            <span>{t('quest.antiScrubActive')}</span>
          </span>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            {isTabVisible ? t('quest.focusShieldOk') : t('quest.tabPausedTitle')}
          </span>
        </div>

        <span className="px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] font-mono text-xs font-bold text-emerald-400 tabular-nums">
          {t('quest.secLeft', { sec: remainingSeconds })}
        </span>
      </div>

      {/* Tab Blur Warning Overlay */}
      {!isTabVisible && hasPlayableMedia && !hasCompleted && (
        <div className="absolute inset-0 z-40 bg-[#080a0f]/92 backdrop-blur-xl flex flex-col items-center justify-center text-center p-6 text-white animate-fade-in">
          <div className="w-12 h-12 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center mb-3 border border-rose-500/30 animate-pulse">
            <IconShield className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-black text-rose-300 tracking-tight">
            {t('quest.tabPausedTitle')}
          </h3>
          <p className="text-xs text-slate-300 max-w-md mt-2 leading-relaxed">
            {t('quest.tabPausedBody')}
          </p>
          <div className="mt-4 px-3 py-1.5 bg-rose-500/10 rounded-lg text-xs font-mono text-rose-200 border border-rose-500/25">
            {t('quest.blurCount', { count: blurCount })}
          </div>
        </div>
      )}

      {/* Cinema Video Viewport (object-contain preserves portrait & widescreen aspect ratios) */}
      <div
        className={`relative w-full flex items-center justify-center bg-[#040507] ${
          fullScreenMode
            ? isFullscreen
              ? 'h-[76vh] min-h-[420px] max-h-[84vh]'
              : 'h-[62vh] min-h-[340px] sm:min-h-[460px] max-h-[78vh]'
            : 'aspect-video'
        }`}
      >
        {hasPlayableMedia ? (
          <video
            ref={videoRef}
            src={videoUrl}
            controls={false}
            controlsList="nodownload noplaybackrate"
            disablePictureInPicture
            playsInline
            preload="auto"
            muted={isMuted}
            onContextMenu={(e) => e.preventDefault()}
            onLoadedMetadata={handleLoadedMetadata}
            onWaiting={() => setIsBuffering(true)}
            onCanPlay={() => setIsBuffering(false)}
            onPlaying={() => setIsBuffering(false)}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleVideoEnded}
            onError={handleVideoError}
            onClick={() => {
              if (clampedCurrentTime > 0 && !hasCompleted) togglePlay();
            }}
            className="w-full h-full object-contain cursor-pointer"
          />
        ) : (
          /* Fail-Closed Stream Error State */
          <div className="relative w-full h-full flex flex-col items-center justify-center text-center p-8 bg-gradient-to-tr from-[#09090b] via-rose-950/20 to-[#09090b]">
            <div className="w-14 h-14 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 mb-3">
              <IconAlertCircle className="w-7 h-7" />
            </div>
            <h4 className="text-base font-black text-white tracking-tight">
              {t('quest.videoErrorTitle')}
            </h4>
            <p className="text-xs text-zinc-400 max-w-sm mt-1.5 leading-relaxed">
              {t('quest.videoErrorBody')}
            </p>
            <button
              type="button"
              onClick={handleRetryStream}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white transition"
            >
              <IconRefresh className="w-3.5 h-3.5" />
              <span>{t('quest.retryStream')}</span>
            </button>
          </div>
        )}

        {/* Buffering Spinner */}
        {hasPlayableMedia && isPlaying && isBuffering && isTabVisible && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/45">
            <div className="w-9 h-9 rounded-full border-2 border-emerald-400/25 border-t-emerald-400 animate-spin" />
            <span className="mt-2.5 text-[11px] font-medium text-slate-200 tracking-wide">
              {t('quest.buffering')}
            </span>
          </div>
        )}

        {/* Start Playback Click Overlay */}
        {hasPlayableMedia && !isPlaying && clampedCurrentTime === 0 && !hasCompleted && isTabVisible && (
          <div
            onClick={togglePlay}
            className="absolute inset-0 z-30 bg-[#06080d]/75 backdrop-blur-sm flex flex-col items-center justify-center cursor-pointer group transition"
          >
            <div className="w-16 h-16 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center shadow-[0_0_32px_rgba(16,185,129,0.45)] group-hover:scale-105 transition duration-200">
              <IconPlay className="w-8 h-8 fill-current ml-0.5" />
            </div>
            <span className="text-white text-xs font-black mt-3.5 group-hover:text-emerald-300 transition uppercase tracking-wider">
              {t('quest.clickToStart')}
            </span>
          </div>
        )}

        {/* Mid-Stream Pause Indicator */}
        {hasPlayableMedia && !isPlaying && clampedCurrentTime > 0 && !hasCompleted && isTabVisible && (
          <div
            onClick={togglePlay}
            className="absolute inset-0 z-20 bg-black/45 backdrop-blur-[2px] flex flex-col items-center justify-center cursor-pointer group transition"
          >
            <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-slate-950 group-hover:border-emerald-400 transition">
              <IconPlay className="w-6 h-6 fill-current ml-0.5" />
            </div>
            <span className="mt-2 text-[11px] font-semibold text-slate-200">
              {t('quest.clickVideoToggle')}
            </span>
          </div>
        )}
      </div>

      {/* Non-Scrubbable Progress & Controls Dock */}
      <div className="px-4 py-3.5 bg-[#0c1018] border-t border-white/[0.06] space-y-3">
        <div className="relative w-full h-1.5 rounded-full bg-white/[0.07] overflow-hidden cursor-not-allowed">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-200 ease-linear rounded-full shadow-[0_0_10px_rgba(16,185,129,0.4)]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!isTabVisible || !hasPlayableMedia || hasCompleted}
              className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white font-semibold flex items-center gap-1.5 transition border border-white/[0.08] disabled:opacity-50 text-xs"
            >
              {isPlaying ? (
                <>
                  <IconPause className="w-3.5 h-3.5" /> {t('quest.pauseBtn')}
                </>
              ) : (
                <>
                  <IconPlay className="w-3.5 h-3.5 fill-current" /> {t('quest.playBtn')}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              disabled={!hasPlayableMedia}
              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white transition border border-white/[0.08] disabled:opacity-50"
              title={isMuted ? t('quest.unmuteBtn') : t('quest.muteBtn')}
            >
              {isMuted ? <IconVolumeX className="w-3.5 h-3.5" /> : <IconVolume className="w-3.5 h-3.5" />}
            </button>

            <span className="font-mono text-slate-200 text-xs tabular-nums">
              {Math.floor(clampedCurrentTime)}s / {displayDuration}s
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono">
            <span className={blurCount > 0 ? 'text-amber-400 font-semibold' : 'text-slate-400'}>
              {lang === 'am' ? `ገጽ መውጣት: ${blurCount}/2` : `Blurs: ${blurCount}/2`}
            </span>
            {seekCount > 0 && (
              <span className="text-rose-400 font-semibold">
                {lang === 'am' ? `የማሳለፍ ሙከራ: ${seekCount}` : `Skip Attempts: ${seekCount}`}
              </span>
            )}
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-white border border-white/[0.1] transition text-[11px] font-sans font-semibold"
                title={isFullscreen ? t('quest.exitFullscreen') : t('quest.enterFullscreen')}
              >
                {isFullscreen ? (
                  <IconMinimize className="w-3.5 h-3.5" />
                ) : (
                  <IconMaximize className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? t('quest.exitFullscreen') : t('quest.enterFullscreen')}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
