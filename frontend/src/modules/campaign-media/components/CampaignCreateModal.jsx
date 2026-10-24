import React, { useState } from 'react';
import { Modal, Button, TextInput } from '@/shared/ui';

export default function CampaignCreateModal({ isOpen, onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [budget, setBudget] = useState('');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Campaign">
      <form onSubmit={(e) => { e.preventDefault(); onCreate({ title, videoUrl, budget }); }} className="flex flex-col gap-4">
        <TextInput label="Campaign Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <TextInput label="Video CDN URL" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
        <TextInput label="Total CPV Budget (ETB)" value={budget} onChange={(e) => setBudget(e.target.value)} />
        <Button type="submit">Submit Campaign</Button>
      </form>
    </Modal>
  );
}
