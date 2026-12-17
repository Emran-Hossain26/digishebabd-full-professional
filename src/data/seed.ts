// Seed data — loaded on first run (or after "Reset to seed" in Admin → Settings → Backup).
// Everything here becomes fully editable from the admin panels afterwards.

import type {
  Category,
  Coupon,
  Expense,
  Faq,
  BlogPost,
  KeyPoolItem,
  Order,
  OrderItem,
  PageContent,
  PostComment,
  Product,
  SiteSettings,
  Testimonial,
  Ticket,
  User,
} from "@/data/types";
import { makeOrderCode, uid } from "@/data/ids";
import { DEFAULT_SHOWCASE } from "@/data/software-seed";

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const ago = (days: number, hour = 12) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, (days * 13) % 60, 0, 0);
  return d.toISOString();
};

const inDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
};

// ─── Categories ────────────────────────────────────────────────────────────

export const SEED_CATEGORIES: Category[] = [
  { id: "cat-os", name: "Operating Systems", icon: "monitor", description: "Genuine Windows licenses with lifetime activation", order: 1 },
  { id: "cat-office", name: "Office Suites", icon: "file-text", description: "Microsoft Office & productivity suites", order: 2 },
  { id: "cat-security", name: "Antivirus & Security", icon: "shield-check", description: "Protect every device with trusted security", order: 3 },
  { id: "cat-creative", name: "Creative Tools", icon: "palette", description: "Design, edit and create like a pro", order: 4 },
  { id: "cat-streaming", name: "Streaming Services", icon: "clapperboard", description: "Netflix, Spotify and more at local prices", order: 5 },
  { id: "cat-ai", name: "AI Tools", icon: "sparkles", description: "ChatGPT and premium AI subscriptions", order: 6 },
  { id: "cat-cloud", name: "Cloud Storage", icon: "cloud", description: "Google One and cloud backup plans", order: 7 },
];

// ─── Products (12-item starter catalog) ────────────────────────────────────

type P = Omit<Product, "images" | "featured" | "deal"> & Partial<Pick<Product, "images" | "featured" | "deal">>;

const P = (p: P): Product => ({
  images: [],
  featured: false,
  deal: false,
  ...p,
});

