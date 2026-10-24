import React, { useRef } from 'react';
import { useVisibilityDetector } from '../hooks/useVisibilityDetector';

export default function AntiScrubPlayer({ videoUrl, onCompleted }) {
  const videoRef = useRef(null);
  const { isTabVisible } = useVisibilityDetector();

  return (
    <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center">
      {!isTabVisible && (
        <div className="absolute inset-0 z-20 bg-black/80 flex items-center justify-center text-white text-center p-4">
          <p className="font-semibold">Playback Paused: Tab is not focused!</p>
        </div>
      )}
      <video
        ref={videoRef}
        src={videoUrl}
        controls={false}
        className="w-full h-full object-cover"
        onEnded={onCompleted}
      />
    </div>
  );
}
