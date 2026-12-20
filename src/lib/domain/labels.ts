// Persian display labels for stored status values.

export const ROLE_LABELS: Record<string, string> = {
  OWNER: "مالک",
  ADMIN: "ادمین",
  SUPPORT: "پشتیبان",
  USER: "کاربر",
};

export const PERMISSION_LABELS: Record<string, string> = {
  catalog: "مدیریت کاتالوگ",
  orders: "مدیریت سفارش‌ها",
  payments: "تأیید مالی و بازپرداخت",
  sell_requests: "درخواست‌های فروش اکانت",
  tickets: "تیکت‌ها",
  users: "مشاهده کاربران",
  settings: "تنظیمات و محتوا",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PLACED: "ثبت‌شده",
  IN_REVIEW: "در حال بررسی",
  CONFIRMED: "تأییدشده",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغوشده",
  EXPIRED: "منقضی‌شده",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  NOT_COORDINATED: "هماهنگ‌نشده",
  AWAITING_PAYMENT: "در انتظار پرداخت",
  PENDING_REVIEW: "در انتظار بررسی",
  PAID: "پرداخت تأییدشده",
  NEEDS_FINANCE_REVIEW: "نیازمند رسیدگی مالی",
  REFUNDED: "بازپرداخت تأییدشده",
};

export const DELIVERY_STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: "شروع‌نشده",
  IN_PROGRESS: "در حال انجام",
  DELIVERED: "تحویل‌شده",
};

export const SELL_REQUEST_STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "ثبت‌شده",
  IN_REVIEW: "در حال بررسی",
  NEEDS_INFO: "نیازمند اطلاعات بیشتر",
  PRICE_OFFERED: "پیشنهاد قیمت ارسال‌شده",
  ACCEPTED: "پذیرفته‌شده",
  REJECTED: "ردشده",
  CLOSED: "بسته‌شده",
};

export const TICKET_STATUS_LABELS: Record<string, string> = {
  OPEN: "باز",
  ANSWERED: "پاسخ‌داده‌شده",
  WAITING_USER: "در انتظار پاسخ شما",
  CLOSED: "بسته",
};

export const TICKET_CATEGORY_LABELS: Record<string, string> = {
  GOLD_PURCHASE: "خرید گلد",
  ACCOUNT_PURCHASE: "خرید اکانت",
  ACCOUNT_SALE: "فروش اکانت به Titan Shop",
  ORDER_FOLLOWUP: "پیگیری سفارش",
  ACCOUNT_ISSUE: "مشکل حساب کاربری",
  OTHER: "سایر",
};

export const PUBLISH_STATUS_LABELS: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشرشده",
  ARCHIVED: "آرشیوشده",
};

export const SALE_STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "موجود",
  RESERVED: "رزروشده",
  SOLD: "فروخته‌شده",
};

export const CONTACT_LABELS: Record<string, string> = {
  TICKET: "تیکت داخل سایت",
  TELEGRAM: "تلگرام",
  DISCORD: "دیسکورد",
  EMAIL: "ایمیل",
  PHONE: "تماس با شماره موبایل",
};

export const PRODUCT_TYPE_LABELS: Record<string, string> = {
  GOLD: "گلد",
  ACCOUNT: "اکانت",
};
