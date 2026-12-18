// Seed content for the Business Software showcase (English + Bangla).
// Everything here is editable afterwards in Admin → Software. Prices are left
// empty on purpose: an empty price renders as "Contract for price".
// Facts come from the owner's portfolio; client names are intentionally omitted.

import type { Bi, Software, SoftwareOpenSource, SoftwareFaq, SoftwarePlan, SoftwareModule, ShowcaseSettings } from "@/data/types";

const b = (en: string, bn: string): Bi => ({ en, bn });
const m = (n: Bi, d: Bi): SoftwareModule => ({ name: n, desc: d });

const NOW = "2026-12-01T00:00:00.000Z";

/** Default pricing blocks — no price set, so every card reads "Contract for price". */
function defaultPlans(slug: string): SoftwarePlan[] {
  return [
    {
      id: `${slug}-licence`,
      label: b("Licence + installation", "লাইসেন্স ও ইনস্টলেশন"),
      billing: "one-time",
      features: [
        b("Installed on your own server", "আপনার নিজস্ব সার্ভারে ইনস্টল"),
        b("Setup, data import and staff training", "সেটআপ, ডেটা ইমপোর্ট ও স্টাফ প্রশিক্ষণ"),
        b("Source-level handover options", "সোর্স-লেভেল হ্যান্ডওভারের সুযোগ"),
      ],
    },
    {
      id: `${slug}-hosted`,
      label: b("Hosted subscription", "হোস্টেড সাবস্ক্রিপশন"),
      billing: "monthly",
      highlight: true,
      features: [
        b("We host, back up and update it", "আমরা হোস্টিং, ব্যাকআপ ও আপডেট করি"),
        b("Support included", "সাপোর্ট অন্তর্ভুক্ত"),
        b("Scale users up or down", "ব্যবহারকারী বাড়ানো-কমানো যায়"),
      ],
    },
    {
      id: `${slug}-custom`,
      label: b("Enterprise customisation", "এন্টারপ্রাইজ কাস্টমাইজেশন"),
      billing: "one-time",
      features: [
        b("Custom modules and reports", "কাস্টম মডিউল ও রিপোর্ট"),
        b("Integration with your existing systems", "আপনার বিদ্যমান সিস্টেমের সাথে ইন্টিগ্রেশন"),
        b("Dedicated support agreement", "নির্দিষ্ট সাপোর্ট চুক্তি"),
      ],
    },
  ];
}

const commonFaqs = (name: Bi): SoftwareFaq[] => [
  {
    q: b(`Can ${name.en} be customised for our organisation?`, `আমাদের প্রতিষ্ঠানের জন্য কি ${name.bn} কাস্টমাইজ করা যায়?`),
    a: b(
      "Yes. Workflows, approval chains, reports and branding can be adapted to your process. Share your requirements and we will scope it.",
      "হ্যাঁ। ওয়ার্কফ্লো, অনুমোদনের ধাপ, রিপোর্ট ও ব্র্যান্ডিং আপনার প্রক্রিয়া অনুযায়ী মানিয়ে নেওয়া যায়। প্রয়োজন জানালে আমরা কাজের পরিধি ঠিক করে দেব।",
    ),
  },
  {
    q: b("Can it run on our own server?", "এটি কি আমাদের নিজস্ব সার্ভারে চালানো যায়?"),
    a: b(
      "Yes. You can run it on your own network for full control of your data, or choose our hosted subscription.",
      "হ্যাঁ। ডেটার পূর্ণ নিয়ন্ত্রণ রাখতে নিজস্ব নেটওয়ার্কে চালাতে পারেন, অথবা আমাদের হোস্টেড সাবস্ক্রিপশন নিতে পারেন।",
    ),
  },
  {
    q: b("Is the interface available in Bangla?", "ইন্টারফেস কি বাংলায় পাওয়া যায়?"),
    a: b(
      "Bangla and English are both supported so every employee can work in the language they prefer.",
      "বাংলা ও ইংরেজি দুটোই সমর্থিত, ফলে প্রতিটি কর্মী নিজের পছন্দের ভাষায় কাজ করতে পারেন।",
    ),
  },
  {
    q: b("How do I see it before deciding?", "সিদ্ধান্তের আগে কীভাবে দেখতে পারি?"),
    a: b(
      "Open the live demo from this page, or send a demo request and we will walk you through it.",
      "এই পেজ থেকে ডেমো খুলে দেখুন, অথবা ডেমো রিকোয়েস্ট পাঠান, আমরা আপনাকে সামনে বসিয়ে দেখাব।",
    ),
  },
  {
    q: b("What does it cost?", "এর মূল্য কত?"),
    a: b(
      "Pricing depends on the number of users, modules and hosting model, so it is agreed by contract. Request a quote and we reply with a clear proposal.",
      "মূল্য নির্ভর করে ব্যবহারকারীর সংখ্যা, মডিউল ও হোস্টিং ধরনের ওপর, তাই চুক্তির মাধ্যমে নির্ধারিত হয়। কোটেশন চাইলে আমরা স্পষ্ট প্রস্তাব পাঠাব।",
    ),
  },
];

const base = (s: Omit<Software, "faqs" | "plans" | "published" | "updatedAt" | "id" | "featured">): Software => ({
  id: s.slug,
  faqs: commonFaqs(s.name),
  plans: defaultPlans(s.slug),
  published: true,
  featured: false,
  updatedAt: NOW,
  ...s,
});

