import type {
  BulkQuotation,
  CartItem,
  FulfillmentType,
  MarketplaceState,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentMethod,
  ProduceCategory,
  ProduceListing,
  Profile,
  TransportPool,
} from "@/types/marketplace";
import { DELIVERY_FEE_INR, findHotspotById } from "./format";
import { loadState, saveState } from "./demo-store";
import { getCropFallbackImage, uploadProduceImage } from "./image-upload";
import { createSupabaseBrowserClient } from "./supabase/client";

function addNotification(
  state: MarketplaceState,
  userId: string,
  title: string,
  message: string
): void {
  const item: NotificationItem = {
    id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    user_id: userId,
    title,
    message,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  state.notifications.unshift(item);
}

export function getMarketplaceState(): MarketplaceState {
  return loadState();
}

export async function uploadCropPhoto(file: File): Promise<string> {
  return uploadProduceImage(file);
}

export function createListing(params: {
  seller: Profile;
  category: ProduceCategory;
  variety: string;
  price_per_kg: number;
  qty_available_kg: number;
  village: string;
  mandal: string;
  seller_phone: string;
  photo_url?: string;
  cod_enabled: boolean;
  is_reseller_listing?: boolean;
}): ProduceListing {
  const state = loadState();
  const matchedDaily = state.daily_prices.find(
    (d) => d.item_name_en.toLowerCase() === params.variety.toLowerCase()
  );
  const listing: ProduceListing = {
    id: `lst-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    seller_id: params.seller.id,
    seller_name: params.seller.business_name || params.seller.full_name,
    seller_role: params.seller.role === "bulk" ? "bulk" : "farmer",
    seller_verified: params.seller.is_verified,
    category: params.category,
    variety: params.variety.trim(),
    price_per_kg: Number(params.price_per_kg),
    qty_available_kg: Number(params.qty_available_kg),
    village: params.village.trim(),
    mandal: params.mandal,
    seller_phone: params.seller_phone.trim(),
    photo_url:
      params.photo_url ||
      matchedDaily?.image_url ||
      getCropFallbackImage(params.variety) ||
      "",
    cod_enabled: params.cod_enabled,
    is_reseller_listing: Boolean(params.is_reseller_listing),
    status: "active",
    created_at: new Date().toISOString(),
  };

  state.produce_listings.unshift(listing);
  saveState(state);
  return listing;
}

export function startTransportPool(params: {
  farmer: Profile;
  hotspotId: string;
  pickupDate: string;
  weightKg: number;
}): TransportPool {
  const state = loadState();
  const hotspot = findHotspotById(state.hotspots, params.hotspotId);
  const estimatedCost = hotspot?.base_vehicle_cost ?? 700;
  const soloCost = Math.round(estimatedCost * 0.6);
  const poolId = `pool-${Date.now()}`;
  const pool: TransportPool = {
    id: poolId,
    mandal: params.farmer.mandal,
    hotspot_id: hotspot?.id || params.hotspotId,
    hotspot_name: hotspot?.name || "Local Market Hotspot",
    pickup_date: params.pickupDate,
    estimated_vehicle_cost: estimatedCost,
    solo_transport_cost: soloCost,
    total_weight_kg: Number(params.weightKg),
    coordinator_id: null,
    coordinator_name: null,
    coordinator_phone: null,
    coordinator_vehicle: null,
    status: "open",
    members: [
      {
        id: `pm-${Date.now()}`,
        pool_id: poolId,
        farmer_id: params.farmer.id,
        farmer_name: params.farmer.full_name,
        farmer_phone: params.farmer.phone,
        village: params.farmer.village || params.farmer.mandal,
        weight_kg: Number(params.weightKg),
        joined_at: new Date().toISOString(),
      },
    ],
    created_at: new Date().toISOString(),
  };

  state.transport_pools.unshift(pool);
  state.profiles
    .filter((p) => p.role === "coordinator")
    .forEach((coord) => {
      addNotification(
        state,
        coord.id,
        "New Shared Pool Open",
        `${pool.mandal} → ${pool.hotspot_name} (${pool.total_weight_kg} kg) is open for pickup on ${pool.pickup_date}.`
      );
    });
  saveState(state);
  return pool;
}

export function joinTransportPool(params: {
  poolId: string;
  farmer: Profile;
  weightKg: number;
}): { ok: boolean; error?: string } {
  const state = loadState();
  const pool = state.transport_pools.find((p) => p.id === params.poolId);
  if (!pool) return { ok: false, error: "Pool not found." };
  if (pool.status !== "open") return { ok: false, error: "This pool is already dispatched." };
  if (pool.members.some((m) => m.farmer_id === params.farmer.id)) {
    return { ok: false, error: "You have already joined this pool." };
  }

  pool.members.push({
    id: `pm-${Date.now()}`,
    pool_id: pool.id,
    farmer_id: params.farmer.id,
    farmer_name: params.farmer.full_name,
    farmer_phone: params.farmer.phone,
    village: params.farmer.village || params.farmer.mandal,
    weight_kg: Number(params.weightKg),
    joined_at: new Date().toISOString(),
  });
  pool.total_weight_kg = pool.members.reduce((sum, m) => sum + m.weight_kg, 0);

  pool.members.forEach((member) => {
    if (member.farmer_id !== params.farmer.id) {
      addNotification(
        state,
        member.farmer_id,
        "Neighbor Joined Your Pool",
        `${params.farmer.full_name} added ${params.weightKg} kg to ${pool.hotspot_name}. Split cost per farmer dropped!`
      );
    }
  });
  saveState(state);
  return { ok: true };
}

export function acceptPoolByCoordinator(poolId: string, coordinator: Profile): { ok: boolean } {
  const state = loadState();
  const pool = state.transport_pools.find((p) => p.id === poolId);
  if (!pool) return { ok: false };

  pool.coordinator_id = coordinator.id;
  pool.coordinator_name = coordinator.full_name;
  pool.coordinator_phone = coordinator.phone;
  pool.coordinator_vehicle = [coordinator.vehicle_type, coordinator.vehicle_number]
    .filter(Boolean)
    .join(" · ");
  pool.status = "accepted";

  pool.members.forEach((member) => {
    addNotification(
      state,
      member.farmer_id,
      "Coordinator Accepted Your Pool",
      `${coordinator.full_name} (${coordinator.vehicle_number || "Transport"}) accepted the pickup to ${pool.hotspot_name}. Call: ${coordinator.phone}`
    );
  });
  saveState(state);
  return { ok: true };
}

export function updatePoolStatus(
  poolId: string,
  status: TransportPool["status"]
): { ok: boolean } {
  const state = loadState();
  const pool = state.transport_pools.find((p) => p.id === poolId);
  if (!pool) return { ok: false };
  pool.status = status;
  pool.members.forEach((member) => {
    addNotification(
      state,
      member.farmer_id,
      "Pool Status Updated",
      `Your shared load to ${pool.hotspot_name} is now: ${status.replaceAll("_", " ")}.`
    );
  });
  saveState(state);
  return { ok: true };
}

export function submitBulkQuotation(params: {
  listingId: string;
  buyer: Profile;
  offeredPricePerKg: number;
  requestedQtyKg: number;
  note: string;
}): { ok: boolean; error?: string } {
  const state = loadState();
  const listing = state.produce_listings.find((l) => l.id === params.listingId);
  if (!listing) return { ok: false, error: "Listing not found." };

  const quote: BulkQuotation = {
    id: `qt-${Date.now()}`,
    listing_id: listing.id,
    variety: listing.variety,
    listing_price_per_kg: listing.price_per_kg,
    farmer_id: listing.seller_id,
    farmer_name: listing.seller_name,
    buyer_id: params.buyer.id,
    buyer_name: params.buyer.business_name || params.buyer.full_name,
    buyer_phone: params.buyer.phone,
    buyer_mandal: params.buyer.mandal,
    offered_price_per_kg: Number(params.offeredPricePerKg),
    requested_qty_kg: Number(params.requestedQtyKg),
    note: params.note.trim(),
    status: "pending",
    created_at: new Date().toISOString(),
  };

  state.bulk_quotations.unshift(quote);
  addNotification(
    state,
    listing.seller_id,
    "New Bulk Price Quotation",
    `${quote.buyer_name} offered ₹${quote.offered_price_per_kg}/kg for ${quote.requested_qty_kg} kg of ${quote.variety}.`
  );
  saveState(state);
  return { ok: true };
}

export function respondToBulkQuotation(params: {
  quoteId: string;
  action: "accepted" | "declined";
}): { ok: boolean; error?: string } {
  const state = loadState();
  const quote = state.bulk_quotations.find((q) => q.id === params.quoteId);
  if (!quote) return { ok: false, error: "Quotation not found." };
  if (quote.status !== "pending") return { ok: false, error: "Quotation already handled." };

  quote.status = params.action;
  if (params.action === "declined") {
    addNotification(
      state,
      quote.buyer_id,
      "Bulk Quotation Declined",
      `${quote.farmer_name} declined your quote for ${quote.requested_qty_kg} kg of ${quote.variety}.`
    );
    saveState(state);
    return { ok: true };
  }

  const listing = state.produce_listings.find((l) => l.id === quote.listing_id);
  if (!listing) return { ok: false, error: "Listing no longer exists." };

  const newQty = Math.max(0, listing.qty_available_kg - quote.requested_qty_kg);
  listing.qty_available_kg = newQty;
  if (newQty === 0) listing.status = "sold_out";

  const amount = quote.offered_price_per_kg * quote.requested_qty_kg;
  const order: Order = {
    id: `ord-${Date.now().toString().slice(-5)}`,
    listing_id: listing.id,
    variety: listing.variety,
    photo_url: listing.photo_url,
    seller_id: listing.seller_id,
    seller_name: listing.seller_name,
    seller_phone: listing.seller_phone,
    seller_village: listing.village,
    seller_mandal: listing.mandal,
    is_reseller_listing: listing.is_reseller_listing,
    buyer_id: quote.buyer_id,
    buyer_name: quote.buyer_name,
    buyer_phone: quote.buyer_phone,
    buyer_role: "bulk",
    coordinator_id: null,
    coordinator_name: null,
    coordinator_phone: null,
    coordinator_vehicle: null,
    qty_kg: quote.requested_qty_kg,
    unit_price_per_kg: quote.offered_price_per_kg,
    delivery_fee: 0,
    total_amount: amount,
    fulfillment: "self_pickup",
    delivery_address: `Self-pickup from ${listing.village}, ${listing.mandal}`,
    payment_method: "cod",
    payment_status: "cod_pending",
    order_status: "ready_for_pickup",
    cod_settlement: "pending_collection",
    created_at: new Date().toISOString(),
  };
  state.orders.unshift(order);
  addNotification(
    state,
    quote.buyer_id,
    "Bulk Quotation Accepted",
    `${quote.farmer_name} accepted ₹${quote.offered_price_per_kg}/kg for ${quote.requested_qty_kg} kg of ${quote.variety}. Order #${order.id} created.`
  );
  saveState(state);
  return { ok: true };
}

export function getCart(userId: string): CartItem[] {
  const state = loadState();
  return state.carts[userId] ?? [];
}

export function setCartItemQty(userId: string, listingId: string, qtyKg: number): void {
  const state = loadState();
  const cart = state.carts[userId] ? [...state.carts[userId]] : [];
  const listing = state.produce_listings.find((l) => l.id === listingId);
  const maxQty = listing?.qty_available_kg ?? qtyKg;
  const clamped = Math.max(0, Math.min(qtyKg, maxQty));

  const idx = cart.findIndex((i) => i.listing_id === listingId);
  if (clamped === 0) {
    if (idx >= 0) cart.splice(idx, 1);
  } else if (idx >= 0) {
    cart[idx] = { listing_id: listingId, qty_kg: clamped };
  } else {
    cart.push({ listing_id: listingId, qty_kg: clamped });
  }
  state.carts[userId] = cart;
  saveState(state);
}

export function addToCart(userId: string, listingId: string, qtyKg: number): void {
  const current = getCart(userId);
  const existing = current.find((i) => i.listing_id === listingId);
  setCartItemQty(userId, listingId, (existing?.qty_kg ?? 0) + qtyKg);
}

export function placeCartOrders(params: {
  buyer: Profile;
  fulfillment: FulfillmentType;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  paymentApp?: string;
  paymentReference?: string | null;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}): { ok: boolean; orders: Order[]; error?: string } {
  const state = loadState();
  const cart = state.carts[params.buyer.id] ?? [];
  if (cart.length === 0) {
    return { ok: false, orders: [], error: "Cart is empty." };
  }

  const createdOrders: Order[] = [];
  const feePerOrder = params.fulfillment === "transporter_delivery" ? DELIVERY_FEE_INR : 0;

  // Assign default local coordinator when transporter delivery is chosen.
  const defaultCoord =
    params.fulfillment === "transporter_delivery"
      ? state.profiles.find((p) => p.role === "coordinator") ?? null
      : null;

  for (const item of cart) {
    const listing = state.produce_listings.find((l) => l.id === item.listing_id);
    if (!listing || listing.qty_available_kg < item.qty_kg) continue;

    listing.qty_available_kg = Math.max(0, listing.qty_available_kg - item.qty_kg);
    if (listing.qty_available_kg === 0) listing.status = "sold_out";

    const subtotal = listing.price_per_kg * item.qty_kg;
    const isOnline = params.paymentMethod === "online";

    const order: Order = {
      id: `ord-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`,
      listing_id: listing.id,
      variety: listing.variety,
      photo_url: listing.photo_url,
      seller_id: listing.seller_id,
      seller_name: listing.seller_name,
      seller_phone: listing.seller_phone,
      seller_village: listing.village,
      seller_mandal: listing.mandal,
      is_reseller_listing: listing.is_reseller_listing,
      buyer_id: params.buyer.id,
      buyer_name: params.buyer.business_name || params.buyer.full_name,
      buyer_phone: params.buyer.phone,
      buyer_role: params.buyer.role === "bulk" ? "bulk" : "consumer",
      coordinator_id: defaultCoord?.id ?? null,
      coordinator_name: defaultCoord?.full_name ?? null,
      coordinator_phone: defaultCoord?.phone ?? null,
      coordinator_vehicle: defaultCoord?.vehicle_number ?? null,
      qty_kg: item.qty_kg,
      unit_price_per_kg: listing.price_per_kg,
      delivery_fee: createdOrders.length === 0 ? feePerOrder : 0,
      total_amount: subtotal + (createdOrders.length === 0 ? feePerOrder : 0),
      fulfillment: params.fulfillment,
      delivery_address:
        params.fulfillment === "self_pickup"
          ? `Self-pickup from ${listing.village}, ${listing.mandal}`
          : params.deliveryAddress.trim(),
      payment_method: params.paymentMethod,
      payment_app: isOnline ? params.paymentApp || null : null,
      payment_reference: isOnline ? params.paymentReference || null : null,
      payment_status: isOnline ? "paid" : "cod_pending",
      razorpay_order_id: isOnline ? params.razorpayOrderId || null : null,
      razorpay_payment_id: isOnline ? params.razorpayPaymentId || null : null,
      order_status:
        params.fulfillment === "self_pickup" ? "ready_for_pickup" : "placed",
      cod_settlement: isOnline ? "not_applicable" : "pending_collection",
      created_at: new Date().toISOString(),
    };

    state.orders.unshift(order);
    createdOrders.push(order);

    const paySummary = isOnline
      ? params.paymentApp
        ? `Paid Online (${params.paymentApp})`
        : "Paid Online"
      : "COD";
    addNotification(
      state,
      listing.seller_id,
      "New Direct Order Received",
      `${order.buyer_name} ordered ${order.qty_kg} kg of ${order.variety} (${paySummary}).`
    );

    if (defaultCoord) {
      addNotification(
        state,
        defaultCoord.id,
        "New Delivery Assigned",
        `Pickup ${order.qty_kg} kg ${order.variety} from ${listing.seller_name} (${listing.village}) for ${order.buyer_name}.`
      );
    }
  }

  state.carts[params.buyer.id] = [];
  saveState(state);
  return { ok: true, orders: createdOrders };
}

export function payExistingBulkOrder(params: {
  orderId: string;
  paymentApp: string;
  paymentReference?: string | null;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}): { ok: boolean; error?: string } {
  const state = loadState();
  const order = state.orders.find((o) => o.id === params.orderId);
  if (!order) return { ok: false, error: "Order not found." };

  order.payment_method = "online";
  order.payment_status = "paid";
  order.payment_app = params.paymentApp;
  order.payment_reference = params.paymentReference || null;
  order.razorpay_order_id = params.razorpayOrderId || null;
  order.razorpay_payment_id = params.razorpayPaymentId || null;
  order.cod_settlement = "not_applicable";

  addNotification(
    state,
    order.seller_id,
    "Bulk Order Paid Online",
    `${order.buyer_name} paid ₹${order.total_amount} for ${order.qty_kg} kg ${order.variety} via ${params.paymentApp}.`
  );
  saveState(state);
  return { ok: true };
}

export function updateOrderStatusByCoordinator(params: {
  orderId: string;
  coordinator: Profile;
  nextStatus: OrderStatus;
  cashCollectedConfirmed?: boolean;
}): { ok: boolean; error?: string } {
  const state = loadState();
  const order = state.orders.find((o) => o.id === params.orderId);
  if (!order) return { ok: false, error: "Order not found." };

  if (
    params.nextStatus === "delivered" &&
    order.payment_method === "cod" &&
    !params.cashCollectedConfirmed
  ) {
    return { ok: false, error: "Please confirm COD cash collected before completing delivery." };
  }

  order.coordinator_id = params.coordinator.id;
  order.coordinator_name = params.coordinator.full_name;
  order.coordinator_phone = params.coordinator.phone;
  order.coordinator_vehicle = params.coordinator.vehicle_number || null;
  order.order_status = params.nextStatus;

  if (params.nextStatus === "delivered" && order.payment_method === "cod") {
    order.cod_settlement = "collected_by_coordinator";
    order.cod_collected_at = new Date().toISOString();
    addNotification(
      state,
      order.seller_id,
      "COD Cash Collected by Coordinator",
      `${params.coordinator.full_name} collected ₹${order.qty_kg * order.unit_price_per_kg} for order #${order.id}. EOD handover pending.`
    );
  }

  addNotification(
    state,
    order.buyer_id,
    "Order Status Updated",
    `Your order for ${order.qty_kg} kg ${order.variety} is now: ${params.nextStatus.replaceAll("_", " ")}.`
  );
  saveState(state);
  return { ok: true };
}

export function markSelfPickupCompleted(orderId: string): { ok: boolean } {
  const state = loadState();
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false };
  order.order_status = "delivered";
  if (order.payment_method === "cod") {
    order.cod_settlement = "confirmed_by_farmer";
    order.cod_settled_at = new Date().toISOString();
  }
  saveState(state);
  return { ok: true };
}

