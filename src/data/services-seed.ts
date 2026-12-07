// Seed content for the Services catalogue (English + Bangla).
// Everything here is editable afterwards in Admin -> Services. Prices are left empty on purpose:
// an empty price renders as "Contract for price". No SLA times, client counts or prices are promised here.

import type { Bi, Service } from "@/data/types";

const b = (en: string, bn: string): Bi => ({ en, bn });
const NOW = "2026-12-08T00:00:00.000Z";

const G = {
  it: b("IT Services and Managed IT", "আইটি সেবা ও ম্যানেজড আইটি"),
  sec: b("Cyber Security", "সাইবার সিকিউরিটি"),
  net: b("Network and Infrastructure", "নেটওয়ার্ক ও অবকাঠামো"),
  hw: b("Repair and Hardware", "মেরামত ও হার্ডওয়্যার"),
  web: b("Web and Software", "ওয়েব ও সফটওয়্যার"),
  mkt: b("Marketing", "মার্কেটিং"),
};

type Row = {
  slug: string;
  group: Bi;
  icon: string;
  name: [string, string];
  tag: [string, string];
  sum: [string, string];
  inc: [string, string][];
  ben: [string, string, string, string][]; // title en, title bn, text en, text bn
  aud: [string, string][];
};

const ROWS: Row[] = [
  // ───────────────────────── IT services and managed IT
  {
    slug: "managed-it-services", group: G.it, icon: "briefcase",
    name: ["Managed IT Services", "ম্যানেজড আইটি সার্ভিস"],
    tag: ["One partner that runs your whole IT for a steady monthly fee.", "একজন পার্টনার, নির্দিষ্ট মাসিক ফিতে আপনার পুরো আইটি পরিচালনা।"],
    sum: [
      "We take over the day-to-day running of your computers, network, servers, accounts and users, so your team can focus on its own work instead of chasing technical problems.",
      "আপনার কম্পিউটার, নেটওয়ার্ক, সার্ভার, অ্যাকাউন্ট ও ব্যবহারকারীর দৈনন্দিন পরিচালনার দায়িত্ব আমরা নিই, যাতে আপনার দল প্রযুক্তিগত সমস্যার পেছনে না ছুটে নিজের কাজে মন দিতে পারে।",
    ],
    inc: [
      ["Monitoring of devices, servers and network", "ডিভাইস, সার্ভার ও নেটওয়ার্কের নজরদারি"],
      ["Helpdesk for every staff member", "প্রতিটি কর্মীর জন্য হেল্পডেস্ক"],
      ["Updates, patches and preventive maintenance", "আপডেট, প্যাচ ও প্রতিরোধমূলক রক্ষণাবেক্ষণ"],
      ["Regular reports and a named contact", "নিয়মিত রিপোর্ট ও নির্দিষ্ট যোগাযোগ ব্যক্তি"],
    ],
    ben: [
      ["Predictable cost", "অনুমানযোগ্য খরচ", "A fixed monthly fee replaces surprise repair bills.", "আকস্মিক মেরামত বিলের বদলে নির্দিষ্ট মাসিক ফি।"],
      ["Less downtime", "কম ডাউনটাইম", "Problems are found early and fixed before they stop work.", "কাজ থামার আগেই সমস্যা ধরা পড়ে ও সারানো হয়।"],
      ["One accountable partner", "একজন দায়বদ্ধ পার্টনার", "No finger-pointing between several vendors.", "একাধিক ভেন্ডরের মধ্যে দায় ঠেলাঠেলি থাকে না।"],
    ],
    aud: [["Offices and companies without an in-house IT team", "নিজস্ব আইটি টিম নেই এমন অফিস ও কোম্পানি"], ["Growing teams that have outgrown ad-hoc support", "যে দল ছোটখাটো সাপোর্টে আর চলছে না"]],
  },
  {
    slug: "it-support-helpdesk", group: G.it, icon: "headphones",
    name: ["IT Support and Helpdesk", "আইটি সাপোর্ট ও হেল্পডেস্ক"],
    tag: ["Remote and on-site help when a computer, printer or account stops working.", "কম্পিউটার, প্রিন্টার বা অ্যাকাউন্ট বন্ধ হলে রিমোট ও সরাসরি সহায়তা।"],
    sum: [
      "A support desk your staff can call or message for everyday problems, backed by engineers who can visit the office when remote help is not enough.",
      "দৈনন্দিন সমস্যায় আপনার কর্মীরা ফোন বা মেসেজ করতে পারেন এমন একটি সাপোর্ট ডেস্ক, রিমোটে না হলে অফিসে এসে সমাধান করার ইঞ্জিনিয়ারসহ।",
    ],
    inc: [
      ["PC, laptop, printer and software troubleshooting", "পিসি, ল্যাপটপ, প্রিন্টার ও সফটওয়্যারের সমস্যা সমাধান"],
      ["Email, Wi-Fi and account issues", "ইমেইল, ওয়াই-ফাই ও অ্যাকাউন্টের সমস্যা"],
      ["On-site visits in Dhaka", "ঢাকায় সরাসরি সাইট ভিজিট"],
      ["New-joiner and leaver set-up", "নতুন কর্মীর সেটআপ ও চলে যাওয়া কর্মীর অ্যাক্সেস বন্ধ"],
    ],
    ben: [
      ["Staff stay productive", "কর্মীরা কাজে থাকেন", "Common problems are solved quickly instead of waiting on a colleague.", "সহকর্মীর অপেক্ষায় না থেকে সাধারণ সমস্যা দ্রুত মেটে।"],
      ["Clear ticket history", "পরিষ্কার টিকিট ইতিহাস", "Every request is recorded so repeat problems are visible.", "প্রতিটি অনুরোধ লেখা থাকে, ফলে বারবার ঘটা সমস্যা চোখে পড়ে।"],
    ],
    aud: [["Offices with ten or more computers", "দশ বা তার বেশি কম্পিউটারের অফিস"], ["Businesses with no IT staff", "আইটি কর্মী নেই এমন ব্যবসা"]],
  },
  {
    slug: "remote-it-support", group: G.it, icon: "monitor",
    name: ["Remote IT Support", "রিমোট আইটি সাপোর্ট"],
    tag: ["Connect with an engineer from wherever you are and get it fixed on screen.", "যেখানেই থাকুন, ইঞ্জিনিয়ারের সাথে যুক্ত হয়ে স্ক্রিনেই সমস্যা সমাধান।"],
    sum: [
      "An engineer connects to your computer, with your permission each time, to fix software, settings and account problems without a visit.",
      "প্রতিবার আপনার অনুমতি নিয়ে ইঞ্জিনিয়ার আপনার কম্পিউটারে যুক্ত হয়ে সফটওয়্যার, সেটিং ও অ্যাকাউন্টের সমস্যা না এসেই সারিয়ে দেন।",
    ],
    inc: [
      ["Secure screen-sharing session started by you", "আপনার শুরু করা নিরাপদ স্ক্রিন-শেয়ারিং সেশন"],
      ["Software, driver and settings fixes", "সফটওয়্যার, ড্রাইভার ও সেটিং ঠিক করা"],
      ["Email and Microsoft 365 set-up", "ইমেইল ও মাইক্রোসফট ৩৬৫ সেটআপ"],
      ["Help for staff working from home", "বাসা থেকে কাজ করা কর্মীদের সহায়তা"],
    ],
    ben: [
      ["No waiting for a visit", "ভিজিটের অপেক্ষা নেই", "Many problems are solved in one short session.", "অনেক সমস্যা একটি ছোট সেশনেই মেটে।"],
      ["You stay in control", "নিয়ন্ত্রণ আপনার হাতে", "Access only starts when you allow it, and ends when you close the session.", "আপনি অনুমতি দিলেই অ্যাক্সেস শুরু হয়, সেশন বন্ধ করলেই শেষ।"],
    ],
    aud: [["Remote and hybrid teams", "রিমোট ও হাইব্রিড দল"], ["Small businesses that need quick fixes", "দ্রুত সমাধান দরকার এমন ছোট ব্যবসা"]],
  },
  {
    slug: "it-amc-contract", group: G.it, icon: "file-text",
    name: ["IT AMC Contract", "আইটি এএমসি চুক্তি"],
    tag: ["Annual maintenance for your IT equipment under a written agreement.", "লিখিত চুক্তিতে আপনার আইটি সরঞ্জামের বার্ষিক রক্ষণাবেক্ষণ।"],
    sum: [
      "An annual maintenance contract covers scheduled check-ups and repairs for your computers, network and server equipment, with the scope and response terms written down.",
      "বার্ষিক রক্ষণাবেক্ষণ চুক্তিতে আপনার কম্পিউটার, নেটওয়ার্ক ও সার্ভার সরঞ্জামের নির্ধারিত পরীক্ষা ও মেরামত থাকে, পরিধি ও সাড়া দেওয়ার শর্ত লিখিত থাকে।",
    ],
    inc: [
      ["Scheduled preventive maintenance visits", "নির্ধারিত প্রতিরোধমূলক রক্ষণাবেক্ষণ ভিজিট"],
      ["Fault repair for covered equipment", "কভারভুক্ত সরঞ্জামের ত্রুটি মেরামত"],
      ["Equipment list and service history", "সরঞ্জামের তালিকা ও সার্ভিস ইতিহাস"],
      ["Spare-part support, quoted separately", "যন্ত্রাংশ সহায়তা, আলাদা কোটেশনে"],
    ],
    ben: [
      ["Fewer breakdowns", "কম বিকল হওয়া", "Regular check-ups catch wear and faults early.", "নিয়মিত পরীক্ষায় ক্ষয় ও ত্রুটি আগেই ধরা পড়ে।"],
      ["Terms in writing", "শর্ত লিখিত", "Scope, visits and response terms are agreed before you sign.", "সই করার আগেই পরিধি, ভিজিট ও সাড়ার শর্ত ঠিক হয়।"],
    ],
    aud: [["Offices, factories and institutions with many devices", "বহু ডিভাইসের অফিস, কারখানা ও প্রতিষ্ঠান"]],
  },
  {
    slug: "it-staff-outsourcing", group: G.it, icon: "users",
    name: ["IT Staff Outsourcing", "আইটি স্টাফ আউটসোর্সিং"],
    tag: ["A dedicated engineer placed at your office, without hiring one yourself.", "নিজে নিয়োগ না দিয়ে আপনার অফিসে নিযুক্ত একজন নিবেদিত ইঞ্জিনিয়ার।"],
    sum: [
      "We place a vetted IT engineer or technician at your premises on a contract, and cover leave and replacement so your support does not stop.",
      "চুক্তিতে আমরা যাচাই করা আইটি ইঞ্জিনিয়ার বা টেকনিশিয়ান আপনার অফিসে পাঠাই এবং ছুটি বা বদলির সময়ও সাপোর্ট যাতে না থামে সেটা দেখি।",
    ],
    inc: [
      ["Engineer or technician at your site", "আপনার সাইটে ইঞ্জিনিয়ার বা টেকনিশিয়ান"],
      ["Backup cover during leave", "ছুটির সময় বিকল্প ব্যবস্থা"],
      ["Support from our wider team", "আমাদের বড় দলের সহায়তা"],
      ["Monthly contract, no recruitment effort", "মাসিক চুক্তি, নিয়োগের ঝামেলা নেই"],
    ],
    ben: [
      ["No hiring overhead", "নিয়োগের ঝামেলা নেই", "We handle recruitment, replacement and supervision.", "নিয়োগ, বদলি ও তত্ত্বাবধান আমরা সামলাই।"],
      ["Continuity", "নিরবচ্ছিন্নতা", "Your support continues when the engineer is on leave.", "ইঞ্জিনিয়ার ছুটিতে গেলেও সাপোর্ট চলে।"],
    ],
    aud: [["Companies that need on-site IT every day", "প্রতিদিন সাইটে আইটি দরকার এমন কোম্পানি"]],
  },
  {
    slug: "it-consultancy-audit", group: G.it, icon: "clipboard-check",
    name: ["IT Consultancy and Audit", "আইটি পরামর্শ ও অডিট"],
    tag: ["Independent advice on what you have, what is risky and what to buy next.", "আপনার কী আছে, কোথায় ঝুঁকি এবং পরে কী কেনা উচিত, নিরপেক্ষ পরামর্শ।"],
    sum: [
      "We review your equipment, software, network and practices, then give a plain-language report with priorities, so you can plan the budget and write clear specifications.",
      "আমরা আপনার সরঞ্জাম, সফটওয়্যার, নেটওয়ার্ক ও কাজের ধরন পর্যালোচনা করে সহজ ভাষায় অগ্রাধিকারসহ রিপোর্ট দিই, যাতে বাজেট ও স্পেসিফিকেশন পরিষ্কারভাবে ঠিক করা যায়।",
    ],
    inc: [
      ["Inventory of hardware, software and licences", "হার্ডওয়্যার, সফটওয়্যার ও লাইসেন্সের তালিকা"],
      ["Risk and weakness review", "ঝুঁকি ও দুর্বলতার পর্যালোচনা"],
      ["Budget and upgrade plan", "বাজেট ও আপগ্রেড পরিকল্পনা"],
      ["Specifications for purchases and tenders", "ক্রয় ও টেন্ডারের স্পেসিফিকেশন"],
    ],
    ben: [
      ["Know where you stand", "অবস্থান জানা", "A clear picture of what you own and what needs attention.", "কী আছে ও কোথায় মনোযোগ দরকার তার পরিষ্কার চিত্র।"],
      ["Spend with confidence", "আস্থার সাথে খরচ", "Buy what you need, not what a vendor wants to sell.", "ভেন্ডর যা বেচতে চায় তা নয়, যা দরকার তাই কিনুন।"],
    ],
    aud: [["Management preparing an IT budget", "আইটি বাজেট তৈরি করছেন এমন ব্যবস্থাপনা"], ["Organisations writing a tender", "টেন্ডার লিখছে এমন প্রতিষ্ঠান"]],
  },

  // ───────────────────────── cyber security (firewall)
  {
    slug: "firewall-network-security", group: G.sec, icon: "shield-check",
    name: ["Firewall and Network Security", "ফায়ারওয়াল ও নেটওয়ার্ক সিকিউরিটি"],
    tag: ["Next-generation firewall, VPN and web filtering for your office network.", "আপনার অফিস নেটওয়ার্কের জন্য নেক্সট-জেনারেশন ফায়ারওয়াল, ভিপিএন ও ওয়েব ফিল্টারিং।"],
    sum: [
      "We select, install and configure a firewall that controls what enters and leaves your network, adds secure remote access for staff, and filters risky websites.",
      "আমরা এমন ফায়ারওয়াল বেছে ইনস্টল ও কনফিগার করি যা আপনার নেটওয়ার্কে কী ঢুকবে ও বেরোবে তা নিয়ন্ত্রণ করে, কর্মীদের জন্য নিরাপদ রিমোট অ্যাক্সেস দেয় এবং ঝুঁকিপূর্ণ ওয়েবসাইট আটকায়।",
    ],
    inc: [
      ["Firewall selection, installation and rules", "ফায়ারওয়াল নির্বাচন, ইনস্টলেশন ও রুল"],
      ["Site-to-site and remote-access VPN", "সাইট-টু-সাইট ও রিমোট-অ্যাক্সেস ভিপিএন"],
      ["Web, DNS and application filtering", "ওয়েব, ডিএনএস ও অ্যাপ্লিকেশন ফিল্টারিং"],
      ["Intrusion prevention and log review", "ইনট্রুশন প্রিভেনশন ও লগ পর্যালোচনা"],
    ],
    ben: [
      ["A guarded front door", "সুরক্ষিত প্রবেশদ্বার", "Unwanted traffic is stopped before it reaches your computers.", "অবাঞ্ছিত ট্রাফিক আপনার কম্পিউটারে পৌঁছানোর আগেই আটকায়।"],
      ["Safe remote work", "নিরাপদ রিমোট কাজ", "Staff reach office systems through an encrypted VPN.", "কর্মীরা এনক্রিপ্টেড ভিপিএনে অফিসের সিস্টেমে ঢোকেন।"],
      ["Control over usage", "ব্যবহারে নিয়ন্ত্রণ", "Block risky or time-wasting sites by policy.", "নীতি অনুযায়ী ঝুঁকিপূর্ণ বা সময় নষ্টের সাইট বন্ধ করা যায়।"],
    ],
    aud: [["Offices, branches and factories with a shared network", "শেয়ার্ড নেটওয়ার্কের অফিস, শাখা ও কারখানা"]],
  },

  // ───────────────────────── network and infrastructure
  {
    slug: "network-solutions", group: G.net, icon: "network",
    name: ["Network Solutions", "নেটওয়ার্ক সলিউশন"],
    tag: ["LAN, Wi-Fi, MikroTik and Cisco networks designed, installed and supported.", "ল্যান, ওয়াই-ফাই, মাইক্রোটিক ও সিসকো নেটওয়ার্কের ডিজাইন, ইনস্টলেশন ও সাপোর্ট।"],
    sum: [
      "From structured cabling to enterprise Wi-Fi and routers, we plan a network that covers your space, handles your users and is easy to manage.",
      "স্ট্রাকচার্ড ক্যাবলিং থেকে এন্টারপ্রাইজ ওয়াই-ফাই ও রাউটার পর্যন্ত, আপনার জায়গা ও ব্যবহারকারী অনুযায়ী সহজে পরিচালনাযোগ্য নেটওয়ার্ক আমরা পরিকল্পনা করি।",
    ],
    inc: [
      ["Site survey and network design", "সাইট সার্ভে ও নেটওয়ার্ক ডিজাইন"],
      ["Structured cabling and racks", "স্ট্রাকচার্ড ক্যাবলিং ও র‍্যাক"],
      ["Enterprise Wi-Fi coverage", "এন্টারপ্রাইজ ওয়াই-ফাই কভারেজ"],
      ["MikroTik and Cisco configuration", "মাইক্রোটিক ও সিসকো কনফিগারেশন"],
    ],
    ben: [
      ["Reliable connectivity", "নির্ভরযোগ্য সংযোগ", "Planned coverage and capacity instead of patched-together cables.", "জোড়াতালির ক্যাবলের বদলে পরিকল্পিত কভারেজ ও ক্ষমতা।"],
      ["Room to grow", "বাড়ার সুযোগ", "The design leaves space for more users and devices.", "ডিজাইনে আরও ব্যবহারকারী ও ডিভাইসের জায়গা থাকে।"],
    ],
    aud: [["New and relocating offices", "নতুন বা স্থানান্তরিত অফিস"], ["Buildings with poor Wi-Fi", "দুর্বল ওয়াই-ফাইয়ের ভবন"]],
  },
  {
    slug: "server-management", group: G.net, icon: "server",
    name: ["Server Management", "সার্ভার ম্যানেজমেন্ট"],
    tag: ["Windows, Linux and virtual servers kept updated, backed up and monitored.", "উইন্ডোজ, লিনাক্স ও ভার্চুয়াল সার্ভার আপডেট, ব্যাকআপ ও নজরদারিতে।"],
    sum: [
      "We set up and look after the servers that run your files, applications and databases, including updates, backups, access control and capacity planning.",
      "আপনার ফাইল, অ্যাপ্লিকেশন ও ডেটাবেস চালানো সার্ভারগুলো আমরা সেটআপ ও দেখভাল করি, আপডেট, ব্যাকআপ, অ্যাক্সেস নিয়ন্ত্রণ ও ক্ষমতা পরিকল্পনাসহ।",
    ],
    inc: [
      ["Windows Server and Linux administration", "উইন্ডোজ সার্ভার ও লিনাক্স অ্যাডমিনিস্ট্রেশন"],
      ["Virtualisation set-up", "ভার্চুয়ালাইজেশন সেটআপ"],
      ["Backups and restore tests", "ব্যাকআপ ও রিস্টোর পরীক্ষা"],
      ["Updates, monitoring and user access", "আপডেট, নজরদারি ও ব্যবহারকারীর অ্যাক্সেস"],
    ],
    ben: [
      ["Stable core systems", "স্থিতিশীল মূল সিস্টেম", "Updates and checks are done on a schedule, not after a crash.", "ক্র্যাশের পরে নয়, নির্ধারিত সময়ে আপডেট ও পরীক্ষা হয়।"],
      ["Data you can restore", "ফিরে পাওয়া যায় এমন ডেটা", "Backups are tested so recovery is not a guess.", "ব্যাকআপ পরীক্ষা করা হয়, ফলে পুনরুদ্ধার অনুমানের ব্যাপার থাকে না।"],
    ],
    aud: [["Organisations running their own applications or file servers", "নিজস্ব অ্যাপ্লিকেশন বা ফাইল সার্ভার চালানো প্রতিষ্ঠান"]],
  },
  {
    slug: "cloud-microsoft-365", group: G.net, icon: "cloud",
    name: ["Cloud and Microsoft 365", "ক্লাউড ও মাইক্রোসফট ৩৬৫"],
    tag: ["Email, files and collaboration in the cloud, set up and migrated for you.", "ক্লাউডে ইমেইল, ফাইল ও সহযোগিতা, আমরা সেটআপ ও মাইগ্রেট করে দিই।"],
    sum: [
      "We set up Microsoft 365 or Google Workspace for your organisation, move your mailboxes and files across, and manage users, licences and security settings afterwards.",
      "আমরা আপনার প্রতিষ্ঠানের জন্য মাইক্রোসফট ৩৬৫ বা গুগল ওয়ার্কস্পেস সেটআপ করি, মেইলবক্স ও ফাইল স্থানান্তর করি এবং পরে ইউজার, লাইসেন্স ও নিরাপত্তা সেটিং পরিচালনা করি।",
    ],
    inc: [
      ["Microsoft 365 and Google Workspace set-up", "মাইক্রোসফট ৩৬৫ ও গুগল ওয়ার্কস্পেস সেটআপ"],
      ["Email and file migration", "ইমেইল ও ফাইল মাইগ্রেশন"],
      ["User, licence and security management", "ইউজার, লাইসেন্স ও নিরাপত্তা ব্যবস্থাপনা"],
      ["Staff guidance on the new tools", "নতুন টুল নিয়ে কর্মীদের দিকনির্দেশনা"],
    ],
    ben: [
      ["Work from anywhere", "যেকোনো জায়গা থেকে কাজ", "Mail and documents are available on any approved device.", "অনুমোদিত যেকোনো ডিভাইসে মেইল ও ডকুমেন্ট পাওয়া যায়।"],
      ["Smooth switch", "নির্বিঘ্ন বদল", "Migration is planned so staff keep working.", "মাইগ্রেশন এমনভাবে পরিকল্পিত যাতে কর্মীরা কাজ চালিয়ে যান।"],
    ],
    aud: [["Teams moving off old mail servers", "পুরনো মেইল সার্ভার ছাড়তে চাওয়া দল"]],
  },
  {
    slug: "cctv-access-control", group: G.net, icon: "cctv",
    name: ["CCTV and Access Control", "সিসিটিভি ও অ্যাক্সেস কন্ট্রোল"],
    tag: ["IP cameras, recording and biometric attendance installed and supported.", "আইপি ক্যামেরা, রেকর্ডিং ও বায়োমেট্রিক হাজিরা ইনস্টলেশন ও সাপোর্ট।"],
    sum: [
      "We plan camera positions, install and configure cameras and recorders, set up viewing on mobile, and add door access and biometric attendance where needed.",
      "আমরা ক্যামেরার অবস্থান পরিকল্পনা, ক্যামেরা ও রেকর্ডার ইনস্টল ও কনফিগার, মোবাইলে দেখার ব্যবস্থা এবং প্রয়োজনে ডোর অ্যাক্সেস ও বায়োমেট্রিক হাজিরা যুক্ত করি।",
    ],
    inc: [
      ["IP camera survey, supply and installation", "আইপি ক্যামেরা সার্ভে, সরবরাহ ও ইনস্টলেশন"],
      ["Recorder and storage planning", "রেকর্ডার ও স্টোরেজ পরিকল্পনা"],
      ["Mobile and remote viewing", "মোবাইল ও রিমোট ভিউ"],
      ["Door access and biometric attendance", "ডোর অ্যাক্সেস ও বায়োমেট্রিক হাজিরা"],
    ],
    ben: [
      ["See what matters", "যা দরকার তা দেখা", "Camera positions are chosen for coverage, not guesswork.", "অনুমান নয়, কভারেজ দেখে ক্যামেরার অবস্থান ঠিক হয়।"],
      ["Attendance that feeds payroll", "পে-রোলে যুক্ত হাজিরা", "Biometric devices can connect to HR software.", "বায়োমেট্রিক ডিভাইস এইচআর সফটওয়্যারের সাথে যুক্ত করা যায়।"],
    ],
    aud: [["Offices, shops, factories and institutions", "অফিস, দোকান, কারখানা ও প্রতিষ্ঠান"]],
  },
  {
    slug: "ip-pbx-voip", group: G.net, icon: "phone",
    name: ["IP PBX and VoIP", "আইপি পিবিএক্স ও ভিওআইপি"],
    tag: ["Office phone systems, IP phones and call handling that fit your team.", "আপনার দলের উপযোগী অফিস ফোন সিস্টেম, আইপি ফোন ও কল হ্যান্ডলিং।"],
    sum: [
      "We design and install an IP phone system with extensions, call queues and voice menus, connect it to your phone lines, and support it after go-live.",
      "আমরা এক্সটেনশন, কল কিউ ও ভয়েস মেনুসহ আইপি ফোন সিস্টেম ডিজাইন ও ইনস্টল করি, ফোন লাইনের সাথে যুক্ত করি এবং চালুর পরেও সাপোর্ট দিই।",
    ],
    inc: [
      ["IP PBX installation and extensions", "আইপি পিবিএক্স ইনস্টলেশন ও এক্সটেনশন"],
      ["IP phones and softphones", "আইপি ফোন ও সফটফোন"],
      ["Call queues and voice menus", "কল কিউ ও ভয়েস মেনু"],
      ["Line and trunk connection", "লাইন ও ট্রাঙ্ক সংযোগ"],
    ],
    ben: [
      ["Calls reach the right person", "ঠিক মানুষের কাছে কল", "Menus and queues route callers without a switchboard.", "সুইচবোর্ড ছাড়াই মেনু ও কিউ কলারকে ঠিক জায়গায় পাঠায়।"],
      ["One system, many branches", "এক সিস্টেম, বহু শাখা", "Extensions can span offices over the network.", "নেটওয়ার্কের মাধ্যমে এক্সটেনশন একাধিক অফিসে ছড়ানো যায়।"],
    ],
    aud: [["Offices, call desks and multi-branch businesses", "অফিস, কল ডেস্ক ও বহু-শাখার ব্যবসা"]],
  },

  // ───────────────────────── repair and hardware
  {
    slug: "laptop-desktop-repair", group: G.hw, icon: "wrench",
    name: ["Laptop and Desktop Repair", "ল্যাপটপ ও ডেস্কটপ মেরামত"],
    tag: ["Diagnosis and repair for laptops, desktops and all-in-one computers.", "ল্যাপটপ, ডেস্কটপ ও অল-ইন-ওয়ান কম্পিউটারের রোগনির্ণয় ও মেরামত।"],
    sum: [
      "We diagnose the fault first and tell you what it needs before repairing: screens, batteries, keyboards, power and board-level faults, plus operating system and virus problems.",
      "মেরামতের আগে আমরা ত্রুটি নির্ণয় করে কী লাগবে জানাই: স্ক্রিন, ব্যাটারি, কিবোর্ড, পাওয়ার ও বোর্ড-লেভেল ত্রুটি, সাথে অপারেটিং সিস্টেম ও ভাইরাসের সমস্যা।",
    ],
    inc: [
      ["Fault diagnosis and a clear estimate", "ত্রুটি নির্ণয় ও পরিষ্কার হিসাব"],
      ["Screen, battery, keyboard and charging repair", "স্ক্রিন, ব্যাটারি, কিবোর্ড ও চার্জিং মেরামত"],
      ["Motherboard and power-fault repair", "মাদারবোর্ড ও পাওয়ার ত্রুটি মেরামত"],
      ["Speed-up, upgrades, OS and virus clean-up", "গতি বাড়ানো, আপগ্রেড, ওএস ও ভাইরাস পরিষ্কার"],
    ],
    ben: [
      ["Know the cost first", "আগে খরচ জানুন", "You hear the diagnosis and estimate before work starts.", "কাজ শুরুর আগে রোগনির্ণয় ও হিসাব জানতে পারেন।"],
      ["Repair, not replace", "বদল নয়, মেরামত", "Where possible we repair the part instead of replacing the machine.", "সম্ভব হলে মেশিন না বদলে যন্ত্রাংশ মেরামত করি।"],
    ],
    aud: [["Individuals and offices with faulty computers", "ত্রুটিযুক্ত কম্পিউটারের ব্যক্তি ও অফিস"]],
  },
  {
    slug: "data-recovery", group: G.hw, icon: "hard-drive",
    name: ["Data Recovery", "ডেটা রিকভারি"],
    tag: ["Getting files back from failed hard drives, SSDs and storage devices.", "নষ্ট হার্ড ড্রাইভ, এসএসডি ও স্টোরেজ ডিভাইস থেকে ফাইল ফেরত আনা।"],
    sum: [
      "If a drive stops working or files are deleted, we assess it and try to recover what can be recovered. Stop using the device and contact us early for the best chance.",
      "ড্রাইভ বন্ধ হলে বা ফাইল মুছে গেলে আমরা পরীক্ষা করে যা উদ্ধার সম্ভব তা ফেরত আনার চেষ্টা করি। সেরা সম্ভাবনার জন্য ডিভাইস ব্যবহার বন্ধ করে দ্রুত যোগাযোগ করুন।",
    ],
    inc: [
      ["Assessment of the failed device", "নষ্ট ডিভাইসের মূল্যায়ন"],
      ["HDD and SSD recovery", "এইচডিডি ও এসএসডি রিকভারি"],
      ["Deleted and formatted data", "মুছে বা ফরম্যাট হওয়া ডেটা"],
      ["RAID and NAS recovery", "র‍্যাইড ও এনএএস রিকভারি"],
    ],
    ben: [
      ["Honest assessment", "সৎ মূল্যায়ন", "We tell you what is likely recoverable before you commit.", "আপনি সিদ্ধান্ত নেওয়ার আগেই কী উদ্ধারযোগ্য হতে পারে তা জানাই।"],
      ["Confidential handling", "গোপনীয়তা রক্ষা", "Your files are handled with care and not shared.", "আপনার ফাইল যত্নে রাখা হয় এবং কাউকে দেখানো হয় না।"],
    ],
    aud: [["Anyone who has lost important files", "যাঁরা গুরুত্বপূর্ণ ফাইল হারিয়েছেন"]],
  },
  {
    slug: "it-hardware-solutions", group: G.hw, icon: "package",
    name: ["IT Hardware Solutions", "আইটি হার্ডওয়্যার সলিউশন"],
    tag: ["Laptops, desktops, servers and networking equipment, quoted to your need.", "ল্যাপটপ, ডেস্কটপ, সার্ভার ও নেটওয়ার্কিং সরঞ্জাম, আপনার প্রয়োজন অনুযায়ী কোটেশন।"],
    sum: [
      "Tell us what you need to run and for how many people. We recommend suitable equipment, quote it, supply it, and set it up ready to use.",
      "কী চালাতে চান ও কতজনের জন্য, আমাদের জানান। আমরা উপযুক্ত সরঞ্জাম সুপারিশ করি, কোটেশন দিই, সরবরাহ করি এবং ব্যবহারের উপযোগী করে সেটআপ করে দিই।",
    ],
    inc: [
      ["Needs-based recommendation", "প্রয়োজনভিত্তিক সুপারিশ"],
      ["Written product quotation", "লিখিত পণ্য কোটেশন"],
      ["Supply, delivery and set-up", "সরবরাহ, ডেলিভারি ও সেটআপ"],
      ["Corporate and bulk purchase support", "কর্পোরেট ও বাল্ক ক্রয় সহায়তা"],
    ],
    ben: [
      ["Right-sized purchases", "প্রয়োজন অনুযায়ী ক্রয়", "Equipment matches the work, so you do not overpay.", "সরঞ্জাম কাজের সাথে মেলে, তাই অতিরিক্ত দাম দিতে হয় না।"],
      ["Ready to use", "ব্যবহারের জন্য প্রস্তুত", "We install and configure before handover.", "হস্তান্তরের আগে আমরা ইনস্টল ও কনফিগার করি।"],
    ],
    aud: [["Offices equipping new staff or branches", "নতুন কর্মী বা শাখার জন্য সরঞ্জাম কেনা অফিস"]],
  },

  // ───────────────────────── web and software
  {
    slug: "web-development", group: G.web, icon: "globe",
    name: ["Web Development", "ওয়েব ডেভেলপমেন্ট"],
    tag: ["Fast, search-friendly websites and online stores built for your business.", "আপনার ব্যবসার জন্য দ্রুত, সার্চ-বান্ধব ওয়েবসাইট ও অনলাইন স্টোর।"],
    sum: [
      "We design and build company websites, portfolios and online stores that load quickly, work on phones, and are structured so search engines can understand them.",
      "আমরা কোম্পানি ওয়েবসাইট, পোর্টফোলিও ও অনলাইন স্টোর ডিজাইন ও তৈরি করি, যা দ্রুত লোড হয়, ফোনে ঠিকমতো চলে এবং সার্চ ইঞ্জিন বুঝতে পারে এমনভাবে সাজানো।",
    ],
    inc: [
      ["Custom design in Bangla and English", "বাংলা ও ইংরেজিতে কাস্টম ডিজাইন"],
      ["Mobile-friendly, SEO-ready pages", "মোবাইল-বান্ধব, এসইও-প্রস্তুত পেজ"],
      ["Online store and payment integration", "অনলাইন স্টোর ও পেমেন্ট ইন্টিগ্রেশন"],
      ["Hosting, domain and ongoing support", "হোস্টিং, ডোমেইন ও চলমান সাপোর্ট"],
    ],
    ben: [
      ["Built to be found", "খুঁজে পাওয়ার মতো করে তৈরি", "Clean structure and fast pages help search ranking.", "পরিষ্কার কাঠামো ও দ্রুত পেজ সার্চে সাহায্য করে।"],
      ["You can edit it", "আপনি নিজে বদলাতে পারবেন", "Content can be updated without calling a developer.", "ডেভেলপার ছাড়াই কনটেন্ট হালনাগাদ করা যায়।"],
    ],
    aud: [["Businesses with no website or an outdated one", "ওয়েবসাইট নেই বা পুরনো ওয়েবসাইটের ব্যবসা"], ["Shops moving online", "অনলাইনে আসতে চাওয়া দোকান"]],
  },
  {
    slug: "mobile-app-development", group: G.web, icon: "smartphone",
    name: ["Mobile App Development", "মোবাইল অ্যাপ ডেভেলপমেন্ট"],
    tag: ["Android and iOS apps built to work with your business systems.", "আপনার ব্যবসার সিস্টেমের সাথে কাজ করা অ্যান্ড্রয়েড ও আইওএস অ্যাপ।"],
    sum: [
      "We build mobile apps for customers or staff, with an admin panel behind them to manage content and data, and payments or notifications where needed.",
      "আমরা গ্রাহক বা কর্মীদের জন্য মোবাইল অ্যাপ বানাই, কনটেন্ট ও ডেটা পরিচালনার জন্য পেছনে অ্যাডমিন প্যানেলসহ, প্রয়োজনে পেমেন্ট বা নোটিফিকেশন যুক্ত করে।",
    ],
    inc: [
      ["Android and iOS from one codebase", "একই কোডবেস থেকে অ্যান্ড্রয়েড ও আইওএস"],
      ["Admin panel and API", "অ্যাডমিন প্যানেল ও এপিআই"],
      ["Payment and notification integration", "পেমেন্ট ও নোটিফিকেশন ইন্টিগ্রেশন"],
      ["Store publishing and updates", "স্টোরে প্রকাশ ও আপডেট"],
    ],
    ben: [
      ["Reach users on their phones", "ব্যবহারকারীর ফোনে পৌঁছান", "A native-feeling app instead of a cramped website.", "ঠাসাঠাসি ওয়েবসাইটের বদলে সহজে ব্যবহারযোগ্য অ্যাপ।"],
      ["Connected to your data", "আপনার ডেটার সাথে যুক্ত", "The app and your admin panel share one source of truth.", "অ্যাপ ও অ্যাডমিন প্যানেল একই ডেটা ব্যবহার করে।"],
    ],
    aud: [["Businesses that want an app for customers or field staff", "গ্রাহক বা মাঠকর্মীদের জন্য অ্যাপ চাওয়া ব্যবসা"]],
  },
  {
    slug: "custom-erp-crm", group: G.web, icon: "layers",
    name: ["Custom ERP and CRM", "কাস্টম ইআরপি ও সিআরএম"],
    tag: ["Business software shaped around how your organisation actually works.", "আপনার প্রতিষ্ঠান যেভাবে কাজ করে, সেই অনুযায়ী গড়া বিজনেস সফটওয়্যার।"],
    sum: [
      "When off-the-shelf software does not fit, we build ERP, CRM, POS and web applications around your own process, with the reports your management needs.",
      "তৈরি সফটওয়্যার না মিললে আমরা আপনার নিজস্ব প্রক্রিয়া অনুযায়ী ইআরপি, সিআরএম, পিওএস ও ওয়েব অ্যাপ্লিকেশন বানাই, ব্যবস্থাপনার প্রয়োজনীয় রিপোর্টসহ।",
    ],
    inc: [
      ["Process study and scope", "প্রক্রিয়া পর্যালোচনা ও পরিধি নির্ধারণ"],
      ["ERP, CRM and POS modules", "ইআরপি, সিআরএম ও পিওএস মডিউল"],
      ["Reports and dashboards", "রিপোর্ট ও ড্যাশবোর্ড"],
      ["Data import, training and support", "ডেটা ইমপোর্ট, প্রশিক্ষণ ও সাপোর্ট"],
    ],
    ben: [
      ["Fits your workflow", "আপনার কাজের ধরনে মানানসই", "Staff do not bend their work to match the software.", "সফটওয়্যারের সাথে মেলাতে কর্মীদের কাজ বদলাতে হয় না।"],
      ["One source of truth", "একটি সঠিক উৎস", "Sales, stock and accounts stop living in separate spreadsheets.", "বিক্রি, স্টক ও হিসাব আলাদা স্প্রেডশিটে থাকে না।"],
    ],
    aud: [["Organisations outgrowing spreadsheets", "স্প্রেডশিট ছাড়িয়ে যাওয়া প্রতিষ্ঠান"], ["Businesses with unusual workflows", "ভিন্ন ধরনের কাজের প্রক্রিয়ার ব্যবসা"]],
  },
  {
    slug: "software-customization", group: G.web, icon: "code",
    name: ["Software Customization", "সফটওয়্যার কাস্টমাইজেশন"],
    tag: ["Changes, new modules and reports for software you already use.", "আপনার ব্যবহৃত সফটওয়্যারে পরিবর্তন, নতুন মডিউল ও রিপোর্ট।"],
    sum: [
      "We review the software you already run, then add the modules, reports and integrations your team is missing, without forcing a full replacement.",
      "আপনি যে সফটওয়্যার চালাচ্ছেন তা পর্যালোচনা করে, পুরো বদল না করেই আপনার দলের অভাব থাকা মডিউল, রিপোর্ট ও ইন্টিগ্রেশন যোগ করি।",
    ],
    inc: [
      ["Code and requirement review", "কোড ও চাহিদা পর্যালোচনা"],
      ["New modules and features", "নতুন মডিউল ও ফিচার"],
      ["Custom reports", "কাস্টম রিপোর্ট"],
      ["Integration with other systems", "অন্যান্য সিস্টেমের সাথে ইন্টিগ্রেশন"],
    ],
    ben: [
      ["Keep what works", "যা চলছে তা রাখুন", "Extend current software instead of starting over.", "নতুন করে শুরু না করে বর্তমান সফটওয়্যার বাড়ান।"],
      ["Faster than a rebuild", "নতুন বানানোর চেয়ে দ্রুত", "Targeted changes reach your team sooner.", "লক্ষ্যভিত্তিক পরিবর্তন দলের কাছে আগে পৌঁছায়।"],
    ],
    aud: [["Teams running ERP, POS or other software that almost fits", "প্রায় মানানসই ইআরপি, পিওএস বা অন্য সফটওয়্যার চালানো দল"]],
  },
  {
    slug: "business-automation", group: G.web, icon: "workflow",
    name: ["Business Automation", "বিজনেস অটোমেশন"],
    tag: ["Digital forms, approvals and reports that run without manual chasing.", "ডিজিটাল ফর্ম, অনুমোদন ও রিপোর্ট, হাতে হাতে তাড়া না করেই।"],
    sum: [
      "We replace paper forms, email chains and manual copy-paste with digital workflows: requests are routed for approval, records are kept, and reports build themselves.",
      "আমরা কাগুজে ফর্ম, ইমেইল চেইন ও হাতে কপি-পেস্টের জায়গায় ডিজিটাল ওয়ার্কফ্লো আনি: অনুরোধ অনুমোদনের জন্য পৌঁছায়, রেকর্ড থাকে এবং রিপোর্ট নিজে তৈরি হয়।",
    ],
    inc: [
      ["Workflow and approval design", "ওয়ার্কফ্লো ও অনুমোদন ডিজাইন"],
      ["Digital forms", "ডিজিটাল ফর্ম"],
      ["Automatic notifications and reports", "স্বয়ংক্রিয় নোটিফিকেশন ও রিপোর্ট"],
      ["Links between your existing tools", "বিদ্যমান টুলগুলোর মধ্যে সংযোগ"],
    ],
    ben: [
      ["Hours saved", "সময় বাঁচে", "Repeated manual work is done once, by the system.", "বারবার হাতে করা কাজ সিস্টেম একবারেই করে।"],
      ["A record of every step", "প্রতিটি ধাপের রেকর্ড", "Approvals and changes are logged.", "অনুমোদন ও পরিবর্তন লগ থাকে।"],
    ],
    aud: [["Teams buried in paperwork and follow-ups", "কাগজপত্র ও ফলো-আপে ডুবে থাকা দল"]],
  },
  {
    slug: "ai-solutions", group: G.web, icon: "sparkles",
    name: ["AI Solutions", "এআই সলিউশন"],
    tag: ["Chatbots, document processing and assistants for everyday business tasks.", "দৈনন্দিন ব্যবসায়িক কাজের জন্য চ্যাটবট, ডকুমেন্ট প্রসেসিং ও সহকারী।"],
    sum: [
      "We help you find where AI genuinely saves time, such as answering common questions or reading documents, and set it up with your data and a person still in control.",
      "এআই কোথায় সত্যিই সময় বাঁচায়, যেমন সাধারণ প্রশ্নের উত্তর বা ডকুমেন্ট পড়া, তা খুঁজে বের করে আপনার ডেটা দিয়ে সেটআপ করি, যেখানে সিদ্ধান্ত মানুষের হাতেই থাকে।",
    ],
    inc: [
      ["Use-case assessment", "ব্যবহারক্ষেত্র মূল্যায়ন"],
      ["Chatbots for customer questions", "গ্রাহকের প্রশ্নের জন্য চ্যাটবট"],
      ["Document reading and summaries", "ডকুমেন্ট পড়া ও সারসংক্ষেপ"],
      ["Staff guidance on safe use", "নিরাপদ ব্যবহার নিয়ে কর্মীদের দিকনির্দেশনা"],
    ],
    ben: [
      ["Practical first", "আগে বাস্তব প্রয়োজন", "We start with tasks where the saving is clear.", "যেখানে সাশ্রয় স্পষ্ট সেখান থেকে শুরু করি।"],
      ["People stay in charge", "মানুষই নিয়ন্ত্রণে", "Important answers and decisions are reviewed by your staff.", "গুরুত্বপূর্ণ উত্তর ও সিদ্ধান্ত আপনার কর্মীরা যাচাই করেন।"],
    ],
    aud: [["Teams answering the same questions again and again", "বারবার একই প্রশ্নের উত্তর দেওয়া দল"]],
  },
  {
    slug: "hacked-website-recovery", group: G.web, icon: "shield-alert",
    name: ["Hacked Website Recovery", "হ্যাক হওয়া ওয়েবসাইট পুনরুদ্ধার"],
    tag: ["Clean up a hacked or defaced website and close the gap that let it in.", "হ্যাক বা বিকৃত ওয়েবসাইট পরিষ্কার করা এবং যে ফাঁক দিয়ে ঢুকেছিল তা বন্ধ করা।"],
    sum: [
      "If your site shows strange pages, redirects visitors or has been flagged by browsers, we remove the malicious code, restore clean files and harden the site against a repeat.",
      "আপনার সাইটে অদ্ভুত পেজ দেখালে, দর্শককে অন্যত্র পাঠালে বা ব্রাউজার সতর্কতা দিলে আমরা ক্ষতিকর কোড সরাই, পরিষ্কার ফাইল ফেরাই এবং আবার ঘটা ঠেকাতে সাইট শক্তিশালী করি।",
    ],
    inc: [
      ["Malware scan and clean-up", "ম্যালওয়্যার স্ক্যান ও পরিষ্কার"],
      ["Restore from a clean backup or rebuild", "পরিষ্কার ব্যাকআপ থেকে পুনরুদ্ধার বা পুনর্নির্মাণ"],
      ["Removal from browser and search warnings", "ব্রাউজার ও সার্চের সতর্কতা সরানো"],
      ["Hardening, updates and password reset", "সুরক্ষা জোরদার, আপডেট ও পাসওয়ার্ড রিসেট"],
    ],
    ben: [
      ["Back online sooner", "দ্রুত আবার চালু", "Focused clean-up to get the site trusted again.", "সাইটে আস্থা ফেরাতে লক্ষ্যভিত্তিক পরিষ্কার।"],
      ["Fix the cause", "মূল কারণ ঠিক করা", "We close the weakness, not just the symptom.", "শুধু লক্ষণ নয়, দুর্বলতাও বন্ধ করি।"],
    ],
    aud: [["Any website owner whose site was compromised", "যাঁদের ওয়েবসাইট আক্রান্ত হয়েছে"]],
  },

  // ───────────────────────── marketing
  {
    slug: "seo-services", group: G.mkt, icon: "search",
    name: ["SEO Services", "এসইও সার্ভিস"],
    tag: ["Technical and local SEO so the right customers find you on Google.", "টেকনিক্যাল ও লোকাল এসইও, যাতে সঠিক গ্রাহক গুগলে আপনাকে খুঁজে পান।"],
    sum: [
      "We audit how your site is built and what it says, fix technical issues, plan keywords people really search for, and improve your local listings.",
      "আপনার সাইট কীভাবে তৈরি ও কী বলছে তা অডিট করি, টেকনিক্যাল সমস্যা ঠিক করি, মানুষ সত্যিই যা খোঁজে সেই কিওয়ার্ড পরিকল্পনা করি এবং লোকাল লিস্টিং উন্নত করি।",
    ],
    inc: [
      ["Technical SEO audit and fixes", "টেকনিক্যাল এসইও অডিট ও সংশোধন"],
      ["Keyword research and page mapping", "কিওয়ার্ড গবেষণা ও পেজ ম্যাপিং"],
      ["On-page content improvements", "অন-পেজ কনটেন্ট উন্নয়ন"],
      ["Local SEO and Google Business Profile", "লোকাল এসইও ও গুগল বিজনেস প্রোফাইল"],
    ],
    ben: [
      ["Steady organic visitors", "স্থিতিশীল অর্গানিক ভিজিটর", "Rankings build over time and keep working without ad spend.", "র‍্যাংকিং সময়ের সাথে গড়ে ওঠে, বিজ্ঞাপন খরচ ছাড়াই কাজ করে।"],
      ["Honest reporting", "সৎ রিপোর্টিং", "We report what changed and what it did, with no promised positions.", "কী বদলেছে ও তার ফল জানাই, অবস্থানের কোনো প্রতিশ্রুতি ছাড়াই।"],
    ],
    aud: [["Businesses that want more enquiries from search", "সার্চ থেকে আরও জিজ্ঞাসা চাওয়া ব্যবসা"]],
  },
  {
    slug: "digital-marketing", group: G.mkt, icon: "megaphone",
    name: ["Digital Marketing", "ডিজিটাল মার্কেটিং"],
    tag: ["Google Ads, Facebook and social media marketing that brings enquiries.", "যে মার্কেটিং জিজ্ঞাসা আনে: গুগল অ্যাডস, ফেসবুক ও সোশ্যাল মিডিয়া।"],
    sum: [
      "We plan and run paid and organic campaigns on Google, Facebook, Instagram and LinkedIn, aimed at enquiries rather than empty clicks, and report what each taka produced.",
      "আমরা গুগল, ফেসবুক, ইনস্টাগ্রাম ও লিংকডইনে পেইড ও অর্গানিক ক্যাম্পেইন পরিকল্পনা ও পরিচালনা করি, ফাঁকা ক্লিক নয়, জিজ্ঞাসার লক্ষ্যে, এবং প্রতিটি টাকা কী ফল দিল তা জানাই।",
    ],
    inc: [
      ["Google Ads (search) campaigns", "গুগল অ্যাডস (সার্চ) ক্যাম্পেইন"],
      ["Facebook and Instagram ads", "ফেসবুক ও ইনস্টাগ্রাম বিজ্ঞাপন"],
      ["Social media content and page management", "সোশ্যাল মিডিয়া কনটেন্ট ও পেজ ব্যবস্থাপনা"],
      ["LinkedIn marketing for business customers", "ব্যবসায়িক গ্রাহকদের জন্য লিংকডইন মার্কেটিং"],
    ],
    ben: [
      ["Spend you can trace", "হিসাবযোগ্য খরচ", "Reports link spending to calls, messages and enquiries.", "রিপোর্টে খরচের সাথে কল, মেসেজ ও জিজ্ঞাসা মেলানো থাকে।"],
      ["Consistent presence", "ধারাবাহিক উপস্থিতি", "Regular posts keep your pages active and credible.", "নিয়মিত পোস্ট আপনার পেজকে সক্রিয় ও বিশ্বাসযোগ্য রাখে।"],
    ],
    aud: [["Businesses launching or growing online", "অনলাইনে শুরু বা বাড়তে চাওয়া ব্যবসা"]],
  },
];

export const SEED_SERVICES: Service[] = ROWS.map((r, i) => ({
  id: r.slug,
  slug: r.slug,
  group: r.group,
  name: b(...r.name),
  tagline: b(...r.tag),
  summary: b(...r.sum),
  includes: r.inc.map(([en, bn]) => b(en, bn)),
  benefits: r.ben.map(([te, tb, xe, xb]) => ({ title: b(te, tb), text: b(xe, xb) })),
  audience: r.aud.map(([en, bn]) => b(en, bn)),
  icon: r.icon,
  published: true,
  featured: ["managed-it-services", "it-support-helpdesk", "network-solutions", "firewall-network-security", "web-development", "seo-services"].includes(r.slug),
  order: i + 1,
  updatedAt: NOW,
}));
