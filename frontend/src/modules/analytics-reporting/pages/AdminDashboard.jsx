import React from 'react';
import AntifraudStatsCard from '../components/AntifraudStatsCard';

export default function AdminDashboard() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-gray-900">Platform Control Room</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AntifraudStatsCard blockedSkips={580} attentionScore={97} />
      </div>
    </div>
  );
}
