// ─── Core entity types for DigiSheba BD ────────────────────────────────────
// These types are shared by both data adapters (localStorage & Supabase),
// so switching VITE_DATA_MODE never changes app code.

export type Role = "customer" | "reseller" | "staff" | "admin" | "super_admin";

export type Plan = { label: string; price: number; old?: number };

export type BundleItem = { productId: string; qty: number };

export type Product = {
  id: string;
  name: string;
  brand: string;
  category: string;
  short: string;
  description: string;
  features: string[];
  plans: Plan[];
  images: string[]; // image URLs; empty → gradient placeholder art
  gradient?: string; // tailwind gradient classes for placeholder art
  inStock: boolean;
  popularity: number; // 0–100, drives "best sellers"
  featured: boolean;
  deal: boolean;
  addedAt: string; // ISO date
  // ── extended (34-feature build) ──
  cost?: number; // your cost per unit → profit reports (F4)
  stock?: number; // real quantity; undefined = unlimited (F16)
  autoStock?: boolean; // derive in-stock from key pool availability (F1)
  sale?: { price: number; startsAt: string; endsAt: string }; // flash sale window (F11)
  crossSell?: string[]; // frequently-bought-together product ids (F13)
  videoUrl?: string; // YouTube embed URL (F29)
  isBundle?: boolean; // combo product (F8)
  bundleItems?: BundleItem[];
  nameBn?: string; // Bangla display name (F5)
  shortBn?: string;
};

export type Category = {
  id: string;
  name: string;
  icon: string; // icon key (see lib/icons.tsx); legacy emoji values fall back by id
  description?: string;
  order: number;
};

export type OrderItem = {
  productId: string;
  name: string;
  plan: string;
  qty: number;
  price: number; // unit price captured at purchase time
  deliveryKey?: string; // license key / credentials filled by admin on delivery
  expiresAt?: string; // subscription expiry for renewal reminders (F3)
};

export type OrderStatus = "pending" | "confirmed" | "delivered" | "cancelled";
export type PaymentMethod = "bkash" | "nagad" | "rocket" | "card" | "whatsapp" | "wallet";
export type PaymentState = "unpaid" | "awaiting_verification" | "paid" | "failed";

export type Order = {
  id: string;
  code: string; // DS-YYMMDD-XXXX, shown to customer
  userId: string | null; // null → guest checkout
  customer: {
    name: string;
    phone: string;
    email: string;
    note?: string;
  };
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  couponCode?: string;
  payment: {
    method: PaymentMethod;
    state: PaymentState;
    trxId?: string; // mobile banking transaction id
    senderPhone?: string;
    cardLast4?: string;
    paidAt?: string; // ISO datetime when admin confirmed / gateway succeeded
  };
  status: OrderStatus;
  adminNote?: string;
  deliveryNote?: string;
  createdAt: string;
  updatedAt: string;
  // ── extended ──
  resellerDiscount?: number; // ৳ saved via reseller pricing (F2)
  pointsRedeemed?: number; // loyalty points spent (F10)
  pointsEarned?: number; // loyalty points granted on payment (F10)
  referralCode?: string; // referral code applied at checkout (F9)
  gift?: { recipientEmail: string; message?: string }; // F14
};

// ─── Key pool (F1: auto-delivery) ──────────────────────────────────────────

export type KeyPoolItem = {
  id: string;
  productId: string;
  key: string;
  status: "available" | "sold";
  orderId?: string;
  createdAt: string;
  soldAt?: string;
};

// ─── Support tickets (F6) ──────────────────────────────────────────────────

export type TicketReply = { by: string; role: "customer" | "staff"; text: string; at: string };

export type Ticket = {
  id: string;
  code: string; // TK-XXXXXX
  userId: string | null;
  name: string;
  email: string;
  orderId?: string;
  subject: string;
  status: "open" | "answered" | "closed";
  replies: TicketReply[];
  createdAt: string;
  updatedAt: string;
};

// ─── Wallet (F7) / loyalty (F10) / referral (F9) ledger ────────────────────

