// PayoutDisbursement types & domain constants
export const PayoutMethod = {
  TELEBIRR: 'telebirr',
  CBE_BIRR: 'cbe_birr',
  AIRTIME: 'airtime',
};

export const WithdrawalStatus = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
  FAILED: 'failed',
};

export const MIN_CASHOUT_ETB = 100;
