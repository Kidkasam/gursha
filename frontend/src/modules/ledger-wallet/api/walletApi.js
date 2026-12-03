import { apiClient } from '@/shared/utils';

export async function fetchWalletOverviewApi(page = 1) {
  const response = await apiClient.get('/wallet', {
    params: page > 1 ? { page } : undefined,
  });
  return response.data;
}