export type LedgerEntry = {
  id: string;
  userId: string;
  kind: "deposit" | "purchase" | "refund" | "commission" | "points_redeem" | "points_earn" | "adjust";
  amount: number; // ৳ for wallet kinds; points for point kinds
  note?: string;
  orderId?: string;
  at: string;
};

// ─── Expenses (F19) ────────────────────────────────────────────────────────

export type Expense = {
  id: string;
  category: "keys" | "ads" | "hosting" | "tools" | "other";
  amount: number;
  note?: string;
  date: string; // ISO date
  createdAt: string;
};

// ─── Notification outbox (F17/F18 simulated sends) ─────────────────────────

export type OutboxEntry = {
  id: string;
  channel: "sms" | "email" | "whatsapp";
  to: string;
  template: string; // e.g. "order_confirmed", "renewal_reminder"
  text: string;
  status: "simulated" | "sent" | "failed";
  orderId?: string;
  at: string;
};

// ─── Stock alerts (F12) & cart snapshots (F15) & comments (F33) ────────────

export type StockAlert = { id: string; productId: string; contact: string; userId?: string; notified: boolean; createdAt: string };

export type CartSnapshot = {
  id: string;
  contact?: string; // email/phone if known
  userId?: string;
  items: { productId: string; name: string; plan: string; qty: number; price: number }[];
  value: number;
  reminded: boolean;
  updatedAt: string;
};

export type PostComment = {
  id: string;
  postId: string;
  name: string;
  userId?: string;
  text: string;
  approved: boolean;
  createdAt: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  passHash: string; // "sha256:<salt>:<hex>" | "seed:<plaintext>" for initial seeds
  role: Role;
  blocked: boolean;
  createdAt: string;
  // ── extended ──
  balance?: number; // ৳ wallet balance (F7)
  points?: number; // loyalty points (F10)
  referralCode?: string; // F9
  referredBy?: string;
  isReseller?: boolean; // F2 (kept for legacy role-independent flag)
  twoFactor?: { secret: string; enabled: boolean }; // F22
  permissions?: string[]; // per-module overrides (F20)
};

export type Coupon = {
  id: string; // === code (uppercase) — uniform PK for the data layer
  code: string; // uppercase, shown to customers
  type: "percent" | "fixed";
  value: number; // percent (1-100) or BDT amount
  minOrder: number;
  expiresAt?: string; // ISO date
  usageLimit?: number;
  usedCount: number;
  active: boolean;
};

export type Review = {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  approved: boolean;
  createdAt: string;
  photos?: string[]; // screenshot URLs (F34)
};

export type Testimonial = {
  id: string;
  name: string;
  role?: string; // e.g. "Freelancer, Dhaka"
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  active: boolean;
};

export type Faq = { id: string; q: string; a: string; order: number; active: boolean };

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  cover?: string;
  excerpt: string;
  content: string;
  tags: string[];
  published: boolean;
  createdAt: string;
};

export type PageContent = {
  id: string; // === slug
  slug: string; // about | terms | privacy | refund | how-to-order | payment-methods
  title: string;
  content: string;
  updatedAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
};

export type NewsletterSub = { id: string; email: string; createdAt: string };

/** One signed-in download of a product file (counted on the admin dashboard). */
export type DownloadEvent = {
  id: string;
  at: string;
  userId: string; // owner (RLS)
  userName: string;
  userEmail: string;
  softwareSlug: string;
  softwareName: string;
  file: string;
};

export type ActivityLog = {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail?: string;
};


// ─── Business software showcase ────────────────────────────────────────────

/** Bilingual text: every customer-facing software string exists in both languages. */
export type Bi = { en: string; bn: string };

export type SoftwareModule = { name: Bi; desc: Bi };
export type SoftwareBenefit = { title: Bi; text: Bi };
export type SoftwareFaq = { q: Bi; a: Bi };
export type SoftwarePlan = {
  id: string;
  label: Bi;
  billing: "one-time" | "monthly" | "yearly";
  price?: number; // BDT. Empty/undefined → "Contract for price"
  features: Bi[];
  highlight?: boolean;
};

