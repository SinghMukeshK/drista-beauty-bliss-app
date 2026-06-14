export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | string;

export type Service = {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  icon?: string;
  is_free?: boolean;
  display_order?: number;
  status?: string;
  category?: string;
  duration?: string;
  price?: string;
  active?: boolean;
};

export type Booking = {
  id: string;
  service_id?: string;
  service?: Service | string;
  customerName?: string;
  staff?: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  booking_date?: string;
  booking_time?: string;
  date?: string;
  time?: string;
  amount?: string;
  status: BookingStatus;
  notes?: string;
  donation_id?: string;
  attachment_url?: string;
};

export type SalesOrderItem = {
  id: string;
  item_id: string;
  quantity: number;
  rate: number;
  amount: number;
  item?: { id: string; name: string; description?: string; selling_price?: number };
};

export type SalesOrder = {
  id: string;
  so_number: string;
  status: 'draft' | 'open' | 'in_progress' | 'completed' | 'billed' | 'cancelled' | string;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded' | string;
  order_source?: string;
  order_date?: string;
  scheduled_at?: string;
  notes?: string;
  subtotal?: number;
  total_amount?: number;
  customer_id?: string;
  customer?: { id: string; name: string; email?: string; phone?: string };
  items?: SalesOrderItem[];
  created_at?: string;
  updated_at?: string;
};

export type Product = {
  id: string;
  tenant_id?: string;
  name: string;
  sku?: string;
  description?: string;
  base_price?: number;
  selling_price?: number;
  purchase_price?: number;
  item_category?: 'goods' | 'service' | string;
  slug?: string;
  current_stock?: number;
  maintain_stock?: boolean;
  is_active?: boolean;
  metadata?: Record<string, any>;
  item_type?: { id: string; name: string; description?: string };
  images?: Array<{ id?: string; url: string; alt_text?: string; is_primary?: boolean; sort_order?: number }>;
  created_at?: string;
  updated_at?: string;
};

export type UserProfile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  tenant_id: string;
  role: string;
};

export type LoginResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: UserProfile;
};
