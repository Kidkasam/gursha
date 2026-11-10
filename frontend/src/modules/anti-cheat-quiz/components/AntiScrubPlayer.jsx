import React, { useRef, useState, useEffect } from 'react';
import { useVisibilityDetector } from '../hooks/useVisibilityDetector';
import {
  IconPlay,
  IconPause,
  IconVolume,
  IconVolumeX,
  IconShield,
  IconShieldCheck,
} from '@/shared/ui';

export default function AntiScrubPlayer({
  videoUrl,
  duration = 30,
  sessionId,
  onCompleted,
  onTelemetryUpdate,
}) {
  const videoRef = useRef(null);
  const { isTabVisible, blurCount } = useVisibilityDetector();

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [seekCount, setSeekCount] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [isSimulated, setIsSimulated] = useState(!videoUrl);

  const lastTimeRef = useRef(0);
  const isCompletedRef = useRef(false);

  // Reset state whenever a new session starts or retries
  useEffect(() => {
    setCurrentTime(0);
    setSeekCount(0);
    lastTimeRef.current = 0;
    isCompletedRef.current = false;
    setIsPlaying(true);
    setVideoError(false);
    if (!videoUrl) {
      setIsSimulated(true);
    } else {
      setIsSimulated(false);
    }
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  }, [sessionId, videoUrl]);

  // Tab visibility enforcement: Auto-pause on blur, auto-resume on focus
  useEffect(() => {
    if (!isTabVisible) {
      setIsPlaying(false);
      if (videoRef.current) {
        videoRef.current.pause();
      }
    } else {
      // Resume when user comes back
      setIsPlaying(true);
    }
  }, [isTabVisible]);

  // Handle video element play/pause state
  useEffect(() => {
    if (videoRef.current && !videoError && !isSimulated) {
      if (isPlaying && isTabVisible) {
        videoRef.current.play().catch(() => {
          // Autoplay policy fallback (user must interact first)
          setIsPlaying(false);
        });
      } else {
        videoRef.current.pause();
      }
    }
  }, [isPlaying, isTabVisible, videoError, isSimulated]);

  // Simulated player fallback timer (runs when videoUrl is mock/invalid)
  useEffect(() => {
    if (!isSimulated || !isPlaying || !isTabVisible) return;

    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 1;
        if (next >= duration) {
          clearInterval(interval);
          if (!isCompletedRef.current) {
            isCompletedRef.current = true;
            onCompleted?.();
          }
          return duration;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isSimulated, isPlaying, isTabVisible, duration, onCompleted]);

  // Send periodic telemetry to backend
  useEffect(() => {
    if (!sessionId || !onTelemetryUpdate) return;

    const telemetryInterval = setInterval(() => {
      if (currentTime > 0) {
        onTelemetryUpdate({
          session_id: sessionId,
          duration: duration,
          watched_duration: currentTime,
          blur_count: blurCount,
          seek_count: seekCount,
        });
      }
    }, 4000);

    return () => clearInterval(telemetryInterval);
  }, [sessionId, duration, currentTime, blurCount, seekCount, onTelemetryUpdate]);

  // HTML5 Video event handlers
  const handleTimeUpdate = (e) => {
    const mediaTime = e.target.currentTime;
    const timeDelta = mediaTime - lastTimeRef.current;

    // Detect illegal forward seek (> 1.5s jump forward)
    if (timeDelta > 1.5) {
      setSeekCount((prev) => prev + 1);
      e.target.currentTime = lastTimeRef.current; // Force rewind
      return;
    }

    lastTimeRef.current = mediaTime;
    setCurrentTime(mediaTime);

    // Check completion
    const targetDuration = e.target.duration || duration;
    if (mediaTime >= targetDuration - 0.5 && !isCompletedRef.current) {
      isCompletedRef.current = true;
      onCompleted?.();
    }
  };

  const handleVideoEnded = () => {
    if (!isCompletedRef.current) {
      isCompletedRef.current = true;
      onCompleted?.();
    }
  };

  const handleVideoError = () => {
    console.warn('Real video failed to load, switching to simulated attention player.');
    setVideoError(true);
    setIsSimulated(true);
    setIsPlaying(true);
  };

  const togglePlay = () => {
    if (!isTabVisible) return;
    setIsPlaying((prev) => !prev);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted((prev) => !prev);
  };

  const progressPercent = Math.min(100, Math.max(0, (currentTime / (duration || 30)) * 100));
  const remainingSeconds = Math.max(0, Math.ceil((duration || 30) - currentTime));

  return (
    <div className="relative rounded-2xl overflow-hidden bg-gray-950 shadow-2xl border border-gray-800 select-none">
      {/* Tab Blur Warning Overlay */}
      {!isTabVisible && (
        <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 text-white animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-3xl mb-3 border border-amber-500/40 animate-pulse">
            ⚠️
          </div>
          <h3 className="text-xl font-bold text-amber-300">Playback Paused: Tab Inactive</h3>
          <p className="text-sm text-gray-300 max-w-md mt-2 leading-relaxed">
            Gursha protects advertisers from fraud. You must keep this tab visible and active to verify your attention and earn your ETB reward.
          </p>
          <div className="mt-4 px-3 py-1.5 bg-amber-500/10 rounded-lg text-xs font-mono text-amber-200 border border-amber-500/30">
            Tab blur count: {blurCount} / 2 allowed
          </div>
        </div>
      )}

      {/* Main Video Stream Container */}
      <div className="relative aspect-video w-full flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-950 to-black">
        {!isSimulated && !videoError ? (
          <video
            ref={videoRef}
            src={videoUrl}
            controls={false}
            playsInline
            muted={isMuted}
            onContextMenu={(e) => e.preventDefault()}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleVideoEnded}
            onError={handleVideoError}
            className="w-full h-full object-cover"
          />
        ) : (
          /* Simulated Streaming Visualizer */
          <div className="relative w-full h-full flex flex-col items-center justify-center text-center p-8 bg-gradient-to-tr from-gray-950 via-emerald-950/30 to-gray-950">
            <div className="relative mb-4">
              <div className="w-24 h-24 rounded-full bg-emerald-500/10 border-2 border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.2)]">
                {isPlaying ? (
                  <span className="text-3xl animate-pulse">📡</span>
                ) : (
                  <span className="text-3xl">⏸️</span>
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-emerald-600 rounded-full text-[10px] font-bold text-white shadow">
                LIVE
              </div>
            </div>

            <h4 className="text-lg font-bold text-white tracking-wide">
              Attention-Verified Stream
            </h4>
            <p className="text-xs text-gray-400 max-w-sm mt-1">
              Analyzing viewer engagement metrics. Keep watching until the timer finishes.
            </p>

            {/* Simulated Audio/Engagement Waveform */}
            <div className="flex items-center gap-1.5 mt-6 h-8">
              {[40, 70, 90, 50, 100, 65, 80, 45, 95, 60, 85, 30].map((h, i) => (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-300 ${
                    isPlaying ? 'bg-emerald-500' : 'bg-gray-700'
                  }`}
                  style={{
                    height: isPlaying ? `${Math.max(15, (h * (i % 2 === 0 ? 0.9 : 1.2)) % 100)}%` : '15%',
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Start Playback Click Overlay (For browser autoplay policy) */}
        {!isPlaying && currentTime === 0 && isTabVisible && (
          <div
            onClick={togglePlay}
            className="absolute inset-0 z-30 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center cursor-pointer group transition"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition duration-200">
              <IconPlay className="w-7 h-7 text-white fill-current ml-0.5" />
            </div>
            <span className="text-white text-xs font-bold mt-3 group-hover:text-emerald-300 transition uppercase tracking-wider">
              Click to Start Watching
            </span>
          </div>
        )}

        {/* Security Watermark Badge */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-xs text-white">
          <IconShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-semibold text-[11px] tracking-wide">Anti-Scrub Active</span>
        </div>

        {/* Remaining Time Badge */}
        <div className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 font-mono text-xs font-bold text-emerald-400">
          {remainingSeconds}s remaining
        </div>
      </div>

      {/* Non-Scrubbable Progress & Controls Bar */}
      <div className="p-4 bg-slate-950 border-t border-slate-800 space-y-3">
        {/* Anti-Scrub View-Only Progress Bar */}
        <div className="relative w-full h-1.5 rounded-full bg-slate-800 overflow-hidden cursor-not-allowed">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-200 ease-linear rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!isTabVisible}
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium flex items-center gap-1.5 transition border border-slate-700 disabled:opacity-50 text-xs"
            >
              {isPlaying ? <><IconPause className="w-3.5 h-3.5" /> Pause</> : <><IconPlay className="w-3.5 h-3.5 fill-current" /> Play</>}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition border border-slate-700"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <IconVolumeX className="w-3.5 h-3.5" /> : <IconVolume className="w-3.5 h-3.5" />}
            </button>

            <span className="font-mono text-slate-300 text-xs">
              {Math.floor(currentTime)}s / {duration}s
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px]">
            <span className={blurCount > 0 ? 'text-amber-400 font-medium' : 'text-slate-400'}>
              Tab Blurs: {blurCount}/2
            </span>
            <span className={seekCount > 0 ? 'text-red-400 font-medium' : 'text-slate-400'}>
              Seek attempts: {seekCount}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