export const SEED_PRODUCTS: Product[] = [
  P({ id: "microsoft-365", name: "Microsoft 365 Personal", category: "Office Suites", brand: "Microsoft", short: "Word, Excel, PowerPoint, Outlook + 1TB OneDrive", description: "Full Microsoft 365 Personal subscription with premium Office apps across PC, Mac, tablet and phone, plus 1TB of OneDrive cloud storage and advanced security. Delivered as an official account upgrade or activation link within minutes of payment confirmation.", plans: [{ label: "1 Month", price: 549, old: 699 }, { label: "6 Months", price: 2499, old: 3199 }, { label: "1 Year", price: 4499, old: 5599 }], inStock: true, popularity: 98, addedAt: day(-89), gradient: "from-sale to-star", features: ["Word, Excel, PowerPoint & Outlook", "1TB OneDrive cloud storage", "Up to 5 devices signed in", "Ad-free email & advanced security"], featured: true, deal: true }),
  P({ id: "windows-11-pro", name: "Windows 11 Pro", category: "Operating Systems", brand: "Microsoft", short: "Genuine lifetime retail activation key", description: "Genuine Windows 11 Pro retail license key. One-time activation for one PC with BitLocker, Remote Desktop, Hyper-V and Windows Update support. Key and step-by-step activation guide delivered instantly after payment confirmation.", plans: [{ label: "Lifetime", price: 1199, old: 1399 }], inStock: true, popularity: 95, addedAt: day(-137), gradient: "from-primary to-deep", features: ["Lifetime license — never expires", "1 PC, retail activation", "Instant key + guide delivery", "Free upgrade path from Windows 10"], featured: true, deal: true }),
  P({ id: "windows-10-pro", name: "Windows 10 Pro", category: "Operating Systems", brand: "Microsoft", short: "Lifetime retail key", description: "Genuine Windows 10 Pro license key for one PC, upgradable to Windows 11 for free. Ideal for older machines and office desktops.", plans: [{ label: "Lifetime", price: 899, old: 1099 }], inStock: true, popularity: 80, addedAt: day(-264), gradient: "from-deep to-primary", features: ["Lifetime license", "1 PC", "Free Windows 11 upgrade"] }),
  P({ id: "adobe-creative-cloud", name: "Adobe Creative Cloud", category: "Creative Tools", brand: "Adobe", short: "All Apps: Photoshop, Illustrator, Premiere Pro & more", description: "Adobe Creative Cloud All Apps plan with 20+ creative apps including Photoshop, Illustrator, Premiere Pro, After Effects and 100GB cloud storage. Activated on your own email with full warranty for the plan duration.", plans: [{ label: "1 Month", price: 1299, old: 1699 }, { label: "6 Months", price: 5999, old: 7999 }, { label: "1 Year", price: 9999, old: 14299 }], inStock: true, popularity: 90, addedAt: day(-59), gradient: "from-sale to-primary", features: ["20+ Adobe apps", "100GB cloud storage", "Adobe Fonts & Portfolio", "Activated on your own email"], featured: true }),
  P({ id: "canva-pro", name: "Canva Pro", category: "Creative Tools", brand: "Canva", short: "Premium templates, brand kit, background remover", description: "Canva Pro unlocks 100M+ premium photos and templates, brand kits, magic resize, background remover and AI tools. Joined to our education/team plan — fastest delivery, usually under 15 minutes.", plans: [{ label: "1 Month", price: 149, old: 199 }, { label: "6 Months", price: 599, old: 899 }, { label: "1 Year", price: 999, old: 1499 }], inStock: true, popularity: 93, addedAt: day(-102), gradient: "from-primary to-star", features: ["100M+ premium assets", "Brand kit & magic resize", "Background remover + AI tools", "Invite on your own email"], deal: true }),
  P({ id: "netflix-premium", name: "Netflix Premium", category: "Streaming Services", brand: "Netflix", short: "4K Ultra HD, private profile", description: "Netflix Premium shared profile with 4K Ultra HD streaming and downloads. Private profile with your own PIN — no one else uses it. Replacement warranty for the full plan duration.", plans: [{ label: "1 Month", price: 449, old: 559 }, { label: "6 Months", price: 2499, old: 3199 }, { label: "1 Year", price: 4699, old: 6299 }], inStock: true, popularity: 97, addedAt: day(-178), gradient: "from-deep to-sale", features: ["4K Ultra HD + HDR", "Private profile with PIN", "Download & watch offline", "Full-duration warranty"], featured: true, deal: true }),
  P({ id: "spotify-premium", name: "Spotify Premium", category: "Streaming Services", brand: "Spotify", short: "Ad-free music, offline listening", description: "Spotify Premium individual plan: ad-free music, offline downloads and unlimited skips on your own account — upgraded, not shared.", plans: [{ label: "1 Month", price: 199, old: 249 }, { label: "6 Months", price: 1099 }, { label: "1 Year", price: 1999, old: 2599 }], inStock: true, popularity: 85, addedAt: day(-201), gradient: "from-primary to-deep", features: ["Ad-free unlimited music", "Offline downloads", "Upgraded on your own account"] }),
  P({ id: "eset-internet-security", name: "ESET Internet Security", category: "Antivirus & Security", brand: "ESET", short: "Antivirus, firewall & banking protection", description: "ESET Internet Security protects Windows, Mac and Android with antivirus, firewall, anti-phishing and secure banking protection. Genuine key with official activation.", plans: [{ label: "1 Device / 1 Year", price: 1299, old: 1749 }, { label: "3 Devices / 1 Year", price: 2699, old: 3499 }], inStock: true, popularity: 78, addedAt: day(-254), gradient: "from-star to-deep", features: ["Antivirus & firewall", "Secure banking protection", "Parental control", "Official ESET license key"] }),
  P({ id: "kaspersky-standard", name: "Kaspersky Standard", category: "Antivirus & Security", brand: "Kaspersky", short: "Lightweight real-time protection", description: "Kaspersky Standard gives real-time antivirus, performance optimisation and safe browsing for one PC.", plans: [{ label: "1 Device / 1 Year", price: 999, old: 1299 }], inStock: false, popularity: 60, addedAt: day(-294), gradient: "from-sale to-deep", features: ["Real-time antivirus", "Performance boost", "Safe browsing"] }),
  P({ id: "chatgpt-plus", name: "ChatGPT Plus", category: "AI Tools", brand: "OpenAI", short: "Advanced AI models, image generation, priority access", description: "ChatGPT Plus subscription with access to advanced models, image generation, file analysis and faster responses. Delivered on your own OpenAI account via upgrade invite.", plans: [{ label: "1 Month", price: 2499, old: 2999 }, { label: "3 Months", price: 7199 }], inStock: true, popularity: 96, addedAt: day(-40), gradient: "from-star to-primary", features: ["Advanced AI models", "Image generation & vision", "File uploads & analysis", "Priority access at peak times"], featured: true, deal: true }),
  P({ id: "google-one-2tb", name: "Google One 2TB", category: "Cloud Storage", brand: "Google", short: "2TB storage for Drive, Gmail & Photos", description: "Google One 2TB plan shared across Drive, Gmail and Photos, with family sharing for up to 5 members.", plans: [{ label: "1 Month", price: 399 }, { label: "1 Year", price: 3999, old: 4799 }], inStock: true, popularity: 70, addedAt: day(-122), gradient: "from-primary to-accent", features: ["2TB across Drive, Gmail & Photos", "Family sharing (5 members)", "Google Photos backup"] }),
  P({ id: "office-2021-pro", name: "Office 2021 Professional Plus", category: "Office Suites", brand: "Microsoft", short: "One-time purchase, lifetime", description: "Microsoft Office 2021 Professional Plus lifetime license for one PC: Word, Excel, PowerPoint, Outlook, Access and Publisher. No subscription, pay once and own forever.", plans: [{ label: "Lifetime", price: 1499, old: 1999 }], inStock: true, popularity: 82, addedAt: day(-216), gradient: "from-sale to-star", features: ["Lifetime license — no subscription", "Word, Excel, PowerPoint, Outlook", "Access & Publisher included", "1 PC activation"], deal: true }),
];