export const SEED_SOFTWARE: Software[] = [
  {
    ...base({
      slug: "office-management-controller",
      order: 1,
      icon: "building",
      status: "operational",
      name: b("Office Management Controller", "অফিস ম্যানেজমেন্ট কন্ট্রোলার"),
      category: b("Workplace", "ওয়ার্কপ্লেস"),
      tagline: b("One intranet for notices, requests and everyday office work.", "নোটিশ, আবেদন ও দৈনন্দিন অফিস কাজের জন্য একটি ইন্ট্রানেট।"),
      summary: b(
        "A centralised office platform with a public intranet landing page, an employee portal and administrative dashboards. Staff handle leave, requisitions, help desk and forms in one place instead of paper and chat groups.",
        "পাবলিক ইন্ট্রানেট ল্যান্ডিং পেজ, এমপ্লয়ি পোর্টাল ও অ্যাডমিন ড্যাশবোর্ডসহ কেন্দ্রীয় অফিস প্ল্যাটফর্ম। কাগজ ও চ্যাট গ্রুপের বদলে ছুটি, রিকুইজিশন, হেল্প ডেস্ক ও ফর্ম সবই এক জায়গায় সামলানো যায়।",
      ),
      problem: b(
        "Notices, directories, help requests, forms and internal communication were spread across paper files, messaging groups and spreadsheets, with no record of who approved what.",
        "নোটিশ, ডিরেক্টরি, সহায়তার অনুরোধ, ফর্ম ও অভ্যন্তরীণ যোগাযোগ কাগজের ফাইল, মেসেজিং গ্রুপ ও স্প্রেডশিটে ছড়িয়ে ছিল। কে কী অনুমোদন করেছে তার কোনো রেকর্ড থাকত না।",
      ),
      marketValue: b(
        "Most Bangladeshi organisations still run approvals through paper and chat. A single intranet removes repeated follow-ups, leaves an audit trail and gives HR and administration hours back every week.",
        "বাংলাদেশের অধিকাংশ প্রতিষ্ঠান এখনো কাগজ ও চ্যাটে অনুমোদন চালায়। একটি ইন্ট্রানেট বারবার ফলোআপ বন্ধ করে, অডিট ট্রেইল রাখে এবং এইচআর ও প্রশাসনের সময় বাঁচায়।",
      ),
      modules: [
        m(b("Notice board", "নোটিশ বোর্ড"), b("Publish circulars and announcements to everyone or a department.", "সবাইকে বা নির্দিষ্ট বিভাগকে সার্কুলার ও ঘোষণা পাঠান।")),
        m(b("Employee directory", "কর্মচারী ডিরেক্টরি"), b("Searchable contacts by name, department and designation.", "নাম, বিভাগ ও পদবি অনুযায়ী খোঁজার মতো যোগাযোগ তালিকা।")),
        m(b("Help desk", "হেল্প ডেস্ক"), b("Raise and track internal requests with status and ownership.", "অভ্যন্তরীণ অনুরোধ জমা দিন ও অবস্থা ট্র্যাক করুন।")),
        m(b("Leave application", "ছুটির আবেদন"), b("Apply, approve and keep a clear leave history.", "আবেদন, অনুমোদন ও ছুটির স্পষ্ট ইতিহাস।")),
        m(b("Requisitions", "রিকুইজিশন"), b("Request supplies and services through an approval chain.", "অনুমোদনের ধাপ মেনে সামগ্রী ও সেবার চাহিদা পাঠান।")),
        m(b("Pay slip", "পে-স্লিপ"), b("Employees view their own pay slips securely.", "কর্মীরা নিরাপদে নিজের পে-স্লিপ দেখতে পারেন।")),
        m(b("Asset list", "অ্যাসেট তালিকা"), b("See the equipment assigned to each employee.", "প্রত্যেক কর্মীকে বরাদ্দ করা সরঞ্জাম দেখুন।")),
        m(b("To-do and forms", "টু-ডু ও ফর্ম"), b("Personal task lists and downloadable office forms.", "ব্যক্তিগত কাজের তালিকা ও ডাউনলোডযোগ্য অফিস ফর্ম।")),
      ],
      benefits: [
        { title: b("Fewer follow-ups", "কম ফলোআপ"), text: b("Requests move through defined steps, so nobody chases signatures.", "অনুরোধ নির্দিষ্ট ধাপে এগোয়, তাই সই-এর পেছনে ছুটতে হয় না।") },
        { title: b("Clear accountability", "স্পষ্ট দায়বদ্ধতা"), text: b("Every approval is recorded with who, what and when.", "প্রতিটি অনুমোদন কে, কী ও কখন সহ রেকর্ড থাকে।") },
        { title: b("Works on your network", "আপনার নেটওয়ার্কেই চলে"), text: b("Runs on a local network, so internal data stays inside.", "লোকাল নেটওয়ার্কে চলে, তাই অভ্যন্তরীণ তথ্য ভেতরেই থাকে।") },
      ],
      audience: [b("Corporate offices", "কর্পোরেট অফিস"), b("Media houses", "মিডিয়া হাউস"), b("Factories and mills", "কারখানা ও মিল"), b("NGOs", "এনজিও")],
      techStack: ["PHP", "Laravel", "MySQL"],
      demoUrl: "/demos/office-management-controller.html",
    }),
    featured: true,
  },
  {
    ...base({
      slug: "hrms-leave-management",
      order: 2,
      icon: "users",
      status: "operational",
      name: b("Leave Management and HRMS", "লিভ ম্যানেজমেন্ট ও এইচআরএমএস"),
      category: b("Human Resources", "মানবসম্পদ"),
      tagline: b("Attendance, leave, overtime and payroll connected to your biometric devices.", "বায়োমেট্রিক ডিভাইসের সাথে যুক্ত উপস্থিতি, ছুটি, ওভারটাইম ও পেরোল।"),
      summary: b(
        "An HRMS that covers attendance records, shift swaps, punch logs, overtime, leave balances and payroll runs, with direct integration to ZKTeco terminals.",
        "উপস্থিতি রেকর্ড, শিফট পরিবর্তন, পাঞ্চ লগ, ওভারটাইম, ছুটির ব্যালান্স ও পেরোল রান নিয়ে পূর্ণাঙ্গ এইচআরএমএস, ZKTeco টার্মিনালের সাথে সরাসরি ইন্টিগ্রেশনসহ।",
      ),
      problem: b(
        "Leave requests, attendance records and payroll-linked HR workflows were handled manually, so month-end payroll depended on error-prone spreadsheets.",
        "ছুটির আবেদন, উপস্থিতি রেকর্ড ও পেরোলসংশ্লিষ্ট এইচআর কাজ হাতে হাতে হতো, ফলে মাস শেষের বেতন ভুলপ্রবণ স্প্রেডশিটের ওপর নির্ভর করত।",
      ),
      marketValue: b(
        "Payroll mistakes and attendance disputes cost every growing company time and trust. Pulling punches straight from the device into payroll removes manual entry, which is where most errors begin.",
        "বেতনের ভুল ও উপস্থিতি নিয়ে বিতর্ক প্রতিটি বর্ধিষ্ণু প্রতিষ্ঠানের সময় ও আস্থা নষ্ট করে। ডিভাইস থেকে সরাসরি পাঞ্চ এনে পেরোল করলে হাতে ডেটা এন্ট্রি বন্ধ হয়, আর বেশিরভাগ ভুল সেখান থেকেই শুরু হয়।",
      ),
      modules: [
        m(b("Attendance records", "উপস্থিতি রেকর্ড"), b("Daily presence, late and absence tracking per employee.", "প্রতিটি কর্মীর দৈনিক উপস্থিতি, দেরি ও অনুপস্থিতির হিসাব।")),
        m(b("Punch log", "পাঞ্চ লগ"), b("Raw device punches with anomaly review.", "ডিভাইসের কাঁচা পাঞ্চ, অসংগতি যাচাইসহ।")),
        m(b("Shift swaps", "শিফট পরিবর্তন"), b("Employees request swaps and managers approve in one step.", "কর্মীরা শিফট বদলের অনুরোধ করেন, ম্যানেজার এক ধাপে অনুমোদন দেন।")),
        m(b("Overtime", "ওভারটাইম"), b("Capture and approve overtime hours for payroll.", "পেরোলের জন্য ওভারটাইম ঘণ্টা সংগ্রহ ও অনুমোদন।")),
        m(b("Leave balances", "ছুটির ব্যালান্স"), b("Entitlements, usage and carry-over at a glance.", "প্রাপ্য, ব্যবহৃত ও জের এক নজরে।")),
        m(b("Payroll runs", "পেরোল রান"), b("Monthly payroll from attendance, leave and overtime.", "উপস্থিতি, ছুটি ও ওভারটাইম থেকে মাসিক পেরোল।")),
        m(b("Device integration", "ডিভাইস ইন্টিগ্রেশন"), b("Connects to ZKTeco terminals and ZKBio WDMS.", "ZKTeco টার্মিনাল ও ZKBio WDMS-এর সাথে সংযুক্ত।")),
      ],
      benefits: [
        { title: b("No manual punch entry", "হাতে পাঞ্চ এন্ট্রি নেই"), text: b("Punches flow from device to payroll automatically.", "ডিভাইস থেকে পাঞ্চ স্বয়ংক্রিয়ভাবে পেরোলে যায়।") },
        { title: b("Faster month-end", "দ্রুত মাস-শেষ"), text: b("Payroll is calculated from verified records, not retyped data.", "পেরোল যাচাইকৃত রেকর্ড থেকে হয়, নতুন করে টাইপ করা ডেটা থেকে নয়।") },
        { title: b("Transparent for staff", "কর্মীদের জন্য স্বচ্ছ"), text: b("Employees see their own balances and approvals.", "কর্মীরা নিজের ব্যালান্স ও অনুমোদন নিজেই দেখতে পান।") },
      ],
      audience: [b("Factories and garments", "কারখানা ও গার্মেন্টস"), b("Corporate offices", "কর্পোরেট অফিস"), b("Hospitals and schools", "হাসপাতাল ও স্কুল"), b("Media houses", "মিডিয়া হাউস")],
      techStack: ["PHP", "Laravel", "PostgreSQL", "ZKTeco"],
      demoUrl: "/demos/hrms-leave-management.html",
    }),
    featured: true,
  },
  base({
    slug: "canteen-management",
    order: 3,
    icon: "utensils",
    status: "operational",
    name: b("Canteen Management Software", "ক্যান্টিন ম্যানেজমেন্ট সফটওয়্যার"),
    category: b("Operations", "অপারেশন্স"),
    tagline: b("Menu, orders, subscriptions and dues for staff canteens.", "স্টাফ ক্যান্টিনের মেনু, অর্ডার, সাবস্ক্রিপশন ও বকেয়া।"),
    summary: b(
      "A digital canteen system with employee menu access, online ordering, subscriptions, dues tracking, a kitchen queue, POS and an administrative dashboard.",
      "কর্মীদের মেনু দেখা, অনলাইন অর্ডার, সাবস্ক্রিপশন, বকেয়া হিসাব, কিচেন কিউ, পিওএস ও অ্যাডমিন ড্যাশবোর্ডসহ ডিজিটাল ক্যান্টিন সিস্টেম।",
    ),
    problem: b(
      "Canteen ordering, dues and stock tracking were managed on paper, with no visibility for employees or administrators.",
      "ক্যান্টিনের অর্ডার, বকেয়া ও স্টক কাগজে লেখা হতো, কর্মী বা প্রশাসক কারও কাছেই পরিষ্কার চিত্র ছিল না।",
    ),
    marketValue: b(
      "A staff canteen is a daily cash-and-credit business. Tracking every meal and due digitally stops leakage, shortens queues and lets management see real consumption.",
      "স্টাফ ক্যান্টিন প্রতিদিনের নগদ ও বাকির ব্যবসা। প্রতিটি খাবার ও বকেয়া ডিজিটালি রাখলে ক্ষতি কমে, লাইন ছোট হয় এবং ব্যবস্থাপনা প্রকৃত ব্যবহার দেখতে পায়।",
    ),
    modules: [
      m(b("Employee menu", "কর্মীদের মেনু"), b("Daily menu with prices, visible to every employee.", "দাম সহ দৈনিক মেনু, প্রতিটি কর্মীর জন্য দৃশ্যমান।")),
      m(b("Online ordering", "অনলাইন অর্ডার"), b("Order from the desk and skip the queue.", "ডেস্ক থেকে অর্ডার দিন, লাইনে দাঁড়াতে হবে না।")),
      m(b("Subscriptions", "সাবস্ক্রিপশন"), b("Recurring meal plans for regular diners.", "নিয়মিত খাবার গ্রহণকারীদের জন্য মেয়াদি মিল প্ল্যান।")),
      m(b("Dues tracking", "বকেয়া হিসাব"), b("Per-employee credit ledger and salary-linked recovery.", "প্রতি কর্মীর বাকির খাতা ও বেতন-সংযুক্ত আদায়।")),
      m(b("Kitchen queue", "কিচেন কিউ"), b("Live order queue for the kitchen team.", "কিচেন টিমের জন্য লাইভ অর্ডার কিউ।")),
      m(b("POS", "পিওএস"), b("Fast counter billing for walk-in orders.", "কাউন্টারে সরাসরি বিক্রির দ্রুত বিলিং।")),
      m(b("Stock tracking", "স্টক ট্র্যাকিং"), b("Know what is used and what to buy next.", "কী ব্যবহার হয়েছে ও পরে কী কিনতে হবে জানুন।")),
      m(b("Admin dashboard", "অ্যাডমিন ড্যাশবোর্ড"), b("Daily sales, dues and consumption reports.", "দৈনিক বিক্রি, বকেয়া ও ব্যবহারের রিপোর্ট।")),
    ],
    benefits: [
      { title: b("Shorter queues", "ছোট লাইন"), text: b("Pre-ordering moves the wait from the counter to the kitchen.", "আগে অর্ডার দিলে অপেক্ষা কাউন্টার থেকে কিচেনে সরে যায়।") },
      { title: b("Dues under control", "বকেয়া নিয়ন্ত্রণে"), text: b("Every credit meal is recorded against a named employee.", "বাকিতে খাওয়া প্রতিটি খাবার নির্দিষ্ট কর্মীর নামে লেখা থাকে।") },
      { title: b("Visible costs", "দৃশ্যমান খরচ"), text: b("Management sees consumption and cost per day.", "ব্যবস্থাপনা প্রতিদিনের ব্যবহার ও খরচ দেখতে পায়।") },
    ],
    audience: [b("Corporate canteens", "কর্পোরেট ক্যান্টিন"), b("Factories", "কারখানা"), b("Media houses", "মিডিয়া হাউস"), b("Educational institutions", "শিক্ষাপ্রতিষ্ঠান")],
    techStack: ["PHP", "Laravel", "MySQL"],
    demoUrl: "/demos/canteen-management.html",
  }),
  base({
    slug: "it-management-system",
    order: 4,
    icon: "server",
    status: "operational",
    name: b("IT Management System", "আইটি ম্যানেজমেন্ট সিস্টেম"),
    category: b("IT Operations", "আইটি অপারেশন্স"),
    tagline: b("A single system of record for assets, tickets and renewals.", "অ্যাসেট, টিকিট ও নবায়নের জন্য একটি কেন্দ্রীয় রেকর্ড।"),
    summary: b(
      "A comprehensive IT operations platform with 20 modules covering assets, inventory, service management, infrastructure records and IT administration.",
      "অ্যাসেট, ইনভেন্টরি, সার্ভিস ম্যানেজমেন্ট, ইনফ্রাস্ট্রাকচার রেকর্ড ও আইটি প্রশাসন নিয়ে ২০টি মডিউলের পূর্ণাঙ্গ আইটি অপারেশন্স প্ল্যাটফর্ম।",
    ),
    problem: b(
      "IT assets, inventory, tickets, repairs, gate passes, network records and vendor renewals had no single system of record.",
      "আইটি অ্যাসেট, ইনভেন্টরি, টিকিট, মেরামত, গেট পাস, নেটওয়ার্ক রেকর্ড ও ভেন্ডর নবায়নের কোনো একক রেকর্ড-ব্যবস্থা ছিল না।",
    ),
    marketValue: b(
      "IT teams lose hours searching for who has which device and when a licence expires. One register turns that into a search box and prevents expired renewals and untracked equipment.",
      "কার কাছে কোন ডিভাইস আছে বা কোন লাইসেন্স কবে শেষ হবে তা খুঁজতেই আইটি টিমের ঘণ্টা চলে যায়। একটি রেজিস্টার তা সার্চ বক্সে নামিয়ে আনে এবং মেয়াদ-উত্তীর্ণ নবায়ন ও হারানো সরঞ্জাম ঠেকায়।",
    ),
    modules: [
      m(b("Asset register", "অ্যাসেট রেজিস্টার"), b("Every device with owner, desk and status.", "মালিক, ডেস্ক ও অবস্থা সহ প্রতিটি ডিভাইস।")),
      m(b("Inventory", "ইনভেন্টরি"), b("Stock of spares and consumables.", "যন্ত্রাংশ ও ব্যবহার্য সামগ্রীর স্টক।")),
      m(b("Service tickets", "সার্ভিস টিকিট"), b("Log, assign and resolve IT requests.", "আইটি অনুরোধ নথিভুক্ত, বণ্টন ও সমাধান।")),
      m(b("Repairs", "মেরামত"), b("Track equipment sent for repair and its cost.", "মেরামতে পাঠানো সরঞ্জাম ও খরচের হিসাব।")),
      m(b("Gate passes", "গেট পাস"), b("Controlled movement of equipment in and out.", "সরঞ্জামের ভেতরে-বাইরে যাওয়া নিয়ন্ত্রিতভাবে।")),
      m(b("Network records", "নেটওয়ার্ক রেকর্ড"), b("IP, VLAN and switch-port documentation.", "আইপি, ভিল্যান ও সুইচ-পোর্টের নথি।")),
      m(b("Vendor renewals", "ভেন্ডর নবায়ন"), b("Licence and contract renewals with reminders.", "রিমাইন্ডার সহ লাইসেন্স ও চুক্তি নবায়ন।")),
      m(b("Reports", "রিপোর্ট"), b("Management-ready summaries across all modules.", "সব মডিউল জুড়ে ব্যবস্থাপনার জন্য প্রস্তুত সারসংক্ষেপ।")),
    ],
    benefits: [
      { title: b("Nothing untracked", "কিছুই অগোচরে নয়"), text: b("Every asset, ticket and renewal lives in one place.", "প্রতিটি অ্যাসেট, টিকিট ও নবায়ন এক জায়গায়।") },
      { title: b("No surprise expiries", "আকস্মিক মেয়াদোত্তীর্ণ নয়"), text: b("Renewals are flagged before they lapse.", "মেয়াদ শেষের আগেই নবায়ন চিহ্নিত হয়।") },
      { title: b("Audit ready", "অডিটের জন্য প্রস্তুত"), text: b("Hand over clean records to auditors and management.", "অডিটর ও ব্যবস্থাপনাকে পরিষ্কার রেকর্ড দিন।") },
    ],
    audience: [b("IT departments", "আইটি বিভাগ"), b("Media houses", "মিডিয়া হাউস"), b("Banks and finance", "ব্যাংক ও আর্থিক প্রতিষ্ঠান"), b("Large offices", "বড় অফিস")],
    techStack: ["PHP", "Laravel", "MySQL"],
    demoUrl: "/demos/it-management-system.html",
  }),
  base({
    slug: "mukto-monch",
    order: 5,
    icon: "message",
    status: "operational",
    name: b("Mukto Monch — Internal Social Platform", "মুক্ত মঞ্চ — অভ্যন্তরীণ সোশ্যাল প্ল্যাটফর্ম"),
    category: b("Workplace", "ওয়ার্কপ্লেস"),
    tagline: b("A private space for employees to share ideas, problems and solutions.", "কর্মীদের ভাবনা, সমস্যা ও সমাধান শেয়ার করার একটি ব্যক্তিগত মঞ্চ।"),
    summary: b(
      "An internal social platform with an anonymous posting option, polls, tags, categories, a leaderboard and community guidelines, designed for employee engagement.",
      "বেনামে পোস্টের সুযোগ, পোল, ট্যাগ, ক্যাটাগরি, লিডারবোর্ড ও কমিউনিটি গাইডলাইনসহ কর্মী-সম্পৃক্ততার জন্য তৈরি অভ্যন্তরীণ সোশ্যাল প্ল্যাটফর্ম।",
    ),
    problem: b(
      "Employees had no internal space to share ideas, problems and solutions across departments.",
      "বিভাগ জুড়ে ভাবনা, সমস্যা ও সমাধান শেয়ার করার মতো কোনো অভ্যন্তরীণ জায়গা কর্মীদের ছিল না।",
    ),
    marketValue: b(
      "Good ideas and honest feedback rarely travel up the hierarchy. A private platform with an anonymous option surfaces issues early and builds engagement without exposing company talk to public social media.",
      "ভালো ভাবনা ও সৎ মতামত সাধারণত উপরে পৌঁছায় না। বেনামে লেখার সুযোগসহ একটি ব্যক্তিগত প্ল্যাটফর্ম সমস্যা আগেই সামনে আনে এবং প্রতিষ্ঠানের আলোচনাকে পাবলিক সোশ্যাল মিডিয়ার বাইরে রেখে সম্পৃক্ততা বাড়ায়।",
    ),
    modules: [
      m(b("Community feed", "কমিউনিটি ফিড"), b("Posts, comments and reactions across departments.", "বিভাগ জুড়ে পোস্ট, মন্তব্য ও প্রতিক্রিয়া।")),
      m(b("Anonymous posting", "বেনামে পোস্ট"), b("Raise concerns without revealing identity.", "পরিচয় প্রকাশ না করে উদ্বেগ জানান।")),
      m(b("Polls", "পোল"), b("Quick pulse checks with live results.", "লাইভ ফলাফলসহ দ্রুত মত যাচাই।")),
      m(b("Categories and tags", "ক্যাটাগরি ও ট্যাগ"), b("Keep conversations organised and searchable.", "আলোচনা গোছানো ও খোঁজার উপযোগী রাখুন।")),
      m(b("Leaderboard", "লিডারবোর্ড"), b("Recognise the most helpful contributors.", "সবচেয়ে সহায়ক অবদানকারীদের স্বীকৃতি দিন।")),
      m(b("Community guidelines", "কমিউনিটি গাইডলাইন"), b("Clear rules that keep the space respectful.", "জায়গাটি সম্মানজনক রাখার স্পষ্ট নিয়ম।")),
    ],
    benefits: [
      { title: b("Honest feedback", "সৎ মতামত"), text: b("Anonymous posts let people speak up safely.", "বেনামি পোস্টে মানুষ নিরাপদে কথা বলতে পারে।") },
      { title: b("Cross-department ideas", "বিভাগ-পেরোনো ভাবনা"), text: b("Solutions found in one team reach every team.", "এক দলের পাওয়া সমাধান সব দলে পৌঁছায়।") },
      { title: b("Private by design", "ডিজাইনেই ব্যক্তিগত"), text: b("Runs on your own network, away from public platforms.", "আপনার নিজস্ব নেটওয়ার্কে চলে, পাবলিক প্ল্যাটফর্ম থেকে দূরে।") },
    ],
    audience: [b("Large organisations", "বড় প্রতিষ্ঠান"), b("Media houses", "মিডিয়া হাউস"), b("Factories", "কারখানা"), b("Universities", "বিশ্ববিদ্যালয়")],
    techStack: ["PHP", "MySQL"],
    demoUrl: "/demos/mukto-monch.html",
  }),
  {
    ...base({
      slug: "circulation-erp",
      order: 6,
      icon: "truck",
      status: "operational",
      name: b("Newspaper Circulation ERP", "নিউজপেপার সার্কুলেশন ইআরপি"),
      category: b("Media and Publishing", "মিডিয়া ও প্রকাশনা"),
      tagline: b("From the daily chalan to agent ledgers and bKash matching, end to end.", "দৈনিক চালান থেকে এজেন্ট লেজার ও বিকাশ ম্যাচিং, শুরু থেকে শেষ।"),
      summary: b(
        "A production-grade ERP built for a leading national daily. Route-wise chalans generate QR bundle stickers, drivers scan deliveries, agent bills and ledgers are computed automatically and bKash payments are matched to agents.",
        "একটি শীর্ষ জাতীয় দৈনিকের জন্য তৈরি প্রোডাকশন-গ্রেড ইআরপি। রুটভিত্তিক চালান থেকে কিউআর বান্ডিল স্টিকার তৈরি হয়, ড্রাইভাররা ডেলিভারি স্ক্যান করেন, এজেন্টের বিল ও লেজার স্বয়ংক্রিয়ভাবে হিসাব হয় এবং বিকাশ পেমেন্ট এজেন্টের সাথে মেলানো হয়।",
      ),
      problem: b(
        "Newspaper circulation runs on tight daily deadlines across dozens of routes, with printed copies, free copies, returns, cash and mobile payments all tracked by hand.",
        "পত্রিকা বিতরণ কয়েক ডজন রুটে কড়া দৈনিক সময়সীমায় চলে, আর ছাপা কপি, সৌজন্য কপি, ফেরত, নগদ ও মোবাইল পেমেন্ট সবই হাতে হিসাব করা হতো।",
      ),
      marketValue: b(
        "Print circulation is a high-volume, low-margin business where wasted copies and unrecovered agent dues directly cut profit. Automating chalans, scanning and collections reduces wastage and exposes overdue accounts early.",
        "প্রিন্ট সার্কুলেশন বেশি পরিমাণ ও কম মার্জিনের ব্যবসা, যেখানে অপচয় হওয়া কপি ও অনাদায়ী এজেন্ট বকেয়া সরাসরি লাভ কমায়। চালান, স্ক্যান ও আদায় স্বয়ংক্রিয় হলে অপচয় কমে এবং বকেয়া অ্যাকাউন্ট আগেই ধরা পড়ে।",
      ),
      modules: [
        m(b("Route chalan", "রুট চালান"), b("Daily chalans for 38 routes with paid, complimentary and extra copies.", "পেইড, সৌজন্য ও অতিরিক্ত কপিসহ ৩৮টি রুটের দৈনিক চালান।")),
        m(b("QR bundle stickers", "কিউআর বান্ডিল স্টিকার"), b("LIFO-ordered stickers so bundles load in delivery order.", "ডেলিভারির ক্রমে লোড করার জন্য LIFO ক্রমে সাজানো স্টিকার।")),
        m(b("Delivery scanning", "ডেলিভারি স্ক্যানিং"), b("Printed, dispatched and delivered chain with automatic SMS alerts.", "প্রিন্টেড, ডিসপ্যাচড ও ডেলিভারড ধাপ, স্বয়ংক্রিয় এসএমএস সতর্কতাসহ।")),
        m(b("Agent billing", "এজেন্ট বিলিং"), b("Monthly bills, return caps, credit limits and aging buckets.", "মাসিক বিল, ফেরতের সীমা, ক্রেডিট লিমিট ও বয়স-ভিত্তিক বকেয়া।")),
        m(b("Money receipts", "মানি রিসিট"), b("Receipt series with a duplicate guard.", "ডুপ্লিকেট প্রতিরোধসহ রিসিট সিরিজ।")),
        m(b("bKash auto-matching", "বিকাশ অটো-ম্যাচিং"), b("Reads merchant statements, matches wallets to agents and issues receipts.", "মার্চেন্ট স্টেটমেন্ট পড়ে ওয়ালেট এজেন্টের সাথে মিলিয়ে রিসিট দেয়।")),
        m(b("Agent ledgers", "এজেন্ট লেজার"), b("Billing summary, debit and credit statement and daily supply log, with Bangla WhatsApp notices.", "বিলিং সারসংক্ষেপ, ডেবিট-ক্রেডিট স্টেটমেন্ট ও দৈনিক সরবরাহ লগ, বাংলা হোয়াটসঅ্যাপ নোটিশসহ।")),
        m(b("Smart analytics", "স্মার্ট অ্যানালিটিক্স"), b("Print advisor to cut wastage and a radar for dormant dues.", "অপচয় কমাতে প্রিন্ট অ্যাডভাইজার এবং নিষ্ক্রিয় বকেয়ার রাডার।")),
        m(b("Super admin controls", "সুপার অ্যাডমিন নিয়ন্ত্রণ"), b("Role permissions, backups, theme and a sticker template studio.", "রোল পারমিশন, ব্যাকআপ, থিম ও স্টিকার টেমপ্লেট স্টুডিও।")),
      ],
      benefits: [
        { title: b("Less wastage", "কম অপচয়"), text: b("Print advice and scanning show where copies are lost.", "প্রিন্ট পরামর্শ ও স্ক্যানিং দেখায় কপি কোথায় হারাচ্ছে।") },
        { title: b("Faster collections", "দ্রুত আদায়"), text: b("Mobile payments are matched and receipted automatically.", "মোবাইল পেমেন্ট স্বয়ংক্রিয়ভাবে মিলিয়ে রিসিট হয়।") },
        { title: b("Traceable bundles", "ট্রেসযোগ্য বান্ডিল"), text: b("Every bundle has a status from press to agent.", "প্রেস থেকে এজেন্ট পর্যন্ত প্রতিটি বান্ডিলের অবস্থা থাকে।") },
      ],
      audience: [b("National and regional dailies", "জাতীয় ও আঞ্চলিক দৈনিক"), b("Magazine publishers", "ম্যাগাজিন প্রকাশক"), b("Distribution companies", "বিতরণ কোম্পানি")],
      techStack: ["NestJS", "Prisma", "PostgreSQL", "Redis", "Next.js", "TypeScript", "Docker"],
      demoUrl: "/demos/circulation-erp.html",
    }),
    featured: true,
  },
  base({
    slug: "smart-epaper",
    order: 7,
    icon: "newspaper",
    status: "ready",
    name: b("Smart Epaper", "স্মার্ট ই-পেপার"),
    category: b("Media and Publishing", "মিডিয়া ও প্রকাশনা"),
    tagline: b("A page-based digital edition with a publishing console.", "প্রকাশনা কনসোলসহ পেজভিত্তিক ডিজিটাল সংস্করণ।"),
    summary: b(
      "A digital newspaper solution with a page-based reading interface and a management console with a module studio and dashboards. Development is complete and it is ready to be published.",
      "পেজভিত্তিক পাঠ ইন্টারফেস এবং মডিউল স্টুডিও ও ড্যাশবোর্ডসহ ম্যানেজমেন্ট কনসোল নিয়ে ডিজিটাল নিউজপেপার সমাধান। ডেভেলপমেন্ট সম্পূর্ণ এবং প্রকাশের জন্য প্রস্তুত।",
    ),
    problem: b(
      "Print newspapers needed a digital presentation and management workflow for page-based e-paper publishing.",
      "প্রিন্ট পত্রিকার জন্য পেজভিত্তিক ই-পেপার প্রকাশের ডিজিটাল উপস্থাপনা ও ব্যবস্থাপনার একটি কর্মপ্রবাহ দরকার ছিল।",
    ),
    marketValue: b(
      "Readers increasingly expect the print edition on their phone. An e-paper extends the reach of the printed product, supports subscriptions and gives the publisher reader data that print never could.",
      "পাঠকেরা ক্রমেই ফোনে প্রিন্ট সংস্করণ আশা করেন। ই-পেপার ছাপা পণ্যের পরিসর বাড়ায়, সাবস্ক্রিপশন সমর্থন করে এবং প্রকাশককে এমন পাঠক-তথ্য দেয় যা ছাপায় কখনো সম্ভব ছিল না।",
    ),
    modules: [
      m(b("Page reader", "পেজ রিডার"), b("Read the edition page by page, exactly as printed.", "ছাপার মতোই সংস্করণ পেজ ধরে ধরে পড়ুন।")),
      m(b("Management console", "ম্যানেজমেন্ট কনসোল"), b("Upload and publish editions from one dashboard.", "একটি ড্যাশবোর্ড থেকে সংস্করণ আপলোড ও প্রকাশ করুন।")),
      m(b("Module studio", "মডিউল স্টুডিও"), b("Configure the modules of the publication without code.", "কোড ছাড়াই প্রকাশনার মডিউল কনফিগার করুন।")),
      m(b("Dashboards", "ড্যাশবোর্ড"), b("Edition status and reader activity at a glance.", "সংস্করণের অবস্থা ও পাঠক-কার্যক্রম এক নজরে।")),
    ],
    benefits: [
      { title: b("Print reach on mobile", "মোবাইলে প্রিন্টের পাঠক"), text: b("The exact printed page, readable on any phone.", "হুবহু ছাপা পেজ, যেকোনো ফোনে পড়ার উপযোগী।") },
      { title: b("Own your edition", "আপনার সংস্করণ আপনার হাতে"), text: b("Publish on your own domain and infrastructure.", "নিজস্ব ডোমেইন ও অবকাঠামোয় প্রকাশ করুন।") },
    ],
    audience: [b("National dailies", "জাতীয় দৈনিক"), b("Regional newspapers", "আঞ্চলিক পত্রিকা"), b("Magazine publishers", "ম্যাগাজিন প্রকাশক")],
    techStack: ["PHP", "Laravel"],
    demoUrl: "/demos/smart-epaper.html",
  }),
  {
    ...base({
      slug: "digiprint",
      order: 8,
      icon: "printer",
      status: "operational",
      name: b("DigiPrint: Smart Office Printing System", "ডিজিপ্রিন্ট: স্মার্ট অফিস প্রিন্টিং সিস্টেম"),
      category: b("IT Utilities (Open Source)", "আইটি ইউটিলিটি (ওপেন সোর্স)"),
      tagline: b("One USB printer. Every PC in your office.", "একটি ইউএসবি প্রিন্টার। অফিসের প্রতিটি পিসি।"),
      summary: b(
        "Free, open-source Windows software that turns the PC holding your USB printer into a print server. Every other PC gets a simple Send to DigiPrint option, with a real preview, automatic colour detection and Bangla font support. No IP printer and no drivers on every PC.",
        "বিনামূল্যের ওপেন-সোর্স উইন্ডোজ সফটওয়্যার, যা আপনার ইউএসবি প্রিন্টারের পিসিকে প্রিন্ট সার্ভার বানায়। অন্য সব পিসি পায় সহজ Send to DigiPrint অপশন, সঙ্গে আসল প্রিভিউ, স্বয়ংক্রিয় কালার শনাক্তকরণ ও বাংলা ফন্ট সাপোর্ট। আইপি প্রিন্টার বা প্রতিটি পিসিতে ড্রাইভারের দরকার নেই।",
      ),
      problem: b(
        "A small office usually has one printer on one USB cable. Everyone walks to that PC, copies files onto it, and colour ink is wasted on pages that only needed black and white.",
        "ছোট অফিসে সাধারণত একটি ইউএসবি তারে একটিমাত্র প্রিন্টার থাকে। সবাইকে সেই পিসির কাছে গিয়ে ফাইল কপি করে প্রিন্ট দিতে হয়, আর সাদা-কালো পাতাতেও দামি কালার কালি খরচ হয়।",
      ),
      marketValue: b(
        "Most small and mid-size offices cannot justify a network printer, yet they print every day. DigiPrint gives them shared printing and lower ink bills on the hardware they already own, and it stays free and open source.",
        "অধিকাংশ ছোট ও মাঝারি অফিস নেটওয়ার্ক প্রিন্টারের খরচ বহন করতে পারে না, অথচ প্রতিদিন প্রিন্ট করে। ডিজিপ্রিন্ট বিদ্যমান প্রিন্টারেই শেয়ারড প্রিন্টিং ও কম কালি খরচ দেয়, এবং এটি বিনামূল্যের ও ওপেন সোর্স।",
      ),
      modules: [
        m(b("Host (print server)", "হোস্ট (প্রিন্ট সার্ভার)"), b("The PC with the printer. Shows network, queues, engine status and an always-on checklist.", "প্রিন্টারওয়ালা পিসি। নেটওয়ার্ক, কিউ, ইঞ্জিনের অবস্থা ও সব-সময়-চালু চেকলিস্ট দেখায়।")),
        m(b("Client app", "ক্লায়েন্ট অ্যাপ"), b("Right-click any file, Send to DigiPrint. Connects to the Host in under a minute with a three-step test.", "যেকোনো ফাইলে রাইট-ক্লিক করে Send to DigiPrint। তিন ধাপের টেস্টসহ এক মিনিটেই হোস্টের সাথে সংযোগ।")),
        m(b("Smart colour detection", "স্মার্ট কালার শনাক্তকরণ"), b("Marks the pages that really need colour and offers one-click black and white to save ink.", "যে পাতায় সত্যিই কালার দরকার তা চিহ্নিত করে এবং কালি বাঁচাতে এক ক্লিকে সাদা-কালো করে।")),
        m(b("Real preview", "আসল প্রিভিউ"), b("PDF, Word, Excel, PowerPoint, images, text and HTML, with page range, copies and paper size.", "পিডিএফ, ওয়ার্ড, এক্সেল, পাওয়ারপয়েন্ট, ছবি, টেক্সট ও এইচটিএমএল, পেজ রেঞ্জ, কপি ও পেপার সাইজসহ।")),
        m(b("Bangla and Unicode printing", "বাংলা ও ইউনিকোড প্রিন্টিং"), b("Prints with the document's own fonts and warns on the Host if a font is missing.", "ডকুমেন্টের নিজস্ব ফন্টে প্রিন্ট হয় এবং কোনো ফন্ট না থাকলে হোস্টে জানায়।")),
        m(b("Privacy and signed updates", "প্রাইভেসি ও সাইনড আপডেট"), b("File names are redacted in logs, temp files are wiped, and updates install only if digitally signed.", "লগে ফাইলের নাম লুকানো থাকে, টেম্প ফাইল মুছে যায়, আর শুধু ডিজিটালি সাইনড আপডেটই ইনস্টল হয়।")),
      ],
      benefits: [
        { title: b("Share one printer, no extra hardware", "অতিরিক্ত হার্ডওয়্যার ছাড়াই একটি প্রিন্টার শেয়ার"), text: b("Works with any printer Windows can print to. Colour and Grayscale queues are created for you.", "উইন্ডোজ যে প্রিন্টারে প্রিন্ট করতে পারে সবগুলোতেই চলে। কালার ও গ্রেস্কেল কিউ নিজে থেকেই তৈরি হয়।") },
        { title: b("Lower ink bills", "কম কালি খরচ"), text: b("Colour is used only where a page needs it.", "যে পাতায় দরকার শুধু সেখানেই কালার ব্যবহার হয়।") },
        { title: b("Stays inside your office", "অফিসের বাইরে যায় না"), text: b("Files travel over your local network, are printed and are deleted. Nothing is uploaded to the internet.", "ফাইল শুধু আপনার লোকাল নেটওয়ার্কে যায়, প্রিন্ট হয় এবং মুছে যায়। ইন্টারনেটে কিছু আপলোড হয় না।") },
        { title: b("Free and open source", "ফ্রি ও ওপেন সোর্স"), text: b("AGPL-3.0, built from the public repository by GitHub Actions. Paid setup and AMC are optional.", "এজিপিএল-৩.০, পাবলিক রিপোজিটরি থেকে গিটহাব অ্যাকশনসে বিল্ড। পেইড সেটআপ ও এএমসি ঐচ্ছিক।") },
      ],
      audience: [b("Small offices with a USB printer", "ইউএসবি প্রিন্টারওয়ালা ছোট অফিস"), b("HR and admin desks", "এইচআর ও অ্যাডমিন ডেস্ক"), b("Shops, clinics and coaching centres", "দোকান, ক্লিনিক ও কোচিং সেন্টার")],
      techStack: ["Python", "FastAPI", "PyMuPDF", "pywebview", "SumatraPDF", "Inno Setup"],
      demoUrl: "/demos/digiprint.html",
      gallery: [
        "/images/digiprint/print-light.jpg",
        "/images/digiprint/setup-light.jpg",
        "/images/digiprint/host-light.jpg",
        "/images/digiprint/print-dark.jpg",
      ],
    }),
    featured: true,
    plans: [
      {
        id: "digiprint-free",
        label: b("Free download", "ফ্রি ডাউনলোড"),
        billing: "one-time",
        features: [
          b("Host and Client installers for Windows 10/11 and Server", "উইন্ডোজ ১০/১১ ও সার্ভারের জন্য হোস্ট ও ক্লায়েন্ট ইনস্টলার"),
          b("Open source, AGPL-3.0", "ওপেন সোর্স, এজিপিএল-৩.০"),
          b("Download from GitHub Releases", "গিটহাব রিলিজ থেকে ডাউনলোড"),
        ],
      },
      {
        id: "digiprint-setup",
        label: b("Remote office setup", "রিমোট অফিস সেটআপ"),
        billing: "one-time",
        highlight: true,
        features: [
          b("We install the Host and every Client", "আমরা হোস্ট ও প্রতিটি ক্লায়েন্ট ইনস্টল করি"),
          b("Printer queues and staff training", "প্রিন্টার কিউ ও কর্মী প্রশিক্ষণ"),
          b("Agreed by contract", "চুক্তির মাধ্যমে নির্ধারিত"),
        ],
      },
      {
        id: "digiprint-amc",
        label: b("Annual maintenance (AMC)", "বার্ষিক মেইনটেন্যান্স (এএমসি)"),
        billing: "yearly",
        features: [
          b("Updates, monitoring and priority support", "আপডেট, মনিটরিং ও অগ্রাধিকার সাপোর্ট"),
          b("Remote help when a PC or printer changes", "পিসি বা প্রিন্টার বদলালে রিমোট সহায়তা"),
        ],
      },
    ],
    faqs: [
      {
        q: b("Is DigiPrint really free?", "ডিজিপ্রিন্ট কি সত্যিই ফ্রি?"),
        a: b("Yes. It is open source under AGPL-3.0 and free to download and use. Remote setup and annual maintenance are optional paid services.", "হ্যাঁ। এটি এজিপিএল-৩.০ লাইসেন্সের ওপেন সোর্স এবং ডাউনলোড ও ব্যবহার বিনামূল্যে। রিমোট সেটআপ ও বার্ষিক মেইনটেন্যান্স ঐচ্ছিক পেইড সেবা।"),
      },
      {
        q: b("Do my documents go to the internet?", "আমার ডকুমেন্ট কি ইন্টারনেটে যায়?"),
        a: b("No. Files travel only over your local network, are printed and then deleted. By default only basic install information is sent, and you can switch that off during setup.", "না। ফাইল শুধু আপনার লোকাল নেটওয়ার্কে যায়, প্রিন্ট হয় এবং মুছে যায়। ডিফল্টে শুধু ইনস্টলের মৌলিক তথ্য পাঠানো হয়, যা সেটআপের সময় বন্ধ করা যায়।"),
      },
      {
        q: b("What do I need?", "কী কী লাগবে?"),
        a: b("Windows 10/11 or Server 2016+, and a printer installed on the Host PC. Word, Excel and PowerPoint on the Host give the most faithful Office output. PDFs and images need nothing extra.", "উইন্ডোজ ১০/১১ বা সার্ভার ২০১৬+, এবং হোস্ট পিসিতে ইনস্টল করা একটি প্রিন্টার। হোস্টে ওয়ার্ড, এক্সেল ও পাওয়ারপয়েন্ট থাকলে অফিস ফাইলের আউটপুট সবচেয়ে নির্ভুল হয়। পিডিএফ ও ছবির জন্য বাড়তি কিছু লাগে না।"),
      },
      {
        q: b("Where do I download it?", "কোথা থেকে ডাউনলোড করব?"),
        a: b("From the Releases page of the public GitHub repository: github.com/Emran-Hossain26/DigiPrint-SMART-OFFICE-PRINTING-SYSTEM-", "পাবলিক গিটহাব রিপোজিটরির Releases পেজ থেকে: github.com/Emran-Hossain26/DigiPrint-SMART-OFFICE-PRINTING-SYSTEM-"),
      },
      {
        q: b("Can you set it up for my office?", "আপনারা কি আমার অফিসে সেটআপ করে দেবেন?"),
        a: b("Yes. We install the Host and every Client remotely, create the printer queues and train your team. Use the demo request form or the Support page to contact us.", "হ্যাঁ। আমরা রিমোটে হোস্ট ও প্রতিটি ক্লায়েন্ট ইনস্টল করি, প্রিন্টার কিউ তৈরি করি ও আপনার দলকে প্রশিক্ষণ দিই। যোগাযোগের জন্য ডেমো রিকোয়েস্ট ফর্ম বা সাপোর্ট পেজ ব্যবহার করুন।"),
      },
    ],
  },
];

