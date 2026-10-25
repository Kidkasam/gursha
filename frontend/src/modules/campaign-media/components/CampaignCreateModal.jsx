import React, { useState } from 'react';
import { Modal, Button, TextInput } from '@/shared/ui';

export default function CampaignCreateModal({ isOpen, onClose, onCreate, loading = false }) {
  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [budget, setBudget] = useState('500');
  const [rewardPerView, setRewardPerView] = useState('2.50');
  const [formError, setFormError] = useState('');

  const resetForm = () => {
    setTitle('');
    setVideoUrl('');
    setBudget('500');
    setRewardPerView('2.50');
    setFormError('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !videoUrl.trim() || !budget || !rewardPerView) {
      setFormError('Please fill in all required fields.');
      return;
    }

    const parsedBudget = parseFloat(budget);
    const parsedReward = parseFloat(rewardPerView);

    if (isNaN(parsedBudget) || parsedBudget < 1) {
      setFormError('Total budget must be at least 1 ETB.');
      return;
    }

    if (isNaN(parsedReward) || parsedReward < 0.1) {
      setFormError('Reward per view must be at least 0.10 ETB.');
      return;
    }

    if (parsedReward > parsedBudget) {
      setFormError('Reward per view cannot exceed total budget.');
      return;
    }

    onCreate({
      title: title.trim(),
      video_url: videoUrl.trim(),
      budget: parsedBudget,
      reward_per_view: parsedReward,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create New Ad Campaign">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {formError && (
          <div className="p-3 bg-red-50 text-red-600 rounded-lg text-xs font-medium border border-red-200">
            {formError}
          </div>
        )}

        <TextInput
          label="Campaign Title"
          placeholder="e.g. Summer Promo 2026"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <TextInput
          label="Video Stream URL"
          placeholder="https://iframe.videodelivery.net/demo-video-uid"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          type="url"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextInput
            label="Total Budget (ETB)"
            placeholder="500"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            type="number"
            min="1"
            step="1"
            required
          />

          <TextInput
            label="Reward Per View (ETB)"
            placeholder="2.50"
            value={rewardPerView}
            onChange={(e) => setRewardPerView(e.target.value)}
            type="number"
            min="0.1"
            step="0.1"
            required
          />
        </div>

        <div className="flex justify-end gap-3 mt-4 pt-3 border-t">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Creating...' : 'Launch Campaign'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
