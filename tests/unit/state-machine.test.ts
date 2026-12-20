import { describe, expect, it } from "vitest";
import { canChangeOrderStatus, canChangePaymentStatus } from "@/features/orders/state-machine";

describe("order status transitions", () => {
  it("cannot complete an order until payment is confirmed and delivery is recorded", () => {
    const base = { from: "CONFIRMED" as const, to: "COMPLETED" as const };
    expect(canChangeOrderStatus({ ...base, paymentStatus: "NOT_COORDINATED", deliveryStatus: "DELIVERED" }).ok).toBe(false);
    expect(canChangeOrderStatus({ ...base, paymentStatus: "PAID", deliveryStatus: "NOT_STARTED" }).ok).toBe(false);
    expect(canChangeOrderStatus({ ...base, paymentStatus: "PAID", deliveryStatus: "DELIVERED" }).ok).toBe(true);
  });
  it("cannot cancel a paid order", () => {
    expect(
      canChangeOrderStatus({ from: "CONFIRMED", to: "CANCELLED", paymentStatus: "PAID", deliveryStatus: "NOT_STARTED" }).ok,
    ).toBe(false);
  });
  it("completed and cancelled orders are final", () => {
    expect(canChangeOrderStatus({ from: "COMPLETED", to: "CONFIRMED", paymentStatus: "PAID", deliveryStatus: "DELIVERED" }).ok).toBe(false);
    expect(canChangeOrderStatus({ from: "CANCELLED", to: "PLACED", paymentStatus: "NOT_COORDINATED", deliveryStatus: "NOT_STARTED" }).ok).toBe(false);
  });
});

describe("payment status transitions", () => {
  const ctx = { hasFirmPrice: true, hasActiveReservation: true, orderStatus: "CONFIRMED" as const };
  it("refuses payment for orders without a firm price", () => {
    expect(canChangePaymentStatus({ ...ctx, hasFirmPrice: false, from: "NOT_COORDINATED", to: "PAID" }).ok).toBe(false);
  });
  it("refuses to mark paid without an active reservation", () => {
    expect(canChangePaymentStatus({ ...ctx, hasActiveReservation: false, from: "AWAITING_PAYMENT", to: "PAID" }).ok).toBe(false);
  });
  it("refuses to mark paid on cancelled or expired orders", () => {
    expect(canChangePaymentStatus({ ...ctx, orderStatus: "EXPIRED", from: "AWAITING_PAYMENT", to: "PAID" }).ok).toBe(false);
  });
  it("allows the normal path", () => {
    expect(canChangePaymentStatus({ ...ctx, from: "AWAITING_PAYMENT", to: "PAID" }).ok).toBe(true);
  });
});