const DP_REPO = "https://github.com/Emran-Hossain26/DigiPrint-SMART-OFFICE-PRINTING-SYSTEM-";

/** Open-source details for built-in products. Used when the live database row has no openSource of its own. */
export const OPEN_SOURCE_DEFAULTS: Record<string, SoftwareOpenSource> = {
  digiprint: {
    license: "GNU AGPL v3.0",
    repoUrl: DP_REPO,
    releasesUrl: `${DP_REPO}/releases`,
    downloads: [
      { label: b("Host PC (the PC with the printer)", "হোস্ট পিসি (যে পিসিতে প্রিন্টার লাগানো)"), file: "DigiPrint-Host-Setup-1.0.0.exe", url: `${DP_REPO}/releases/download/v1.0.0/DigiPrint-Host-Setup-1.0.0.exe` },
      { label: b("Client PC (every other PC)", "ক্লায়েন্ট পিসি (অফিসের বাকি সব পিসি)"), file: "DigiPrint-Client-Setup-1.0.0.exe", url: `${DP_REPO}/releases/download/v1.0.0/DigiPrint-Client-Setup-1.0.0.exe` },
    ],
    verifyUrl: `${DP_REPO}/releases/download/v1.0.0/SHA256SUMS.txt`,
    steps: [
      b("Download DigiPrint Host Setup on the PC the printer is plugged into, and DigiPrint Client Setup on every other PC.", "প্রিন্টার লাগানো পিসিতে DigiPrint Host Setup, আর বাকি সব পিসিতে DigiPrint Client Setup ডাউনলোড করুন।"),
      b("Windows may show 'Unknown publisher' (the installer is not code-signed yet). Choose More info, then Run anyway.", "উইন্ডোজ 'Unknown publisher' দেখালে More info চেপে Run anyway দিন (ইনস্টলার এখনও কোড-সাইনড নয়)।"),
      b("On the Host, open the Host panel, create the Color and Grayscale queues and create a login.", "হোস্টে Host panel খুলে Color ও Grayscale কিউ বানান এবং একটি লগইন তৈরি করুন।"),
      b("On each Client, enter the Host address, username and password, then press Test Connection.", "প্রতিটি ক্লায়েন্টে হোস্টের ঠিকানা, ইউজারনেম ও পাসওয়ার্ড দিয়ে Test Connection চাপুন।"),
      b("Right-click any file, choose Send to, then DigiPrint.", "যেকোনো ফাইলে রাইট-ক্লিক করে Send to, তারপর DigiPrint বেছে নিন।"),
    ],
    requirements: [
      b("Windows 10 or 11 (or Server 2016 and newer)", "উইন্ডোজ ১০ বা ১১ (অথবা সার্ভার ২০১৬ ও নতুন)"),
      b("A printer installed on the Host PC", "হোস্ট পিসিতে প্রিন্টার ইনস্টল করা"),
      b("All PCs on the same office network", "সব পিসি একই অফিস নেটওয়ার্কে"),
    ],
  },
};

