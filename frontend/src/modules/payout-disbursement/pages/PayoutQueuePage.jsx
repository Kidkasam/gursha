import React from 'react';
import AdminPayoutQueueTable from '../components/AdminPayoutQueueTable';
import CashoutModal from '../components/CashoutModal';
import { usePayoutRequest } from '../hooks/usePayoutRequest';

export default function PayoutQueuePage() {
  const { submitCashout, submitting } = usePayoutRequest();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Disbursement Queue Management</h1>
      <AdminPayoutQueueTable queue={[]} onApprove={() => {}} onReject={() => {}} />
      <CashoutModal isOpen={false} onClose={() => {}} onCashout={submitCashout} />
    </div>
  );
}
