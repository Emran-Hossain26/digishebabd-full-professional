// Notification helpers (F17 SMS / F18 WhatsApp / email) — queue everything in
// the `outbox` collection. In local mode sends are SIMULATED and visible in
// Admin → Notifications; when a real provider is configured (Supabase mode +
// API keys in server functions), flip status to "sent" there.

import { db } from "@/data/store";
import type { Order, OutboxEntry } from "@/data/types";
import { uid } from "@/data/ids";

export async function queueOutbox(
  channel: OutboxEntry["channel"],
  to: string,
  template: string,
  text: string,
  orderId?: string,
): Promise<void> {
  const settings = db.getSettings();
  const configured =
    channel === "sms" ? settings.integrations.sms.enabled :
    channel === "whatsapp" ? settings.integrations.whatsappApi.enabled :
    true; // email simulated always in local mode
  const entry: OutboxEntry = {
    id: uid("obx"),
    channel,
    to,
    template,
    text,
    status: configured ? "simulated" : "simulated",
    orderId,
    at: new Date().toISOString(),
  };
  await db.put("outbox", entry);
}

/** Order confirmation message to the customer. */
export async function notifyOrderPlaced(order: Order): Promise<void> {
  const s = db.getSettings();
  if (!s.integrations.sms.enabled && !s.integrations.whatsappApi.enabled) return;
  const text = `${s.siteName}: Order ${order.code} placed. Total ৳${order.total.toLocaleString("en-US")} via ${order.payment.method}. Track: your order page.`;
  if (s.integrations.sms.enabled) await queueOutbox("sms", order.customer.phone, "order_placed", text, order.id);
  if (s.integrations.whatsappApi.enabled) await queueOutbox("whatsapp", order.customer.phone, "order_placed", text, order.id);
}

/** Delivery message including license keys. */
export async function notifyDelivered(order: Order): Promise<void> {
  const s = db.getSettings();
  if (!s.integrations.sms.enabled && !s.integrations.whatsappApi.enabled) return;
  const keys = order.items.filter((i) => i.deliveryKey).map((i) => `${i.name}: ${i.deliveryKey}`).join(" | ");
  const text = `${s.siteName}: Order ${order.code} DELIVERED. ${keys || "Check your account for details."}`;
  if (s.integrations.sms.enabled) await queueOutbox("sms", order.customer.phone, "order_delivered", text, order.id);
  if (s.integrations.whatsappApi.enabled) await queueOutbox("whatsapp", order.customer.phone, "order_delivered", text, order.id);
}

/** Renewal reminder (F3). */
export async function notifyRenewal(phone: string, name: string, product: string, code: string, daysLeft: number): Promise<void> {
  const s = db.getSettings();
  const text = `${s.siteName}: Hi ${name}, your ${product} (order ${code}) expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}. Renew now to stay protected!`;
  await queueOutbox("sms", phone, "renewal_reminder", text);
}