// ─── Users ─────────────────────────────────────────────────────────────────

export const SEED_USERS: User[] = [
  { id: "user_owner", name: "Md. Emran Hossain", email: "engremran.it@gmail.com", phone: "01924437817", passHash: "seed:Admin@123", role: "super_admin", blocked: false, createdAt: ago(300), balance: 0, points: 0, referralCode: "EMRAN-BOSS" },
  { id: "user_demo", name: "Demo Customer", email: "customer@demo.com", phone: "01811111111", passHash: "seed:Demo@123", role: "customer", blocked: false, createdAt: ago(60), balance: 500, points: 120, referralCode: "DEMO-FRIEND" },
];

// ─── Coupons ───────────────────────────────────────────────────────────────

export const SEED_COUPONS: Coupon[] = [
  { id: "WELCOME10", code: "WELCOME10", type: "percent", value: 10, minOrder: 300, usedCount: 0, active: true },
  { id: "SAVE50", code: "SAVE50", type: "fixed", value: 50, minOrder: 500, usedCount: 0, active: true, expiresAt: inDays(30) },
];

// ─── Testimonials ──────────────────────────────────────────────────────────

export const SEED_TESTIMONIALS: Testimonial[] = [
  { id: uid("tst"), name: "Rakib Hasan", role: "Freelancer, Dhaka", rating: 5, text: "Windows 11 Pro key delivery holo 5 minute e. Genuine key, activation successful first try. Highly recommended!", active: true },
  { id: uid("tst"), name: "Nusrat Jahan", role: "Student, Chattogram", rating: 5, text: "Canva Pro at only 149 taka — I didn't believe it first. But delivery was fast and it's still working after 3 months.", active: true },
  { id: uid("tst"), name: "Tanvir Ahmed", role: "IT Manager, Sylhet", rating: 4, text: "Bought 15 Office 2021 keys for our office. bKash payment, admin confirmed quickly, all keys worked. Good support on WhatsApp.", active: true },
  { id: uid("tst"), name: "Sadia Islam", role: "Content Creator", rating: 5, text: "ChatGPT Plus delivered on my own account within 20 minutes. This is now my go-to shop for all subscriptions.", active: true },
  { id: uid("tst"), name: "Mahmudul Karim", role: "Gamer, Rajshahi", rating: 5, text: "Netflix 4K profile with PIN, full warranty. When I had an issue after 2 months they replaced it same day. Trustworthy.", active: true },
];

// ─── FAQs ──────────────────────────────────────────────────────────────────

export const SEED_FAQS: Faq[] = [
  { id: uid("faq"), q: "How do I pay?", a: "Send money with bKash, Nagad or Rocket to the number shown at checkout, then enter your TrxID (transaction ID). You can also pay by card or order via WhatsApp.", order: 1, active: true },
  { id: uid("faq"), q: "How fast is delivery?", a: "Most products are delivered within 15–60 minutes after payment verification (9am–11pm). License keys are shown in My Account → My Orders and also messaged to you.", order: 2, active: true },
  { id: uid("faq"), q: "Are the products genuine?", a: "Yes. We sell genuine license keys and official subscription upgrades with full plan-duration warranty. If anything stops working, we replace it free.", order: 3, active: true },
  { id: uid("faq"), q: "What if my key doesn't work?", a: "Contact us on WhatsApp or the Contact page with your order code. We verify and replace within 24 hours, or refund 100% if we can't fix it.", order: 4, active: true },
  { id: uid("faq"), q: "Do I need an account to order?", a: "No — guest checkout is available. But creating a free account lets you track orders, store license keys and manage your wishlist.", order: 5, active: true },
  { id: uid("faq"), q: "Is there a refund policy?", a: "Yes — full refund if we fail to deliver or the product doesn't work and can't be replaced. See the Refund Policy page for details.", order: 6, active: true },
];

// ─── Blog posts ────────────────────────────────────────────────────────────