/** Open-source info shown on a software page: licence, source, downloads and how to install. */
export type SoftwareOpenSource = {
  license: string; // e.g. "GNU AGPL v3"
  repoUrl: string;
  releasesUrl: string;
  downloads: { label: Bi; file: string; url: string }[]; // direct installer links
  verifyUrl?: string; // SHA256SUMS or similar
  steps: Bi[]; // how to download and install
  requirements: Bi[];
};

export type Software = {
  id: string; // === slug
  slug: string;
  name: Bi;
  category: Bi;
  tagline: Bi;
  summary: Bi;
  problem: Bi;
  marketValue: Bi; // why the product matters in the market
  modules: SoftwareModule[];
  benefits: SoftwareBenefit[];
  audience: Bi[];
  techStack: string[];
  faqs: SoftwareFaq[];
  plans: SoftwarePlan[];
  demoUrl: string; // e.g. /demos/hrms-leave-management.html (opens in a new tab)
  openSource?: SoftwareOpenSource; // optional; see OPEN_SOURCE_DEFAULTS for built-in products
  gallery?: string[]; // legacy: screenshots now live in src/data/gallery.ts; kept so older rows still show
  projectPath?: string; // admin-only note: where the source project lives
  icon: string; // icon key (lib/icons.tsx)
  status: "operational" | "ready" | "development";
  published: boolean;
  featured: boolean;
  order: number;
  metaTitle?: string;
  metaDescription?: string;
  updatedAt: string;
};

/** IT and digital service the company sells (support, networks, web, marketing...). Admin: Services. */
export type Service = {
  id: string; // === slug
  slug: string;
  group: Bi; // category shown as a section heading and filter
  name: Bi;
  tagline: Bi;
  summary: Bi;
  includes: Bi[]; // what the service covers
  benefits: { title: Bi; text: Bi }[];
  audience: Bi[];
  startingPrice?: number; // BDT. Empty/undefined -> "Contract for price"
  icon: string;
  published: boolean;
  featured: boolean;
  order: number;
  metaTitle?: string;
  metaDescription?: string;
  updatedAt: string;
};

export type LeadStatus = "new" | "contacted" | "demo" | "quote" | "won" | "lost";
export type Lead = {
  id: string;
  type: "demo" | "quote" | "enquiry";
  softwareId?: string;
  softwareName?: string;
  serviceId?: string;
  serviceName?: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  users?: string; // approximate team size
  message: string;
  status: LeadStatus;
  note?: string;
  createdAt: string;
};

// ─── Site settings (single editable object — the "super admin control") ────

export type AccentName = "green" | "blue" | "purple" | "orange";


export type ShowcaseSettings = {
  heroEyebrow: Bi;
  heroTitle: Bi;
  heroSubtitle: Bi;
  stats: { value: string; label: Bi }[];
  industries: Bi[];
  softwareTitle: Bi;
  softwareSubtitle: Bi;
  process: { title: Bi; text: Bi }[];
  why: { title: Bi; text: Bi }[];
  shopTitle: Bi;
  shopSubtitle: Bi;
  ctaTitle: Bi;
  ctaText: Bi;
  sections: { industries: boolean; software: boolean; process: boolean; why: boolean; shop: boolean; cta: boolean };
};

