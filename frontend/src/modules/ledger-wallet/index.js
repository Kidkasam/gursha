// ═══ PUBLIC BARREL EXPORT ═══
export { default as WalletBalanceCard } from './components/WalletBalanceCard';
export { default as LedgerHistoryTable } from './components/LedgerHistoryTable';
export { default as LiveBalanceBadge } from './components/LiveBalanceBadge';

export { default as WalletPage } from './pages/WalletPage';

export { useWallet, triggerWalletRefresh } from './hooks/useWallet';

export * from './api/walletApi';
export * from './types';
