import { apiClient } from '@/shared/utils';

export async function fetchWalletOverviewApi() {
  const response = await apiClient.get('/wallet');
  return response.data;
}