export const SEED_POSTS: BlogPost[] = [
  { id: uid("post"), slug: "how-to-activate-windows-11", title: "How to Activate Windows 11 Pro with a Retail Key", excerpt: "Bought a Windows 11 Pro key from us? Here is the exact step-by-step activation process, plus fixes for the two most common errors.", content: "Activating Windows 11 Pro takes about two minutes.\n\n## Step 1 — Open activation settings\nPress Windows + I → System → Activation → Change product key.\n\n## Step 2 — Enter your key\nPaste the key you received in My Orders (or from our delivery message) and click Activate.\n\n## Step 3 — Verify\nWindows will show a \"Windows is activated\" message. To double-check, run `slmgr /xpr` in Command Prompt.\n\n## Common errors\n\n**Error 0xC004C060** — the key was used on another device. Contact us with your order code and we'll replace it.\n\n**\"Key not valid\"** — make sure you're activating Windows 11 **Pro**, not Home. A Pro key won't activate Home edition.\n\nThat's it — your Windows is genuine and will receive lifetime updates.", tags: ["windows", "guide"], published: true, createdAt: ago(20) },
  { id: uid("post"), slug: "bkash-payment-guide", title: "Paying with bKash, Nagad & Rocket — Complete Guide", excerpt: "Every payment method we support, explained step by step — including how to find your TrxID and what to do if payment isn't confirmed.", content: "We accept bKash, Nagad, Rocket, cards and WhatsApp orders.\n\n## Mobile banking (bKash / Nagad / Rocket)\n\n1. Go to checkout and choose your method.\n2. **Send Money** (not Cash Out) to the number shown on screen.\n3. Copy the TrxID from the confirmation SMS.\n4. Paste the TrxID + your sender number in the form and place the order.\n\nOur team verifies payments within minutes (9am–11pm). You'll see the status change in **Track Order**.\n\n## Finding your TrxID\n\nAfter sending money you get an SMS like: \"You have sent Tk 1,199.00 to 017XXXXXXXX. TrxID: 9A7B2C3D4E\". The last part is your TrxID.\n\n## Card payments\n\nChoose Card at checkout — Visa & Mastercard supported. In sandbox mode no real money is charged; live gateway is coming soon.\n\n## Payment not confirmed?\n\nWait 10 minutes, then message us on WhatsApp with your order code and the TrxID screenshot. We'll sort it out right away.", tags: ["payment", "bkash", "guide"], published: true, createdAt: ago(12) },
  { id: uid("post"), slug: "genuine-vs-cheap-keys", title: "Genuine vs. Cheap Keys: How to Spot a Scam", excerpt: "Too-cheap Windows keys usually come from stolen or MSDN sources that die in months. Here's how to check what you're buying.", content: "If a \"lifetime Windows key\" costs 150 taka, ask where it came from.\n\n## The three types of cheap keys\n\n1. **Retail keys** — bought from Microsoft or distributors. Fully legal, lifetime, transferable. This is what we sell.\n2. **Volume/MSDN keys** — issued to companies, resold illegally. They work… until Microsoft blocks the whole batch.\n3. **Cracked \"KMS activators\"** — not keys at all. They often carry malware.\n\n## How to check your key\n\nRun `slmgr /dli` in Command Prompt — it shows the license channel. Retail is what you want.\n\n## Our promise\n\nEvery key we sell is retail or official upgrade, with full-duration replacement warranty. If it ever stops working, we replace it — free.", tags: ["safety", "windows"], published: true, createdAt: ago(5) },
  { id: "post-digiprint", slug: "digiprint-share-one-usb-printer", title: "DigiPrint: Share One USB Printer With Every PC in Your Office (Free and Open Source)", cover: "/images/digiprint/print-light.jpg", excerpt: "DigiPrint turns the PC with your USB printer into a print server. Right-click, Send to DigiPrint, preview, print. No IP printer and no drivers on every PC.", content: "A small office usually has **one printer on one USB cable**. So everyone walks to that PC, copies a file onto it and prints. Colour ink is wasted on pages that only needed black and white, and the person at that desk keeps getting interrupted.\n\nWe built **DigiPrint** to fix exactly this. It is free, open-source software for Windows, and it is a product of DigiSheba BD.\n\n![DigiPrint print workspace: preview every page, colour pages are marked automatically](/images/digiprint/print-light.jpg)\n\n## How it works\n\nOne PC is the **Host**: the PC the printer is plugged into. Every other PC is a **Client**.\n\n1. **Send.** Right-click a document and choose Send to, then DigiPrint. You can also drag it into the window.\n2. **Preview.** See every page. Colour pages are marked automatically, with a tip on how to save ink.\n3. **Print.** Choose colour or black and white, pages, copies and paper size, then press Print. The file is deleted afterwards.\n\n## What you get\n\n- **Any USB printer.** It works with any printer Windows can print to, and creates Color and Grayscale queues for you.\n- **Smart colour detection.** It finds the pages that really need colour so you stop wasting colour ink.\n- **Real preview.** PDF, Word, Excel, PowerPoint, images, text and HTML, with page range, copies and paper size.\n- **Bangla and Unicode.** It prints with the document's own fonts, and the Host warns you if a font is missing.\n- **Always-on Host.** One click turns off Sleep and USB suspend on the printer PC, so printing is always ready.\n- **Light and dark interface** that follows your Windows theme.\n\n![The Host console shows the network address, printer queues, engine status and a checklist](/images/digiprint/host-light.jpg)\n\n## Set up in a few minutes\n\n1. On the Host PC, install **DigiPrint Host Setup**, open the Host panel, create the Color and Grayscale queues and create a login.\n2. On each user PC, install **DigiPrint Client Setup**, enter the Host address, the username and the password, and press **Test Connection**.\n3. Right-click any file and choose Send to, then DigiPrint.\n\n![Client setup with a live three-step connection test](/images/digiprint/setup-light.jpg)\n\nYou need Windows 10 or 11 (or Server 2016 and newer) and a printer installed on the Host. Word, Excel and PowerPoint on the Host give the most faithful Office output. PDFs and images need nothing extra.\n\n## Privacy\n\nYour files travel **only over your local network**, are printed and are deleted. Nothing is uploaded to the internet. File names are redacted in logs, passwords are hashed and updates install only if they are digitally signed. By default DigiPrint sends only basic installation information so we can count installs and offer updates. You can switch that off during setup.\n\n## Free and open source\n\nDigiPrint is released under the GNU AGPL v3. You can read the code, build it yourself or run it as it is. Releases are built from the public repository by GitHub Actions.\n\n- [Download from GitHub Releases](https://github.com/Emran-Hossain26/DigiPrint-SMART-OFFICE-PRINTING-SYSTEM-/releases)\n- [Source code](https://github.com/Emran-Hossain26/DigiPrint-SMART-OFFICE-PRINTING-SYSTEM-)\n- [DigiPrint on the software page](https://digishebabd.vercel.app/software/digiprint)\n\n## Need it set up for you?\n\nDigiSheba BD can install DigiPrint for your office: the Host and every Client, the printer queues and a short training for your team. Yearly maintenance (AMC) is available too. A central dashboard for many offices is planned as a separate paid product.\n\nIf DigiPrint saves your office time, you can also [support the project](https://digishebabd.vercel.app/support).\n\n---\n\n## বাংলায় সংক্ষেপে\n\n**ডিজিপ্রিন্ট** একটি বিনামূল্যের ওপেন-সোর্স উইন্ডোজ সফটওয়্যার। প্রিন্টারওয়ালা পিসি হয় **হোস্ট**, আর অফিসের বাকি পিসি **ক্লায়েন্ট**। যেকোনো ফাইলে রাইট-ক্লিক করে Send to, DigiPrint বেছে নিন, প্রিভিউ দেখুন, কালার বা সাদা-কালো ঠিক করে প্রিন্ট দিন। আইপি প্রিন্টার বা প্রতিটি পিসিতে ড্রাইভার লাগে না। ফাইল শুধু আপনার লোকাল নেটওয়ার্কে যায় এবং প্রিন্টের পর মুছে যায়। আপনার অফিসে সেটআপ ও বার্ষিক মেইনটেন্যান্স চাইলে ডিজিশেবা বিডি-র সাথে যোগাযোগ করুন।", tags: ["DigiPrint", "Open source", "Office printing", "Windows"], published: true, createdAt: "2026-12-18T00:00:00.000Z" },
];

