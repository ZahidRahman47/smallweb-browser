import { request } from './client';

export interface HealthStatus {
  status: 'ok';
  database: 'up';
}

export function getHealth(signal?: AbortSignal): Promise<HealthStatus> {
  return request<HealthStatus>('/health', { signal });
}
