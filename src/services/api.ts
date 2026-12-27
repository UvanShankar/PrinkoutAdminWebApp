import axios from 'axios';
import {
  OverviewAnalytics,
  RevenueAnalytics,
  OrdersAnalytics,
  MerchantsAnalytics,
  CustomersAnalytics,
  ServicesAnalytics,
  LocationsAnalytics,
  OrderItem,
  PricingConfig,
} from '../types';

const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE_URL = isLocalhost
  ? '/api/v1'
  : (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE_URL)
    ? `${(import.meta as any).env.VITE_API_BASE_URL}/api/v1`
    : '/api/v1';

export function resolveAdminDocUrl(url?: string, opts?: { download?: boolean; filename?: string }): string {
  if (!url) return '';
  if (url.includes('/files/document-preview') || url.includes('/files/proxy')) return url;
  if ((url.includes('.s3.') && url.includes('amazonaws.com')) || url.startsWith('shops/') || url.startsWith('uploads/')) {
    const params = new URLSearchParams({ url });
    if (opts?.download) params.set('download', '1');
    if (opts?.filename) params.set('filename', opts.filename);
    return `${API_BASE_URL}/files/document-preview?${params.toString()}`;
  }
  return url;
}

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('prinkout_admin_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  // Admin Auth
  login: async (email: string): Promise<any> => {
    const res = await client.post('/admin/auth/login', { email });
    return res.data;
  },

  verifyOtp: async (email: string, otp: string): Promise<any> => {
    const res = await client.post('/admin/auth/verify-otp', { email, otp });
    return res.data;
  },
  // Analytics
  getOverviewAnalytics: async (params?: Record<string, any>): Promise<OverviewAnalytics> => {
    const res = await client.get('/admin/analytics/overview', { params });
    return res.data.data;
  },

  getRevenueAnalytics: async (params?: Record<string, any>): Promise<RevenueAnalytics> => {
    const res = await client.get('/admin/analytics/revenue', { params });
    return res.data.data;
  },

  getOrdersAnalytics: async (params?: Record<string, any>): Promise<OrdersAnalytics> => {
    const res = await client.get('/admin/analytics/orders', { params });
    return res.data.data;
  },

  getMerchantsAnalytics: async (params?: Record<string, any>): Promise<MerchantsAnalytics> => {
    const res = await client.get('/admin/analytics/merchants', { params });
    return res.data.data;
  },

  getCustomersAnalytics: async (params?: Record<string, any>): Promise<CustomersAnalytics> => {
    const res = await client.get('/admin/analytics/customers', { params });
    return res.data.data;
  },

  getServicesAnalytics: async (params?: Record<string, any>): Promise<ServicesAnalytics> => {
    const res = await client.get('/admin/analytics/services', { params });
    return res.data.data;
  },

  getLocationsAnalytics: async (params?: Record<string, any>): Promise<LocationsAnalytics> => {
    const res = await client.get('/admin/analytics/locations', { params });
    return res.data.data;
  },

  // Live Orders
  getAllOrders: async (): Promise<OrderItem[]> => {
    const res = await client.get('/admin/orders');
    return res.data.data;
  },

  // Merchant Actions
  updateMerchantStatus: async (shopId: string, status: string, comment?: string): Promise<any> => {
    const res = await client.put(`/admin/merchants/${encodeURIComponent(shopId)}/status`, { status, comment });
    return res.data.data;
  },

  addMerchantComment: async (shopId: string, text: string, statusChange?: string): Promise<any> => {
    const res = await client.post(`/admin/merchants/${encodeURIComponent(shopId)}/comments`, { text, statusChange });
    return res.data.data;
  },

  getMerchantDetails: async (shopId: string): Promise<any> => {
    const res = await client.get(`/admin/merchants/${encodeURIComponent(shopId)}`);
    return res.data.data;
  },

  // Customer Actions
  updateCustomerStatus: async (customerId: string, isBlocked: boolean): Promise<any> => {
    const res = await client.put(`/admin/customers/${encodeURIComponent(customerId)}/status`, { isBlocked });
    return res.data.data;
  },

  // Pricing Config
  getPricingConfig: async (): Promise<PricingConfig> => {
    const res = await client.get('/admin/pricing-config');
    return res.data.data;
  },

  savePricingConfig: async (config: PricingConfig): Promise<any> => {
    const res = await client.post('/admin/pricing-config', config);
    return res.data.data;
  },

  // Serviceable Locations & Pincodes
  getServiceableLocations: async (): Promise<any[]> => {
    const res = await client.get('/admin/serviceable-locations');
    return res.data.data;
  },

  saveServiceableLocation: async (location: any): Promise<any> => {
    const res = await client.post('/admin/serviceable-locations', location);
    return res.data.data;
  },

  deleteServiceableLocation: async (pincode: string): Promise<any> => {
    const res = await client.delete(`/admin/serviceable-locations/${encodeURIComponent(pincode)}`);
    return res.data.data;
  },

  checkServiceability: async (pincode: string): Promise<any> => {
    const res = await client.get('/serviceability/check', { params: { pincode } });
    return res.data.data;
  },

  // Admin QR Drop Management
  getQrDropOverview: async (): Promise<any> => {
    const res = await client.get('/admin/qr-drops/overview');
    return res.data.data;
  },

  generateQrDropCodes: async (payload: { count: number; batchLabel?: string; shopId?: string }): Promise<any> => {
    const res = await client.post('/admin/qr-drops/generate', payload);
    return res.data.data;
  },

  toggleQrDropStatus: async (qrId: string, disabled: boolean): Promise<any> => {
    const res = await client.patch(`/admin/qr-drops/${encodeURIComponent(qrId)}/status`, { disabled });
    return res.data.data;
  },

  // Real-Time Push (Cloudflare WebSockets vs Polling) Toggle
  getRealtimeConfig: async (): Promise<any> => {
    const res = await client.get('/admin/realtime-config');
    return res.data.data;
  },

  updateRealtimeConfig: async (enabled: boolean): Promise<any> => {
    const res = await client.put('/admin/realtime-config', { enabled });
    return res.data.data;
  },
};

export default api;