// ─── Editable content pages ────────────────────────────────────────────────

export const SEED_PAGES: PageContent[] = [
  { id: "about", slug: "about", title: "About Digital Sheba BD", updatedAt: day(-30), content: "Digital Sheba BD builds business software for Bangladeshi organisations and sells genuine digital licences and subscriptions. It was founded by [**Md. Emran Hossain**](https://emranhossain-it.vercel.app/), an IT infrastructure and operations professional with more than 13 years of experience.\n\n## What we do\n\n- **Business software** for HR and leave, office intranet, canteen, IT operations, internal communication and newspaper circulation, with live demos, Bangla and English interfaces, and installed or hosted deployment\n- **Digital products** such as Windows, Office, Adobe, Canva and AI subscriptions, paid with bKash, Nagad, Rocket or card\n\n## How we work\n\nWe design, build and support the software we sell, so changes and fixes do not wait on a third party. Pricing is agreed by contract once we understand your team, modules and hosting needs.\n\n## Founder\n\nSee the work behind these products on the [portfolio of Md. Emran Hossain](https://emranhossain-it.vercel.app/).\n\n---\n\nUse the demo form or the numbers on the Contact page to talk to us." },
  { id: "terms", slug: "terms", title: "Terms & Conditions", updatedAt: day(-30), content: "By using Digital Sheba BD you agree to these terms.\n\n## 1. Orders\n\nAn order becomes valid when payment is verified by our team (mobile banking) or the gateway (card). We may cancel any order that fails verification.\n\n## 2. Delivery\n\nDigital products are delivered to your account's My Orders page and, where applicable, to your email/WhatsApp. Delivery times are estimates, not guarantees.\n\n## 3. Acceptable use\n\nDo not resell shared subscriptions without permission, attempt chargebacks, or abuse coupons. Accounts doing so may be blocked.\n\n## 4. Pricing\n\nPrices are in BDT and may change without notice. The price shown at checkout is the price you pay.\n\n## 5. Liability\n\nOur liability for any order is limited to the amount paid for that order." },
  { id: "privacy", slug: "privacy", title: "Privacy Policy", updatedAt: day(-30), content: "Your privacy matters to us.\n\n## What we collect\n\n- Account details you give us: name, email, phone\n- Order details: items, payment references (TrxID / last 4 card digits)\n- Technical data needed to run the site (nothing sneaky)\n\n## What we never do\n\n- We never sell your data\n- We never see or store your full card number — only the last 4 digits\n\n## Data removal\n\nAsk us on the Contact page and we'll delete your account and order history within 7 days, keeping only what law requires." },
  { id: "refund", slug: "refund", title: "Refund & Replacement Policy", updatedAt: day(-30), content: "Every product carries a full plan-duration warranty.\n\n## Free replacement\n\nIf a key or subscription stops working during its validity period, we replace it free within 24 hours of verification.\n\n## Full refund\n\nWe refund 100% when:\n\n- We fail to deliver within 24 hours of payment confirmation\n- The product cannot be activated and no replacement is available\n- You were charged twice for the same order\n\n## How to claim\n\nSend your order code + a short description of the issue via the Contact page or WhatsApp. Claims are processed within 24 hours; refunds reach your bKash/Nagad/card within 3 working days.\n\n## Not refundable\n\n- Change of mind after a working key has been delivered\n- Products misused against the provider's terms (e.g. sharing a single-device key)" },
  { id: "how-to-order", slug: "how-to-order", title: "How to Order", updatedAt: day(-30), content: "Ordering takes about two minutes.\n\n## 1. Pick your product\n\nBrowse the shop, open a product and choose a plan (1 month, 1 year, lifetime…).\n\n## 2. Add to cart\n\nAdd more products if you like, then open the cart and apply a coupon if you have one.\n\n## 3. Checkout\n\nEnter your name, phone and email. Then choose how to pay:\n\n- **bKash / Nagad / Rocket** — send money to the number shown, paste your TrxID\n- **Card** — pay with Visa/Mastercard\n- **WhatsApp** — we confirm your order in chat\n\n## 4. Get your product\n\nAfter payment is verified, your license key or subscription details appear in **My Account → My Orders** — usually within 15–60 minutes." },
  { id: "payment-methods", slug: "payment-methods", title: "Payment Methods", updatedAt: day(-30), content: "We support every payment method popular in Bangladesh.\n\n## Mobile banking\n\n**bKash, Nagad, Rocket** — Send Money to our merchant number at checkout and paste your TrxID. Verified within minutes (9am–11pm).\n\n## Cards\n\n**Visa & Mastercard** accepted. Card checkout is currently in sandbox mode (no real charge) — the live gateway is being connected.\n\n## WhatsApp ordering\n\nPrefer to talk? Place the order and finish it on WhatsApp with our team.\n\n## Coming soon\n\nSSLCommerz and more bank cards. All prices in BDT (৳)." },
];

