export type Language = "en" | "te" | "hi";

export type UserRole = "farmer" | "consumer" | "bulk" | "coordinator";

export type ProduceCategory = "vegetables" | "fruits";

export type ListingStatus = "active" | "sold_out" | "paused";

export type QuoteStatus = "pending" | "accepted" | "declined";

export type PoolStatus =
  | "open"
  | "accepted"
  | "picked_up"
  | "out_for_delivery"
  | "completed";

export type FulfillmentType = "self_pickup" | "transporter_delivery";

export type PaymentMethod = "online" | "cod";

export type PaymentStatus = "pending" | "paid" | "cod_pending" | "failed";

export type OrderStatus =
  | "placed"
  | "picked_up"
  | "out_for_delivery"
  | "ready_for_pickup"
  | "delivered"
  | "cancelled";

export type CodSettlementStatus =
  | "not_applicable"
  | "pending_collection"
  | "collected_by_coordinator"
  | "handed_over_eod"
  | "confirmed_by_farmer";

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string;
  village: string;
  mandal: string;
  business_name?: string | null;
  vehicle_type?: string | null;
  vehicle_number?: string | null;
  is_verified: boolean;
  language_pref: Language;
  created_at: string;
}

export interface DailyPrice {
  id: string;
  slug: string;
  item_name_en: string;
  item_name_te: string;
  item_name_hi: string;
  category: ProduceCategory;
  image_url: string;
  today_price_per_kg: number;
  price_date: string;
}

export interface Hotspot {
  id: string;
  name: string;
  mandal: string;
  district: string;
  address: string;
  base_vehicle_cost: number;
}

export interface ProduceListing {
  id: string;
  seller_id: string;
  seller_name: string;
  seller_role: "farmer" | "bulk";
  seller_verified: boolean;
  category: ProduceCategory;
  variety: string;
  price_per_kg: number;
  qty_available_kg: number;
  village: string;
  mandal: string;
  seller_phone: string;
  photo_url: string;
  cod_enabled: boolean;
  is_reseller_listing: boolean;
  status: ListingStatus;
  created_at: string;
}

export interface BulkQuotation {
  id: string;
  listing_id: string;
  variety: string;
  listing_price_per_kg: number;
  farmer_id: string;
  farmer_name: string;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  buyer_mandal: string;
  offered_price_per_kg: number;
  requested_qty_kg: number;
  note: string;
  status: QuoteStatus;
  created_at: string;
}

export interface PoolMember {
  id: string;
  pool_id: string;
  farmer_id: string;
  farmer_name: string;
  farmer_phone: string;
  village: string;
  weight_kg: number;
  joined_at: string;
}

export interface TransportPool {
  id: string;
  mandal: string;
  hotspot_id: string;
  hotspot_name: string;
  pickup_date: string;
  estimated_vehicle_cost: number;
  solo_transport_cost: number;
  total_weight_kg: number;
  coordinator_id: string | null;
  coordinator_name: string | null;
  coordinator_phone: string | null;
  coordinator_vehicle: string | null;
  status: PoolStatus;
  members: PoolMember[];
  created_at: string;
}

export interface Order {
  id: string;
  listing_id: string;
  variety: string;
  photo_url: string;
  seller_id: string;
  seller_name: string;
  seller_phone: string;
  seller_village: string;
  seller_mandal: string;
  is_reseller_listing: boolean;
  buyer_id: string;
  buyer_name: string;
  buyer_phone: string;
  buyer_role: "consumer" | "bulk";
  coordinator_id: string | null;
  coordinator_name: string | null;
  coordinator_phone: string | null;
  coordinator_vehicle: string | null;
  qty_kg: number;
  unit_price_per_kg: number;
  delivery_fee: number;
  total_amount: number;
  fulfillment: FulfillmentType;
  delivery_address: string;
  payment_method: PaymentMethod;
  payment_app?: string | null;
  payment_reference?: string | null;
  payment_status: PaymentStatus;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  order_status: OrderStatus;
  cod_settlement: CodSettlementStatus;
  cod_collected_at?: string | null;
  cod_settled_at?: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface CartItem {
  listing_id: string;
  qty_kg: number;
}

export interface MarketplaceState {
  profiles: Profile[];
  daily_prices: DailyPrice[];
  hotspots: Hotspot[];
  produce_listings: ProduceListing[];
  bulk_quotations: BulkQuotation[];
  transport_pools: TransportPool[];
  orders: Order[];
  notifications: NotificationItem[];
  carts: Record<string, CartItem[]>;
}
