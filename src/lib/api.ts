import type { CheckoutInput, PublicOrder } from '../../shared/orders';
import type { Availability } from '../../shared/settings';
import { demoApi } from './demo-backend';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export interface ShopApi {
  availability(): Promise<Availability>;
  createOrder(input: CheckoutInput): Promise<{ token: string; reference: string }>;
  getOrder(token: string): Promise<PublicOrder>;
  uploadPayment(token: string, imageDataUrl: string): Promise<PublicOrder>;
}

export const IS_DEMO = import.meta.env.VITE_DATA_MODE === 'demo';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError('You seem to be offline. Please check your connection and try again.', 0);
  }
  const body = (await response.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> };
  if (!response.ok) {
    throw new ApiError(body.error ?? 'Something went wrong. Please try again.', response.status, body.fields);
  }
  return body as T;
}

const liveApi: ShopApi = {
  availability: () => request<Availability>('/api/availability'),
  createOrder: (input) =>
    request<{ token: string; reference: string }>('/api/order-create', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  getOrder: async (token) =>
    (await request<{ order: PublicOrder }>(`/api/order?token=${encodeURIComponent(token)}`)).order,
  uploadPayment: async (token, image) =>
    (
      await request<{ order: PublicOrder }>('/api/order-payment', {
        method: 'POST',
        body: JSON.stringify({ token, image }),
      })
    ).order,
};

export const api: ShopApi = IS_DEMO ? demoApi : liveApi;