// ─── Sample orders (makes the dashboard/charts look alive) ─────────────────

type OrderSeed = { d: number; method: Order["payment"]["method"]; status: Order["status"]; pay: Order["payment"]["state"]; itemIdx: number[]; planIdx: number[]; qty: number[]; name: string; phone: string; email: string; userId?: string };

const ORDER_SEEDS: OrderSeed[] = [
  { d: 13, method: "bkash", status: "delivered", pay: "paid", itemIdx: [1], planIdx: [0], qty: [1], name: "Tanvir Ahmed", phone: "01712345678", email: "tanvir@example.com", userId: "user_demo" },
  { d: 13, method: "nagad", status: "delivered", pay: "paid", itemIdx: [5], planIdx: [0], qty: [1], name: "Nusrat Jahan", phone: "01812345678", email: "nusrat@example.com" },
  { d: 12, method: "card", status: "delivered", pay: "paid", itemIdx: [4], planIdx: [2], qty: [1], name: "Sadia Islam", phone: "01912345678", email: "sadia@example.com" },
  { d: 11, method: "bkash", status: "delivered", pay: "paid", itemIdx: [9], planIdx: [0], qty: [1], name: "Rakib Hasan", phone: "01612345678", email: "rakib@example.com" },
  { d: 10, method: "rocket", status: "delivered", pay: "paid", itemIdx: [2, 11], planIdx: [0, 0], qty: [1, 1], name: "Mahmudul Karim", phone: "01512345678", email: "mahmudul@example.com" },
  { d: 9, method: "bkash", status: "cancelled", pay: "failed", itemIdx: [6], planIdx: [0], qty: [1], name: "Imran Khan", phone: "01711122233", email: "imran@example.com" },
  { d: 8, method: "nagad", status: "delivered", pay: "paid", itemIdx: [0], planIdx: [1], qty: [1], name: "Farhana Akter", phone: "01822233344", email: "farhana@example.com" },
  { d: 7, method: "card", status: "delivered", pay: "paid", itemIdx: [3], planIdx: [0], qty: [1], name: "Shakib Al Hasan", phone: "01933344455", email: "shakib@example.com" },
  { d: 6, method: "bkash", status: "delivered", pay: "paid", itemIdx: [4, 5], planIdx: [0, 0], qty: [2, 1], name: "Jannatul Ferdous", phone: "01644455566", email: "jannatul@example.com" },
  { d: 5, method: "whatsapp", status: "confirmed", pay: "paid", itemIdx: [9], planIdx: [0], qty: [1], name: "Arif Chowdhury", phone: "01755566677", email: "arif@example.com" },
  { d: 4, method: "bkash", status: "delivered", pay: "paid", itemIdx: [1], planIdx: [0], qty: [2], name: "Mizanur Rahman", phone: "01866677788", email: "mizanur@example.com" },
  { d: 3, method: "nagad", status: "confirmed", pay: "paid", itemIdx: [7], planIdx: [1], qty: [1], name: "Ayesha Siddika", phone: "01977788899", email: "ayesha@example.com" },
  { d: 2, method: "card", status: "confirmed", pay: "paid", itemIdx: [10], planIdx: [1], qty: [1], name: "Hasibul Islam", phone: "01688899900", email: "hasibul@example.com" },
  { d: 1, method: "bkash", status: "pending", pay: "awaiting_verification", itemIdx: [5], planIdx: [0], qty: [1], name: "Mehedi Hasan", phone: "01799900011", email: "mehedi@example.com" },
  { d: 1, method: "nagad", status: "pending", pay: "awaiting_verification", itemIdx: [0], planIdx: [0], qty: [1], name: "Rubel Mia", phone: "01800011122", email: "rubel@example.com" },
  { d: 0, method: "bkash", status: "pending", pay: "awaiting_verification", itemIdx: [9], planIdx: [0], qty: [1], name: "Samiul Basir", phone: "01911122233", email: "samiul@example.com" },
  { d: 0, method: "rocket", status: "pending", pay: "awaiting_verification", itemIdx: [11], planIdx: [0], qty: [1], name: "Priya Saha", phone: "01622233344", email: "priya@example.com" },
];

