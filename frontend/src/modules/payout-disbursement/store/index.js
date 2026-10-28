// Feature-scoped state store for payout-disbursement
export const initialPayoutState = {
  pendingRequests: [],
  queue: [],
  activeWithdrawal: null,
  filterStatus: 'pending',
  loading: false,
  error: null,
};
