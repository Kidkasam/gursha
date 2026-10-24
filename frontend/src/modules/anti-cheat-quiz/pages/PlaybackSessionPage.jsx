import React from 'react';
import AntiScrubPlayer from '../components/AntiScrubPlayer';
import TimedQuizModal from '../components/TimedQuizModal';
import RewardCelebration from '../components/RewardCelebration';
import { useVerificationSession } from '../hooks/useVerificationSession';

export default function PlaybackSessionPage() {
  const { session, verified } = useVerificationSession();

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      <h2 className="text-xl font-bold">Verified Ad Session</h2>
      <AntiScrubPlayer videoUrl={session?.video_url} onCompleted={() => {}} />
      <TimedQuizModal isOpen={false} question={session?.question} onSubmit={() => {}} />
      {verified && <RewardCelebration amount={5} />}
    </div>
  );
}