const sampleNames = ORDER_SEEDS;

export function buildSeedOrders(): Order[] {
  return sampleNames.map((s, i) => {
    const items: OrderItem[] = s.itemIdx.map((pi, j) => {
      const prod = SEED_PRODUCTS[pi]!;
      const plan = prod.plans[s.planIdx[j] ?? 0]!;
      return {
        productId: prod.id,
        name: prod.name,
        plan: plan.label,
        qty: s.qty[j] ?? 1,
        price: plan.price,
        deliveryKey: s.pay === "paid" && s.status === "delivered" ? demoKey(prod.id, i) : undefined,
      };
    });
    const subtotal = items.reduce((t, it) => t + it.price * it.qty, 0);
    const created = ago(s.d, 9 + (i % 12));
    // subscription-style products get an expiry date for the Renewals module (F3)
    if (s.pay === "paid" && s.status === "delivered") {
      for (const it of items) {
        if (/netflix|spotify|microsoft 365|chatgpt|canva|google one/i.test(it.name)) {
          const exp = new Date(created);
          exp.setDate(exp.getDate() + 25 - Math.min(s.d, 24)); // some expire soon → renewal list demo
          it.expiresAt = exp.toISOString();
        }
      }
    }
    const order: Order = {
      id: uid("ord"),
      code: makeOrderCode(),
      userId: s.userId ?? null,
      customer: { name: s.name, phone: s.phone, email: s.email },
      items,
      subtotal,
      discount: 0,
      total: subtotal,
      payment: {
        method: s.method,
        state: s.pay,
        trxId: s.pay === "awaiting_verification" ? `${(i + 3).toString(36).toUpperCase()}8HK2L${i}0Q` : undefined,
        senderPhone: s.method === "bkash" || s.method === "nagad" || s.method === "rocket" ? s.phone : undefined,
        cardLast4: s.method === "card" ? "4242" : undefined,
        paidAt: s.pay === "paid" ? created : undefined,
      },
      status: s.status,
      createdAt: created,
      updatedAt: created,
    };
    return order;
  });
}

function demoKey(productId: string, i: number): string {
  const map: Record<string, string> = {
    "windows-11-pro": "W11PRO-",
    "windows-10-pro": "W10PRO-",
    "office-2021-pro": "O21PP-",
  };
  const pfx = map[productId] ?? "DSK-";
  const block = () => Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").padEnd(5, "X").slice(0, 5);
  return `${pfx}${block()}-${block()}-${block()}-${i}${block().slice(0, 4)}`;
}

// ─── Key pool starter stock (F1 — auto-delivery demo) ──────────────────────

function genKeys(prefix: string, count: number): KeyPoolItem[] {
  return Array.from({ length: count }, (_, i) => {
    const block = () =>
      Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").padEnd(5, "X").slice(0, 5);
    return {
      id: uid("key"),
      productId: prefix,
      key: `${prefix.toUpperCase().slice(0, 6)}-${block()}-${block()}-${String(i + 1).padStart(3, "0")}`,
      status: "available" as const,
      createdAt: ago(10),
    };
  });
}

export const SEED_KEY_POOL: KeyPoolItem[] = [
  ...genKeys("windows-11-pro", 15),
  ...genKeys("office-2021-pro", 10),
  ...genKeys("canva-pro", 25),
];

