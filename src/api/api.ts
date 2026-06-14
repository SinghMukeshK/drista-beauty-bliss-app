import axios from 'axios';
import { Booking, Service, Product, SalesOrder, LoginResponse } from '../types';
import { API_BASE_URL, TENANT_ID } from '../config/apiConfig';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

export function setAuthToken(token?: string) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function setTenantId(tenantId?: string) {
  if (tenantId) {
    api.defaults.headers.common['Tenant-Id'] = tenantId;
  } else {
    delete api.defaults.headers.common['Tenant-Id'];
  }
}

if (TENANT_ID) {
  setTenantId(TENANT_ID);
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await api.post<{ success: boolean; data: LoginResponse }>('/auth/login', { email, password });
  return response.data.data;
}

export async function fetchBookings(page = 1, limit = 50): Promise<Booking[]> {
  const response = await api.get<{ success: boolean; data: Booking[] }>('/services/bookings', {
    params: { page, limit }
  });
  return response.data.data;
}

export async function fetchServices(): Promise<Service[]> {
  const response = await api.get<{ success: boolean; data: Service[] }>('/services');
  return response.data.data;
}

export async function fetchBookingById(bookingId: string): Promise<Booking> {
  const response = await api.get<{ success: boolean; data: Booking }>(`/services/bookings/${bookingId}`);
  return response.data.data;
}

export async function fetchServiceById(serviceId: string): Promise<Service> {
  const response = await api.get<{ success: boolean; data: Service }>(`/services/${serviceId}`);
  return response.data.data;
}

export async function fetchProducts(): Promise<Product[]> {
  const response = await api.get<{ success: boolean; data: Product[] }>('/ecommerce/products');
  return response.data.data;
}

export async function createProduct(payload: Partial<Product>): Promise<Product> {
  const response = await api.post<{ success: boolean; data: Product }>('/ecommerce/products', payload);
  return response.data.data;
}

export async function updateProduct(id: string, payload: Partial<Product>): Promise<Product> {
  const response = await api.put<{ success: boolean; data: Product }>(`/ecommerce/products/${id}`, payload);
  return response.data.data;
}

export async function uploadImage(file: any, module: string = 'services'): Promise<{ url: string; key: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post<{ success: boolean; data: any }>(`/upload/${module}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data.data;
}

export async function fetchSalesOrders(): Promise<SalesOrder[]> {
  const response = await api.get<{ success: boolean; data: SalesOrder[] }>('/erp/sales-order');
  return response.data.data;
}

export async function updateSalesOrderStatus(soId: string, status: string): Promise<SalesOrder> {
  const response = await api.put<{ success: boolean; data: SalesOrder }>(`/erp/sales-order/${soId}`, { status });
  return response.data.data;
}

export async function createService(payload: Partial<Service>): Promise<Service> {
  const response = await api.post<{ success: boolean; data: Service }>('/services', payload);
  return response.data.data;
}

export async function bookService(payload: {
  name: string;
  phone: string;
  service: string;
  product_ids?: string[];
  email?: string;
  date?: string;
  time?: string;
  notes?: string;
}): Promise<any> {
  const response = await api.post<{ success: boolean; data: any }>('/ecommerce/appointments', payload);
  return response.data.data;
}

export async function lookupCustomerByPhone(phone: string): Promise<{ id: string; name: string; email?: string; phone?: string } | null> {
  const response = await api.get<{ success: boolean; data: any[] }>('/billing/customers', {
    params: { search: phone, limit: 1 }
  });
  const rows = response.data.data;
  return rows && rows.length > 0 ? rows[0] : null;
}

export async function updateBookingStatus(bookingId: string, status: string): Promise<Booking> {
  const response = await api.patch<{ success: boolean; data: Booking }>(`/services/bookings/${bookingId}/status`, { status });
  return response.data.data;
}

export async function fetchTenantProfile(): Promise<any> {
  const response = await api.get<{ success: boolean; data: any }>('/tenants/profile');
  return response.data.data;
}
