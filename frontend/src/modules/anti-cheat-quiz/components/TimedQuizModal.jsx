import React from 'react';
import { Modal } from '@/shared/ui';
import AttentionQuizCard from './AttentionQuizCard';

export default function TimedQuizModal({
  isOpen,
  question,
  onSubmit,
  onExpired,
  submitting = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      title="Quick Attention Verification"
      onClose={() => {}}
      showCloseButton={false}
    >
      <AttentionQuizCard
        isActive={isOpen}
        question={question}
        onSubmit={onSubmit}
        onExpired={onExpired}
        submitting={submitting}
      />
    </Modal>
  );
}