// ─── Sample expenses (F19) ─────────────────────────────────────────────────

export const SEED_EXPENSES: Expense[] = [
  { id: uid("exp"), category: "keys", amount: 8500, note: "Windows + Office key restock", date: day(20), createdAt: ago(20) },
  { id: uid("exp"), category: "ads", amount: 2000, note: "Facebook page boost", date: day(9), createdAt: ago(9) },
  { id: uid("exp"), category: "hosting", amount: 1200, note: "Domain + hosting renewal", date: day(3), createdAt: ago(3) },
];

// ─── Sample support ticket (F6) ────────────────────────────────────────────

export const SEED_TICKETS: Ticket[] = [
  {
    id: uid("tkt"),
    code: "TK-A1B2C3",
    userId: "user_demo",
    name: "Demo Customer",
    email: "customer@demo.com",
    subject: "Can I get ChatGPT Plus on my own account?",
    status: "answered",
    replies: [
      { by: "Demo Customer", role: "customer", text: "Hi, do you upgrade my own OpenAI account or give a shared one?", at: ago(3) },
      { by: "Support", role: "staff", text: "We upgrade your own account via official invite — safest method. Delivery within 30 minutes after payment.", at: ago(3) },
    ],
    createdAt: ago(3),
    updatedAt: ago(3),
  },
];

// ─── Sample blog comments (F33) ────────────────────────────────────────────

export const SEED_COMMENTS: PostComment[] = [
  { id: uid("cmt"), postId: "bkash-payment-guide", name: "Rakib", text: "Very helpful — the TrxID part confused me before. Thanks!", approved: true, createdAt: ago(8) },
];

// ─── Site settings defaults ────────────────────────────────────────────────

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "Digital Sheba BD",
  tagline: "Business software and digital products",
  contactPhone: "+8801924437817",
  contactEmail: "engremran.it@gmail.com",
  contactAddress: "Kawran Bazar, Dhaka",
  socials: { facebook: "https://facebook.com/digishebabd", youtube: "https://youtube.com/@digishebabd", whatsapp: "https://wa.me/8801924437817" },
  announcement: { enabled: true, text: "Digital products: use coupon WELCOME10 for 10% off your first order." },
  hero: {
    title: "Genuine Software & Subscriptions at Bangladesh Prices",
    subtitle: "Windows, Office, Adobe, Netflix, ChatGPT Plus and more — instant delivery after bKash, Nagad, Rocket or card payment. 100% genuine with full warranty.",
    ctaText: "Browse the Shop",
    image: undefined,
  },
  theme: { accent: "green", defaultMode: "light" },
  sections: { categories: true, deals: false, bestsellers: true, howitworks: false, testimonials: true, faq: true, blog: true, newsletter: true, recent: false },
  deals: { endsAt: inDays(3) },
  payments: {
    bkash: { enabled: true, number: "01700-000000", accountType: "Merchant" },
    nagad: { enabled: true, number: "01800-000000", accountType: "Merchant" },
    rocket: { enabled: true, number: "01900-000000-8", accountType: "Merchant" },
    whatsapp: { enabled: true, number: "8801924437817" },
    card: { enabled: true, sandbox: true, note: "Sandbox mode — no real money is charged. Live gateway (SSLCommerz) coming soon." },
    instructions: "Send Money (not Cash Out) to the number above, then copy the TrxID from the confirmation SMS and paste it here. We verify within minutes (9am–11pm).",
  },
  updatedAt: new Date().toISOString(),
  // ── extended (34-feature build) ──
  defaultLanguage: "en",
  currency: { enabled: false, usdRate: 122 },
  reseller: { enabled: true, discountPercent: 15, note: "Message us on WhatsApp to become an approved reseller." },
  referral: { enabled: true, friendPercent: 5, earnerPercent: 5 },
  loyalty: { enabled: true, pointsPer100: 1, redeemValue: 1 },
  wallet: { enabled: true },
  renewal: { enabled: true, daysBefore: 3 },
  notifyMe: { enabled: true },
  abandonedCart: { enabled: true, remindAfterHours: 6 },
  blogComments: { enabled: true },
  dailySummary: { enabled: false, sendTo: "" },
  autoBackup: { enabled: false, frequency: "daily", keep: 3 },
  integrations: {
    sms: { enabled: false, provider: "BulkSMSBD", apiKey: "", senderId: "" },
    whatsappApi: { enabled: false, phoneId: "", token: "" },
    livechat: { enabled: false, propertyId: "" },
    googleLogin: { enabled: false },
  },
  seo: { metaDescription: "Digital Sheba BD builds business software for Bangladeshi organisations (HRMS, office intranet, canteen, IT operations, newspaper circulation) and sells genuine digital licences and subscriptions.", ogImage: "/og-image.png", verification: "" },
  showcase: structuredClone(DEFAULT_SHOWCASE),
  rolePermissions: { staff: [], admin: [] },
};

export { uid };