export function markFarmerCodHandedOverEod(farmerId: string, coordinator: Profile): number {
  const state = loadState();
  let totalHandedOver = 0;

  state.orders.forEach((order) => {
    if (
      order.seller_id === farmerId &&
      order.payment_method === "cod" &&
      order.cod_settlement === "collected_by_coordinator"
    ) {
      order.cod_settlement = "handed_over_eod";
      totalHandedOver += order.qty_kg * order.unit_price_per_kg;
    }
  });

  if (totalHandedOver > 0) {
    addNotification(
      state,
      farmerId,
      "COD Cash Handed Over (EOD)",
      `${coordinator.full_name} marked ₹${totalHandedOver} cash as handed over. Please confirm receipt in My Earnings.`
    );
    saveState(state);
  }
  return totalHandedOver;
}

export function confirmCodCashReceived(orderId: string): { ok: boolean } {
  const state = loadState();
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return { ok: false };
  order.cod_settlement = "confirmed_by_farmer";
  order.cod_settled_at = new Date().toISOString();
  order.payment_status = "paid";

  if (order.coordinator_id) {
    addNotification(
      state,
      order.coordinator_id,
      "EOD Settlement Confirmed",
      `${order.seller_name} confirmed receiving ₹${order.qty_kg * order.unit_price_per_kg} for order #${order.id}.`
    );
  }
  saveState(state);
  return { ok: true };
}

export function markAllNotificationsRead(userId: string): void {
  const state = loadState();
  state.notifications.forEach((n) => {
    if (n.user_id === userId) n.is_read = true;
  });
  saveState(state);
}

export async function updateProfileMandal(
  userId: string,
  mandalInput: string
): Promise<void> {
  const normalized = mandalInput.trim();
  const state = loadState();
  const profile = state.profiles.find((p) => p.id === userId);
  if (profile) {
    profile.mandal = normalized;
    saveState(state);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("rythusetu:session"));
    }
  }

  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("profiles")
        .update({ mandal: normalized })
        .eq("id", user.id);
    }
  }
}