export const DEFAULT_SHOWCASE: ShowcaseSettings = {
  heroEyebrow: b("Business software and digital products", "বিজনেস সফটওয়্যার ও ডিজিটাল পণ্য"),
  heroTitle: b("Software that runs the daily work of Bangladeshi organisations", "বাংলাদেশি প্রতিষ্ঠানের দৈনন্দিন কাজ চালানোর সফটওয়্যার"),
  heroSubtitle: b(
    "HRMS, office intranet, canteen, IT operations and newspaper circulation systems, built in-house, available in Bangla and English, with live demos you can open right now.",
    "এইচআরএমএস, অফিস ইন্ট্রানেট, ক্যান্টিন, আইটি অপারেশন্স ও পত্রিকা সার্কুলেশন সিস্টেম। নিজেদের তৈরি, বাংলা ও ইংরেজিতে, এখনই খুলে দেখার মতো লাইভ ডেমোসহ।",
  ),
  stats: [
    { value: "8", label: b("Software products", "সফটওয়্যার পণ্য") },
    { value: "250+", label: b("Employees supported by our IT operations", "আমাদের আইটি অপারেশন্সে সহায়তা পাওয়া কর্মী") },
    { value: "13+", label: b("Years of experience", "বছরের অভিজ্ঞতা") },
    { value: "2", label: b("Languages, Bangla and English", "ভাষা, বাংলা ও ইংরেজি") },
  ],
  industries: [
    b("Media houses", "মিডিয়া হাউস"),
    b("Corporate offices", "কর্পোরেট অফিস"),
    b("Factories and garments", "কারখানা ও গার্মেন্টস"),
    b("Publishers", "প্রকাশনা"),
    b("Educational institutions", "শিক্ষাপ্রতিষ্ঠান"),
    b("NGOs", "এনজিও"),
  ],
  softwareTitle: b("Software built for real operations", "বাস্তব কাজের জন্য তৈরি সফটওয়্যার"),
  softwareSubtitle: b(
    "Each product runs in a live organisation today. Open the demo to explore it before you talk to us.",
    "প্রতিটি পণ্য আজ কোনো না কোনো প্রতিষ্ঠানে চালু আছে। কথা বলার আগে ডেমো খুলে নিজে ঘুরে দেখুন।",
  ),
  process: [
    { title: b("Demo", "ডেমো"), text: b("See the product working and tell us how your team works.", "পণ্যটি চলতে দেখুন এবং আপনার দল কীভাবে কাজ করে জানান।") },
    { title: b("Proposal", "প্রস্তাব"), text: b("We scope modules, users and hosting, then send a clear quote.", "মডিউল, ব্যবহারকারী ও হোস্টিং ঠিক করে স্পষ্ট কোটেশন পাঠাই।") },
    { title: b("Setup and training", "সেটআপ ও প্রশিক্ষণ"), text: b("Installation, data import and hands-on training for your staff.", "ইনস্টলেশন, ডেটা ইমপোর্ট ও কর্মীদের হাতে-কলমে প্রশিক্ষণ।") },
    { title: b("Support", "সাপোর্ট"), text: b("Ongoing support, updates and new modules as you grow.", "চলমান সাপোর্ট, আপডেট ও প্রয়োজনমতো নতুন মডিউল।") },
  ],
  why: [
    { title: b("Built in-house", "নিজেদের তৈরি"), text: b("We design, build and support what we sell, so changes do not wait on a third party.", "যা বিক্রি করি তা নিজেরাই ডিজাইন, তৈরি ও সাপোর্ট করি, তাই বদল আনতে তৃতীয় পক্ষের অপেক্ষা নেই।") },
    { title: b("Bangla first", "বাংলা প্রথম"), text: b("Interfaces, reports and notices work in Bangla and English.", "ইন্টারফেস, রিপোর্ট ও নোটিশ বাংলা ও ইংরেজিতে কাজ করে।") },
    { title: b("You own your data", "ডেটা আপনার"), text: b("Run it on your own server or choose a hosted plan.", "নিজস্ব সার্ভারে চালান বা হোস্টেড প্ল্যান নিন।") },
    { title: b("Local support", "স্থানীয় সাপোর্ট"), text: b("Engineers in Dhaka who understand how Bangladeshi offices work.", "ঢাকায় থাকা প্রকৌশলী, যাঁরা বাংলাদেশের অফিস কীভাবে চলে তা বোঝেন।") },
  ],
  shopTitle: b("Digital products and subscriptions", "ডিজিটাল পণ্য ও সাবস্ক্রিপশন"),
  shopSubtitle: b(
    "Genuine licences and premium subscriptions with local payment methods and delivery tracking.",
    "স্থানীয় পেমেন্ট পদ্ধতি ও ডেলিভারি ট্র্যাকিংসহ আসল লাইসেন্স ও প্রিমিয়াম সাবস্ক্রিপশন।",
  ),
  ctaTitle: b("See it working in your own context", "নিজের প্রতিষ্ঠানের প্রেক্ষাপটে চলতে দেখুন"),
  ctaText: b(
    "Tell us about your organisation and we will arrange a walkthrough of the product that fits.",
    "আপনার প্রতিষ্ঠান সম্পর্কে জানান, উপযোগী পণ্যটির একটি ওয়াকথ্রুর ব্যবস্থা করব।",
  ),
  sections: { industries: true, software: true, process: true, why: true, shop: true, cta: true },
};
