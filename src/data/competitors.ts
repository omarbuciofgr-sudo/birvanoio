export const COMPARISON_AS_OF = "December 21, 2026";

export type CompetitorSlug = "redx" | "vulcan7" | "landvoice" | "propstream";

export type ComparisonRow = {
  label: string;
  competitor: string;
  /** Used only where this page replaces one of the shared Brivano rows. */
  brivano?: string;
};

export type CompetitorComparison = {
  name: string;
  asOf: string;
  path: string;
  title: string;
  description: string;
  h1Suffix: string;
  intro: string;
  sources: Array<{ label: string; url: string }>;
  rows: ComparisonRow[];
  competitorFit: string[];
  brivanoFit: string[];
  faqs: Array<{ question: string; answer: string }>;
};

export const comparisonIndex = {
  title: "Compare Brivano to REDX, Vulcan7, Landvoice and PropStream",
  description: "Side-by-side comparisons of Brivano with REDX, Vulcan7, Landvoice and PropStream for FSBO and FRBO prospecting, with sourced prices and dates.",
  heading: "Compare Brivano",
  intro: "Side-by-side comparisons with other real estate lead tools, with sources and dates.",
};

export const competitorComparisons: Record<CompetitorSlug, CompetitorComparison> = {
  redx: {
    name: "REDX",
    asOf: COMPARISON_AS_OF,
    path: "/compare/redx",
    title: "REDX Alternative for FSBO and FRBO Leads | Brivano",
    description: "Compare Brivano and REDX for FSBO and FRBO leads: prices from each company's site, lead types, calling tools and when each one fits.",
    h1Suffix: "FSBO and FRBO leads compared",
    intro: "REDX sells several seller lead types and dialers, bought one at a time or in bundles. Brivano does one thing: it finds homes and rentals listed by the owner in the city you search and looks up the owner's contact info.",
    sources: [
      { label: "REDX pricing", url: "https://www.redx.com/pricing" },
      { label: "REDX FSBO leads", url: "https://www.redx.com/products/fsbo-leads" },
    ],
    rows: [
      { label: "Starting price", competitor: "$60/month for one lead type. Bundles: Core $199/month, Connect $299/month, Pro $349/month." },
      { label: "Free plan or trial", competitor: "None listed on its pricing page." },
      { label: "FSBO leads", competitor: "Yes. $60/month as a single lead type, or included in every bundle." },
      { label: "FRBO leads", competitor: "Yes. $60/month as a single lead type, or included in every bundle." },
      { label: "Other lead types", competitor: "Expired listings, GeoLeads and pre-foreclosures." },
      { label: "How you get leads", competitor: "FSBO leads are delivered daily." },
      { label: "Calling tools", competitor: "Single-line power dialer in Connect. Multi-line power dialer (3 lines) in Pro." },
      { label: "Scripts", competitor: "Not listed on its pricing page." },
      { label: "Contact data", competitor: "Landline and mobile numbers, cross-checked against the Do Not Call list (FSBO product page)." },
    ],
    competitorFit: [
      "You want expired listings, pre-foreclosures or neighborhood prospecting as well as FSBO and FRBO.",
      "You want a power dialer, including a multi-line one, in the same subscription.",
      "You want new FSBO leads delivered every day without running a search.",
    ],
    brivanoFit: [
      "You only work FSBO and FRBO owners and want both in one plan.",
      "You want to start on a free plan and pay only when an owner's contact is found.",
      "You want call scripts for your role next to each lead.",
    ],
    faqs: [
      {
        question: "Is Brivano cheaper than REDX?",
        answer: "It depends on what you need. On REDX's site, FSBO and FRBO are $60 a month each as single lead types. Brivano's Starter plan is ${starterPrice} a month and includes both, with {starterLookups} owner contact lookups a month. REDX also sells lead types and dialers Brivano does not have.",
      },
      {
        question: "Does Brivano have expired listings?",
        answer: "No. Brivano covers homes and rentals listed by the owner. For expired listings you need a tool like REDX.",
      },
    ],
  },
  vulcan7: {
    name: "Vulcan7",
    asOf: COMPARISON_AS_OF,
    path: "/compare/vulcan7",
    title: "Vulcan7 Alternative for FSBO and FRBO Leads | Brivano",
    description: "Compare Brivano and Vulcan7 for FSBO and FRBO leads: what each plan includes, calling tools and when each one fits.",
    h1Suffix: "FSBO and FRBO leads compared",
    intro: "Vulcan7 is an all-in-one prospecting system built around expired listings, with a multi-line dialer, CRM and training in every plan. Brivano is narrower: homes and rentals listed by the owner, searched by city, with the owner's contact info and call scripts.",
    sources: [
      { label: "Vulcan7 packages", url: "https://www.vulcan7.com/packages" },
    ],
    rows: [
      { label: "Starting price", competitor: "Not published on its packages page. Three plans: Essential, Executive and Ultimate. Extra users are $75/month each." },
      { label: "Free plan or trial", competitor: "None listed on its packages page." },
      { label: "FSBO leads", competitor: "Included in Executive and Ultimate. An add-on for Essential." },
      { label: "FRBO leads", competitor: "Included in Ultimate. An add-on for Essential and Executive." },
      { label: "Other lead types", competitor: "Expired leads on every plan. Neighborhood Search on Executive and Ultimate. Pre-foreclosure as an add-on or on request." },
      { label: "How you get leads", competitor: "Leads delivered daily." },
      { label: "Calling tools", competitor: "Multi-line dialer (up to 4 lines) and CRM on every plan." },
      { label: "Scripts", competitor: "Training through Vulcan7 Academy and weekly live sessions." },
      { label: "Contact data", competitor: "See Vulcan7's site." },
    ],
    competitorFit: [
      "Expired listings are your main lead source.",
      "You want a multi-line dialer, CRM and training in one subscription.",
      "You make a high volume of calls every day.",
    ],
    brivanoFit: [
      "You want published prices and a free plan to start.",
      "You only work FSBO and FRBO owners and want both on every plan.",
      "You want to pay only when an owner's contact is found.",
    ],
    faqs: [
      {
        question: "How much does Vulcan7 cost?",
        answer: "Vulcan7 does not publish prices on its packages page as of December 21, 2026. Contact Vulcan7 for a quote. Brivano's prices are on the pricing page.",
      },
      {
        question: "Does Brivano have a multi-line dialer?",
        answer: "No. You can call, text and email from the lead record, but Brivano does not have a multi-line power dialer.",
      },
    ],
  },
  landvoice: {
    name: "Landvoice",
    asOf: COMPARISON_AS_OF,
    path: "/compare/landvoice",
    title: "Landvoice Alternative for FSBO and FRBO Leads | Brivano",
    description: "Compare Brivano and Landvoice for FSBO leads: prices from each company's site, lead types and when each one fits.",
    h1Suffix: "FSBO and FRBO leads compared",
    intro: "Landvoice bundles FSBO data with expired listings, neighborhood search, pre-foreclosures and call capture in four monthly plans. Brivano covers homes and rentals listed by the owner, searched by city, with the owner's contact info and call scripts.",
    sources: [
      { label: "Landvoice pricing", url: "https://www.landvoice.com/pricing" },
    ],
    rows: [
      { label: "Starting price", competitor: "Monthly plans: Starter $87, Essential $127, Pro $177, Elite $227. Quarterly and annual billing are also offered." },
      { label: "Free plan or trial", competitor: "None listed on its pricing page." },
      { label: "FSBO leads", competitor: "Included. FSBO data for 2 areas." },
      { label: "FRBO leads", competitor: "Not listed on its pricing page." },
      { label: "Other lead types", competitor: "Expired listings, Neighborhood Search (3,000 monthly search results), pre-foreclosure data for 2 counties, and Call Capture." },
      { label: "How you get leads", competitor: "FSBO listings collected daily." },
      { label: "Calling tools", competitor: "Not listed on its pricing page." },
      { label: "Scripts", competitor: "Not listed on its pricing page." },
      { label: "Contact data", competitor: "Numbers on the National Do Not Call Registry are indicated. No long-term contracts." },
    ],
    competitorFit: [
      "You want expired listings, pre-foreclosures or neighborhood search along with FSBO data.",
      "You work the same one or two areas every day.",
      "You want a toll-free call capture number for your marketing.",
    ],
    brivanoFit: [
      "You work rentals listed by the owner (FRBO) as well as FSBO.",
      "You want to search any US city, not a fixed set of areas.",
      "You want a free plan and to pay only when an owner's contact is found.",
    ],
    faqs: [
      {
        question: "Does Landvoice have FRBO leads?",
        answer: "FRBO leads are not listed on Landvoice's pricing page as of December 21, 2026. Ask Landvoice to confirm. Brivano includes FRBO on every plan.",
      },
      {
        question: "Is Brivano cheaper than Landvoice?",
        answer: "Landvoice's monthly plans start at $87 and include several lead types. Brivano has a free plan and paid plans from ${starterPrice} a month, covering FSBO and FRBO only.",
      },
    ],
  },
  propstream: {
    name: "PropStream",
    asOf: COMPARISON_AS_OF,
    path: "/compare/propstream",
    title: "PropStream Alternative for Owner-Listed Leads | Brivano",
    description: "Compare Brivano and PropStream: PropStream's plans and prices from its own site, what each tool is built for, and when each one fits.",
    h1Suffix: "two different tools compared",
    intro: "PropStream is a nationwide property data platform for building lead lists. Brivano is much narrower: it finds homes and rentals listed by the owner in the city you search and looks up the owner's contact info.",
    sources: [
      { label: "PropStream pricing", url: "https://www.propstream.com/pricing" },
      { label: "PropStream cost guide", url: "https://www.propstream.com/news/how-much-does-propstream-cost" },
    ],
    rows: [
      { label: "Starting price", competitor: "Essentials $99/month, Pro $199/month, Elite $699/month. With annual billing: $81, $165 and $583 a month." },
      { label: "Free plan or trial", competitor: "7-day free trial with 50 free leads." },
      { label: "Built for", competitor: "Nationwide property data and lead lists, including off-market properties.", brivano: "Homes and rentals listed by the owner (FSBO and FRBO), searched by city." },
      { label: "Other lead types", competitor: "See PropStream's site for its list types.", brivano: "None. No expired listings, pre-foreclosures or neighborhood search." },
      { label: "How you get leads", competitor: "You build and save lists. Monthly saves and exports: 25,000 on Essentials, 50,000 on Pro, 100,000 on Elite." },
      { label: "Skip tracing", competitor: "On Essentials, 12 cents per contact or free with the $30/month PropStream Connect add-on. Free through PropStream Connect on Pro and Elite.", brivano: "Owner contact lookup on each listing, charged in credits only when a contact is found." },
      { label: "Calling tools", competitor: "See PropStream's site." },
      { label: "Scripts", competitor: "Not listed on its pricing page." },
    ],
    competitorFit: [
      "You need property data and lead lists across a whole market, including off-market properties.",
      "You build and export large lists for mail or calling campaigns.",
      "You are an investor who works many lead types beyond owner-listed properties.",
    ],
    brivanoFit: [
      "You want owners who are listing a home or rental themselves right now.",
      "You want a free plan and a lower monthly price for a narrower job.",
      "You want call scripts for your role next to each lead.",
    ],
    faqs: [
      {
        question: "Is Brivano a replacement for PropStream?",
        answer: "Not for most PropStream users. PropStream is a broad property data platform. Brivano only covers homes and rentals listed by the owner. Some agents and investors use a tool like Brivano for FSBO and FRBO calls alongside a data platform.",
      },
      {
        question: "How much does PropStream cost?",
        answer: "On PropStream's site as of December 21, 2026: Essentials $99, Pro $199 and Elite $699 a month, or $81, $165 and $583 a month with annual billing.",
      },
    ],
  },
};

export const competitorSlugs = Object.keys(competitorComparisons) as CompetitorSlug[];