export type SiteSettings = {
  siteName: string;
  tagline: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  socials: { facebook?: string; youtube?: string; whatsapp?: string };
  announcement: { enabled: boolean; text: string };
  hero: { title: string; subtitle: string; ctaText: string; image?: string };
  theme: { accent: AccentName; defaultMode: "light" | "dark" };
  sections: Record<
    | "categories"
    | "deals"
    | "bestsellers"
    | "howitworks"
    | "testimonials"
    | "faq"
    | "blog"
    | "newsletter"
    | "recent",
    boolean
  >;
  deals: { endsAt: string }; // ISO datetime for homepage countdown
  payments: {
    bkash: { enabled: boolean; number: string; accountType: string };
    nagad: { enabled: boolean; number: string; accountType: string };
    rocket: { enabled: boolean; number: string; accountType: string };
    whatsapp: { enabled: boolean; number: string };
    card: { enabled: boolean; sandbox: boolean; note: string };
    instructions: string;
  };
  updatedAt: string;
  // ── extended (34-feature build) ──
  defaultLanguage: "en" | "bn"; // F5
  currency: { enabled: boolean; usdRate: number }; // F31 (1 USD = usdRate ৳)
  reseller: { enabled: boolean; discountPercent: number; note: string }; // F2
  referral: { enabled: boolean; friendPercent: number; earnerPercent: number }; // F9
  loyalty: { enabled: boolean; pointsPer100: number; redeemValue: number }; // F10
  wallet: { enabled: boolean }; // F7
  renewal: { enabled: boolean; daysBefore: number }; // F3
  notifyMe: { enabled: boolean }; // F12
  abandonedCart: { enabled: boolean; remindAfterHours: number }; // F15
  blogComments: { enabled: boolean }; // F33
  dailySummary: { enabled: boolean; sendTo: string }; // F21
  autoBackup: { enabled: boolean; frequency: "daily" | "weekly"; keep: number }; // F24
  integrations: {
    sms: { enabled: boolean; provider: string; apiKey: string; senderId: string }; // F17
    whatsappApi: { enabled: boolean; phoneId: string; token: string }; // F18
    livechat: { enabled: boolean; propertyId: string }; // F27
    googleLogin: { enabled: boolean }; // F32
  };
  seo: { metaDescription: string; ogImage: string; verification: string }; // F26
  showcase: ShowcaseSettings;
  // super-admin only switches for staff/admin capability (F20 matrix is per-role in settings too)
  rolePermissions: { staff: string[]; admin: string[] }; // module ids; empty = all
};

// ─── Collections map (drives the generic DataAdapter) ──────────────────────

// ─── Live chat between a signed-in user and the moderators ─────────────────

export type Chat = {
  id: string;
  userId: string; // owner (the customer); also the RLS owner column
  userName: string;
  userEmail: string;
  subject: string;
  status: "open" | "closed";
  assignedTo?: string; // moderator email
  lastMessageAt: string;
  lastBy: "user" | "staff";
  userRead: boolean; // the customer has seen the latest reply
  staffRead: boolean; // a moderator has seen the latest message
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  chatId: string;
  userId: string; // chat owner, copied for RLS
  by: string; // display name
  role: "user" | "staff";
  text: string;
  at: string;
};

export type Collections = {
  products: Product;
  categories: Category;
  orders: Order;
  users: User;
  coupons: Coupon;
  reviews: Review;
  testimonials: Testimonial;
  faqs: Faq;
  posts: BlogPost;
  pages: PageContent;
  messages: ContactMessage;
  subscribers: NewsletterSub;
  activity: ActivityLog;
  keyPool: KeyPoolItem;
  tickets: Ticket;
  ledger: LedgerEntry;
  expenses: Expense;
  outbox: OutboxEntry;
  stockAlerts: StockAlert;
  cartSnapshots: CartSnapshot;
  comments: PostComment;
  software: Software;
  services: Service;
  leads: Lead;
  chats: Chat;
  chatMessages: ChatMessage;
  downloads: DownloadEvent;
};

export type CollectionName = keyof Collections;

/** Every collection, in one place (store, local adapter and Supabase adapter all read this). */
export const COLLECTION_NAMES: CollectionName[] = [
  "products", "categories", "orders", "users", "coupons", "reviews",
  "testimonials", "faqs", "posts", "pages", "messages", "subscribers", "activity",
  "keyPool", "tickets", "ledger", "expenses", "outbox", "stockAlerts", "cartSnapshots", "comments",
  "software", "services", "leads", "chats", "chatMessages", "downloads",
];

/** Added after the first release; older backups may not contain them. */
export const OPTIONAL_COLLECTIONS: CollectionName[] = ["software", "services", "leads", "chats", "chatMessages", "downloads"];

export type DbDump = {
  app: "digisheba-bd";
  schemaVersion: number;
  exportedAt: string;
  data: { [K in CollectionName]: Collections[K][] };
  settings: SiteSettings;
};

export const SCHEMA_VERSION = 5;
