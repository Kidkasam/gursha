import React from 'react';
import DemographicsForm from '../components/DemographicsForm';

export default function ProfileSettingsPage() {
  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow">
      <h2 className="text-xl font-bold mb-4">Demographics & Settings</h2>
      <DemographicsForm onSubmit={() => {}} />
    </div>
  );
}
