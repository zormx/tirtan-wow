// Shared domain vocabulary. Values are stored as strings in SQLite and validated here.

export const ROLES = ["OWNER", "ADMIN", "SUPPORT", "USER"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "catalog", // games, gold offers, accounts
  "orders", // order status and delivery
  "payments", // financial approval and refunds (owner by default)
  "sell_requests", // account sale requests
  "tickets", // support tickets
  "users", // view users (role changes are owner-only)
  "settings", // site settings and content
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const DEFAULT_ADMIN_PERMISSIONS: Permission[] = ["catalog", "orders", "sell_requests", "tickets"];
export const DEFAULT_SUPPORT_PERMISSIONS: Permission[] = ["tickets", "sell_requests"];

export const PREFERRED_CONTACTS = ["TICKET", "TELEGRAM", "DISCORD", "EMAIL", "PHONE"] as const;

export const ORDER_KINDS = ["PURCHASE", "INQUIRY"] as const;
export const ORDER_STATUSES = ["PLACED", "IN_REVIEW", "CONFIRMED", "COMPLETED", "CANCELLED", "EXPIRED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "NOT_COORDINATED",
  "AWAITING_PAYMENT",
  "PENDING_REVIEW",
  "PAID",
  "NEEDS_FINANCE_REVIEW",
  "REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const DELIVERY_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "DELIVERED"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const RESERVATION_STATUSES = ["ACTIVE", "RELEASED", "EXPIRED", "CONSUMED"] as const;

export const PRODUCT_TYPES = ["GOLD", "ACCOUNT"] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const PUBLISH_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const SALE_STATUSES = ["AVAILABLE", "RESERVED", "SOLD"] as const;

export const SELL_REQUEST_STATUSES = [
  "SUBMITTED",
  "IN_REVIEW",
  "NEEDS_INFO",
  "PRICE_OFFERED",
  "ACCEPTED",
  "REJECTED",
  "CLOSED",
] as const;
export type SellRequestStatus = (typeof SELL_REQUEST_STATUSES)[number];

export const TICKET_CATEGORIES = [
  "GOLD_PURCHASE",
  "ACCOUNT_PURCHASE",
  "ACCOUNT_SALE",
  "ORDER_FOLLOWUP",
  "ACCOUNT_ISSUE",
  "OTHER",
] as const;
export const TICKET_STATUSES = ["OPEN", "ANSWERED", "WAITING_USER", "CLOSED"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const UPLOAD_KINDS = ["PUBLIC_PRODUCT", "PRIVATE_ATTACHMENT"] as const;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_FORM_IMAGES = 8;
export const MAX_IMAGE_DIMENSION = 6000;
export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;

export const PAGE_SIZE = 12;

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72; // bcrypt limit
