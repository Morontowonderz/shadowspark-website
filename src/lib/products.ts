/**
 * ShadowSpark product catalogue.
 *
 * Every entry is written from the product's own repository README. Keep it
 * honest: no invented users, customers, revenue or performance figures, and
 * only link to a live URL that actually serves the product.
 */

export const productStatuses = [
  "Live",
  "Pilot",
  "In development",
  "Prototype",
  "Experimental",
] as const;

export type ProductStatus = (typeof productStatuses)[number];

export const productCategories = [
  "Property & real estate",
  "AI & business tools",
  "Logistics",
  "Consumer apps",
  "Labs",
] as const;

export type ProductCategory = (typeof productCategories)[number];

export type ProductModule = {
  name: string;
  summary: string;
};

export type Product = {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  category: ProductCategory;
  status: ProductStatus;
  platforms: string[];
  highlights: string[];
  modules?: ProductModule[];
  stack: string[];
  /** Public URL that serves the product today. Omit when nothing is live. */
  liveUrl?: string;
  featured?: boolean;
};

export const products: Product[] = [
  {
    slug: "lodgist",
    name: "Lodgist",
    tagline: "Find a place in Nigeria you can actually trust.",
    summary:
      "Property discovery, listing and management for Nigerian cities, on the web and on Android.",
    category: "Property & real estate",
    status: "Live",
    platforms: ["Web", "Android (in development)"],
    highlights: [
      "Listings for rent, sale and short-let across Nigerian cities",
      "Search and filter by location, price, property type and bedrooms",
      "Landlord and agent dashboard with tenant inquiries",
      "Maps integration and virtual tours",
      "Android app with saved searches, agent chat, new-match alerts and an offline listing cache",
    ],
    stack: ["Next.js", "Kotlin", "Android (MVVM, Room, Retrofit)"],
    liveUrl: "https://lodgist.online",
    featured: true,
  },
  {
    slug: "chatforge",
    name: "ChatForge",
    tagline: "A 24/7 WhatsApp AI sales rep for Nigerian businesses.",
    summary:
      "Multi-tenant SaaS that answers customers on WhatsApp in English and Pidgin, qualifies leads, quotes prices in naira and hands over to a person when it matters.",
    category: "AI & business tools",
    status: "In development",
    platforms: ["Web dashboard", "WhatsApp"],
    highlights: [
      "Conversations in English and Nigerian Pidgin",
      "Lead qualification, naira price quotes and automatic follow-ups",
      "Paystack payment links collected inside the chat",
      "Escalation to a human with the full conversation attached",
      "Tenant console for conversations, leads, broadcasts, analytics and billing",
      "Runs end to end in mock mode, with no external accounts, for demos and testing",
    ],
    stack: [
      "Next.js",
      "Fastify",
      "TypeScript",
      "PostgreSQL (Prisma)",
      "BullMQ",
    ],
    featured: true,
  },
  {
    slug: "delivery",
    name: "ShadowSpark Delivery",
    tagline:
      "Delivery platforms for Nigeria, with an AI assistant on every page.",
    summary:
      "A family of delivery products in naira — food and grocery, parcels, multi-merchant marketplace and enterprise fleet — sharing one AI agent toolkit.",
    category: "Logistics",
    status: "Prototype",
    platforms: ["Web"],
    highlights: [
      "Four delivery products built on one shared AI agent toolkit",
      "AI assistant for order status, rescheduling, returns and hand-off to a human",
      "Live order status timeline with driver and ETA",
      "Paystack or cash at checkout, prices in naira",
      "Runs on sample data with a rule-based assistant; a real model is a one-line switch",
    ],
    modules: [
      {
        name: "Cyberfood",
        summary:
          "Restaurant and grocery ordering with menus, dietary tags, delivery time slots and order tracking.",
      },
      {
        name: "Courier",
        summary:
          "Instant parcel quotes, live tracking and smart dispatch for parcels across Nigeria.",
      },
      {
        name: "Market",
        summary:
          "One checkout across many merchants, with customer, merchant and driver portals.",
      },
      {
        name: "Fleet",
        summary:
          "Enterprise logistics: CSV bulk upload, route planning, reports and cold-chain alerts.",
      },
    ],
    stack: ["Next.js", "React", "TypeScript", "Prisma", "Tailwind CSS"],
    featured: true,
  },
  {
    slug: "compliance-review",
    name: "Compliance Review",
    tagline: "Exception briefs for compliance teams, read-only by design.",
    summary:
      "A compliance review service that assembles an exception brief from case data for a human reviewer to act on.",
    category: "AI & business tools",
    status: "Pilot",
    platforms: ["API"],
    highlights: [
      "Produces a compliance exception brief for human review",
      "Read-only: it does not take actions on its own",
      "Authenticated API with idempotency keys on every request",
      "Pilot runs on test fixtures only, with no production personal data",
    ],
    stack: ["Python", "FastAPI", "SQLite"],
  },
  {
    slug: "thriftysales",
    name: "ThriftySales",
    tagline: "Nigeria's marketplace for second-hand property.",
    summary:
      "A marketplace for second-hand apartments, houses, land and shops, priced in naira, so sellers find real value and sell fast.",
    category: "Property & real estate",
    status: "In development",
    platforms: ["Web", "WhatsApp"],
    highlights: [
      "Listings for apartments, houses, land and shops",
      "Paystack payments for featured listings and seller subscriptions",
      "Photo uploads and a WhatsApp bot for enquiries",
      "Admin dashboard for listings and payments",
    ],
    stack: ["React", "Vite", "Node.js", "Express", "MongoDB"],
  },
  {
    slug: "moronto-mornica",
    name: "Moronto Mornica",
    tagline: "Music for real people, with African music at the centre.",
    summary:
      "An offline-first music player for your own audio files, tuned for Afrobeats and Amapiano.",
    category: "Consumer apps",
    status: "In development",
    platforms: ["Web"],
    highlights: [
      "Up to 20 resumable queues that remember track and position",
      "Offline library by queue, track, folder, album, artist and playlist",
      "Import MP3, WAV, FLAC, M4A, OGG and AAC files for offline playback",
      "5-band equaliser and bass boost with Afrobeats and Amapiano presets",
      "Tag editor, synced lyrics, playback speed and sleep timer",
    ],
    stack: ["React", "TypeScript", "Web Audio API", "Express"],
  },
  {
    slug: "shortcutos",
    name: "ShortcutOS",
    tagline:
      "A verification-first runtime kernel for AI agents and automation.",
    summary:
      "A portable TypeScript kernel that keeps agents honest: a claim is not marked verified until there is evidence, and work is not marked complete before it is checked.",
    category: "Labs",
    status: "Experimental",
    platforms: ["Node.js library", "CLI"],
    highlights: [
      "Evidence-based verification states for every claim",
      "Persistent memory with history, corrections and deletions kept on record",
      "Verification before completion built into the task lifecycle",
      "Clear authority ordering between instructions and context",
      "Self-check command and a deterministic conformance audit",
      "No runtime dependencies",
    ],
    stack: ["TypeScript", "Node.js"],
  },
  {
    slug: "spatial-lab",
    name: "Spatial Lab",
    tagline: "Neighbourhood context for property decisions.",
    summary:
      "Research into map-based context around a property, such as nearby hospitals, schools, markets and pharmacies, to support Lodgist in the future.",
    category: "Labs",
    status: "Experimental",
    platforms: ["Web"],
    highlights: [
      "Property pin with nearby hospitals, schools, markets and pharmacies",
      "Privacy boundary: no tracking of people, cameras, aircraft, ships or satellites",
      "Area context is information, never a safety rating",
      "Planned next: traffic and weather, terrain, AI summaries labelled as inference",
    ],
    stack: ["TypeScript", "Maps"],
  },
  {
    slug: "client-portal",
    name: "Client Portal",
    tagline: "One place for ShadowSpark clients to follow their project.",
    summary:
      "A client dashboard for project milestones, invoices and analytics.",
    category: "AI & business tools",
    status: "In development",
    platforms: ["Web"],
    highlights: ["Project milestones", "Invoices", "Analytics"],
    stack: ["React", "TanStack Start", "TypeScript", "Tailwind CSS"],
  },
];

/** Returns the product with this slug, or undefined. */
export function getProduct(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

/** Products marked for the home page, in catalogue order. */
export function featuredProducts(): Product[] {
  return products.filter((product) => product.featured);
}

/** Products grouped by category, keeping the category order above and skipping empty groups. */
export function productsByCategory(): {
  category: ProductCategory;
  items: Product[];
}[] {
  return productCategories
    .map((category) => ({
      category,
      items: products.filter((product) => product.category === category),
    }))
    .filter((group) => group.items.length > 0);
}
