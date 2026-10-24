import React, { useState } from 'react';
import { Modal, Button, TextInput, Dropdown } from '@/shared/ui';

export default function CashoutModal({ isOpen, onClose, onCashout }) {
  const [method, setMethod] = useState('telebirr');
  const [account, setAccount] = useState('');
  const [amount, setAmount] = useState('100');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Disburse Funds">
      <form onSubmit={(e) => { e.preventDefault(); onCashout({ method, account, amount }); }} className="flex flex-col gap-4">
        <Dropdown
          label="Payout Gateway"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          options={[
            { label: 'Telebirr (Instant)', value: 'telebirr' },
            { label: 'CBE Birr', value: 'cbe_birr' },
            { label: 'Ethio Telecom Airtime', value: 'airtime' },
          ]}
        />
        <TextInput
          label="Account / Phone Number"
          placeholder="+251 9..."
          value={account}
          onChange={(e) => setAccount(e.target.value)}
        />
        <TextInput
          label="Amount (ETB - Min 100)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Button type="submit">Submit Cashout</Button>
      </form>
    </Modal>
  );
}
