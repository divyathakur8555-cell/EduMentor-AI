import { apiRequest } from './api';

export async function fetchAdminAnalytics() {
  return apiRequest('/admin/analytics');
}
