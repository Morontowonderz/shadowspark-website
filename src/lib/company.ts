/**
 * Company facts shared by the home hero, the About page and trust strips.
 *
 * Only list what can be checked: no client names, user counts, uptime figures,
 * certifications or testimonials until there is evidence for them.
 */

export const company = {
  name: "ShadowSpark Technologies",
  country: "Nigeria",
  city: "Lagos, Nigeria",
  linkedinUrl: "https://linkedin.com/company/shadowspark",
  founder: {
    name: "Stephen Okoronkwo",
    role: "Founder",
    focus: "AI systems architect and full-stack developer",
    bio: "Stephen builds AI automation, backend platforms, agentic systems and practical products for African businesses. He founded ShadowSpark Technologies to turn that work into products people can use.",
  },
  summary:
    "An independent product and technology company from Nigeria. We design, build and run our own software products, and we build applied-AI systems with businesses that need them.",
} as const;

export type TrustSignal = {
  title: string;
  detail: string;
};

/** Statements a visitor can verify on this site or on the product itself. */
export const trustSignals: TrustSignal[] = [
  {
    title: "Founder-led",
    detail: "Built and run by founder Stephen Okoronkwo.",
  },
  {
    title: "Made in Nigeria",
    detail: "Naira pricing, Paystack and WhatsApp where customers expect them.",
  },
  {
    title: "Products you can open",
    detail: "Lodgist is live today at lodgist.online.",
  },
  {
    title: "People stay in charge",
    detail: "AI suggests; an operator reviews decisions that matter.",
  },
  {
    title: "Honest by default",
    detail:
      "Example data is labelled as example data, and every product shows its real status.",
  },
];

/** What the company does, in the order the home page and About page present it. */
export const practiceAreas = [
  {
    title: "Our own products",
    body: "Software we build and run ourselves, in property, AI automation, logistics and consumer apps, starting with Lodgist.",
    href: "/products",
    cta: "See the products",
  },
  {
    title: "Applied AI and automation",
    body: "WhatsApp assistants, document and compliance review, and agent tooling, designed so a person can check what the AI did.",
    href: "/architecture",
    cta: "How we build AI systems",
  },
  {
    title: "Fintech workflow pilots",
    body: "Scoped pilots for lenders and microfinance banks covering loan intake, identity checks and payment recovery.",
    href: "/#solutions",
    cta: "Explore the pilot",
  },
] as const;

/** Working principles, used on the About page. */
export const principles = [
  {
    title: "Evidence before assumptions",
    body: "We say what is live, what is in pilot and what is still an experiment.",
  },
  {
    title: "Build, test, verify",
    body: "Automated tests and sample-data modes come before real accounts are connected.",
  },
  {
    title: "Automate the repeatable",
    body: "Software takes the routine work so people can focus on decisions.",
  },
  {
    title: "Security by design",
    body: "Read-only defaults, clear data boundaries and tenant isolation from the start.",
  },
] as const;
