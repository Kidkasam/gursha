import React from 'react';

export default function DemographicsMap({ demographics = [] }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <h4 className="font-semibold text-gray-900 mb-2">Audience Geographic Reach</h4>
      <p className="text-xs text-gray-500">Addis Ababa, Hawassa, Adama regional breakdown</p>
    </div>
  );
}
