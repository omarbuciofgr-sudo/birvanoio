import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { ArrowRight, Contact, Search, Send } from "lucide-react";
import { BrivanoLogo } from "@/components/BrivanoLogo";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { usePricingSettings } from "@/hooks/usePricingSettings";
import { callScripts, fillTokens } from "@/data/playbookContent";

type Audience = "property-managers" | "investors" | "frbo-leads";

const paths: Record<Audience, string> = {
  "property-managers": "/who-we-help/property-managers",
  investors: "/who-we-help/investors",
  "frbo-leads": "/frbo-leads",
};

const relatedLinks = [
  { to: "/who-we-help/agents", label: "FSBO leads for agents" },
  { to: "/frbo-leads", label: "FRBO leads" },
  { to: "/who-we-help/property-managers", label: "Property management leads" },
  { to: "/who-we-help/investors", label: "Leads for investors" },
  { to: "/pricing", label: "Pricing" },
];

const audiences = {
  "property-managers": {
    title: "Property Management Leads: Find FRBO Landlords | Brivano",
    description: "Find for-rent-by-owner listings in any US city, get the landlord's contact info when available, and call with a property management script. Start free.",
    eyebrow: "For property managers",
    headline: "Property management leads in your city, with the script to call them",
    subhead: "Find landlords renting out their own property, get their contact info when available, and reach out with a script written for property management companies, all in one place.",
    stepsHeading: "How to get property management leads with Brivano",
    steps: [
      { icon: Search, title: "Search your city", text: "Enter any US city and choose renting to see rentals listed by their owners, with rent, days listed and a link to the original listing." },
      { icon: Contact, title: "Get the owner's contact info", text: "Open a listing to look up the owner's name, phone and email when available. Save the ones you want to My Leads." },
      { icon: Send, title: "Call with the property manager script", text: "Open the FRBO property management script right on the lead, log the outcome, and set a follow-up so no landlord slips through." },
    ],
    contactHeading: "What contact info you get",
    scriptHeading: "Sample property management script",
    scriptIntro: "A few lines from the FRBO property management script included in the Brivano Playbook.",
    scripts: [{ id: "frbo-pm", label: "", objection: "I like being in control.", openerOnly: false }],
    sample: { ownerName: "Dana", street: "Elm Street", yourName: "Alex", area: "Naperville", company: "ABC Property Management", phone: "" },
    faqHeading: "Property management lead questions",
    faqs: [
      { q: "What is an FRBO lead?", a: "An FRBO (for rent by owner) lead is a landlord advertising a rental without a property manager. Some own several rentals, live far from the property or are tired of tenant calls, which is why they can be good management prospects." },
      { q: "Where do the rental listings come from?", a: "Brivano searches public rental-listing sources for the city you choose and links you to the original listing so you can check the details yourself. Coverage varies by market." },
      { q: "How do I know a rental is listed by the owner and not already managed?", a: "Best matches ranks listings scored as likely listed by the owner, with the reasons when available. A score is a shortlist to review, not proof of ownership, so check the listing before you call." },
      { q: "Is there a script for property managers?", a: "Yes. The Playbook includes an FRBO call script for property management companies with an opener, discovery questions and objection handling, plus voicemail and text templates. AI can also write a first message for any lead, which you review before sending." },
    ],
    closingHeading: "Find your next management client today",
    closingLine: "Search your city free and see which landlords are renting on their own.",
  },
  investors: {
    title: "FSBO & FRBO Leads for Real Estate Investors | Brivano",
    description: "Search any US city for homes and rentals listed by the owner, look up owner contact info when available, and call with investor scripts. Start free.",
    eyebrow: "For real estate investors",
    headline: "FSBO and FRBO leads for investors, with the scripts to call them",
    subhead: "Find owners selling or renting on their own, get their contact info when available, and talk to the decision-maker directly with scripts written for investors.",
    stepsHeading: "How investors find owner leads with Brivano",
    steps: [
      { icon: Search, title: "Search your market", text: "Enter any US city and choose selling, renting or both to see properties listed by their owners, with price, days listed and a link to the original listing." },
      { icon: Contact, title: "Get the owner's contact info", text: "Open a listing to look up the owner's name, phone and email when available. Save the ones you want to My Leads." },
      { icon: Send, title: "Call with an investor script", text: "Open the investor script right on the lead, log the outcome, and set a follow-up so no owner slips through." },
    ],
    contactHeading: "Owner skip tracing on each listing",
    scriptHeading: "Sample investor scripts",
    scriptIntro: "A few lines from the investor call scripts included in the Brivano Playbook.",
    scripts: [
      { id: "fsbo-investor", label: "FSBO: making a direct offer", objection: "You'll lowball me.", openerOnly: false },
      { id: "frbo-investor", label: "FRBO: buying the rental", objection: "", openerOnly: true },
    ],
    sample: { ownerName: "Maria", street: "Oak Street", yourName: "Alex", area: "Naperville", company: "", phone: "" },
    faqHeading: "Investor lead questions",
    faqs: [
      { q: "How do investors use FSBO and FRBO listings?", a: "Both put you in touch with the owner instead of an agent. A FSBO seller may consider a direct offer, and a landlord between tenants may consider selling the rental." },
      { q: "Are these off-market properties?", a: "No. These are properties the owner has publicly listed for sale or for rent. The advantage is reaching the owner directly, not finding unlisted homes." },
      { q: "Where do the listings come from?", a: "Brivano searches public property-listing sources for the city you choose and links you to the original listing so you can check the details yourself. Coverage varies by market." },
      { q: "Do you include scripts for investors?", a: "Yes. The Playbook includes an FSBO direct-offer script and an FRBO script for buying the rental, each with an opener, discovery questions and objection handling, plus voicemail and text templates." },
    ],
    closingHeading: "Find your next deal today",
    closingLine: "Search your market free and see who is selling or renting on their own.",
  },
  "frbo-leads": {
    title: "FRBO Leads: Find For-Rent-By-Owner Landlords | Brivano",
    description: "Find FRBO leads in any US city, get the landlord's contact info when available, and call with ready-made FRBO scripts. Start free with Brivano.",
    eyebrow: "FRBO leads",
    headline: "FRBO leads in your city, with the scripts to call them",
    subhead: "Find landlords renting out their own property, get their contact info when available, and reach out with FRBO scripts for listing, leasing or management, all in one place.",
    stepsHeading: "How to get FRBO leads with Brivano",
    steps: [
      { icon: Search, title: "Search your city", text: "Enter any US city and choose renting to see rentals listed by their owners, with rent, days listed and a link to the original listing." },
      { icon: Contact, title: "Get the owner's contact info", text: "Open a listing to look up the owner's name, phone and email when available. Save the ones you want to My Leads." },
      { icon: Send, title: "Call with an FRBO script", text: "Open the FRBO script for your role right on the lead, log the outcome, and set a follow-up so no landlord slips through." },
    ],
    contactHeading: "What contact info you get",
    scriptHeading: "Sample FRBO scripts",
    scriptIntro: "A few lines from the FRBO call scripts included in the Brivano Playbook.",
    scripts: [
      { id: "frbo-agent", label: "For agents: listing the rental for sale", objection: "Maybe later.", openerOnly: false },
      { id: "frbo-leasing", label: "For leasing agents: tenant placement", objection: "", openerOnly: true },
    ],
    sample: { ownerName: "Maria", street: "Oak Street", yourName: "Alex", area: "Naperville", company: "", phone: "" },
    faqHeading: "FRBO lead questions",
    faqsBeforeContact: 4,
    faqs: [
      { q: "What is an FRBO lead?", a: "An FRBO (for rent by owner) lead is a landlord advertising a rental without an agent or property manager. You can reach them directly, and some are open to help with leasing, management or selling." },
      { q: "Who uses FRBO leads?", a: "Listing agents call landlords who may sell, leasing agents offer tenant placement, property managers offer management, and investors ask about buying the rental. The Playbook has a script for each." },
      { q: "Where do the rental listings come from?", a: "Brivano searches public rental-listing sources for the city you choose and links you to the original listing so you can check the details yourself. Coverage varies by market." },
      { q: "How do I know a rental is listed by the owner?", a: "Best matches ranks listings scored as likely listed by the owner, with the reasons when available. A score is a shortlist to review, not proof of ownership, so check the listing before you call." },
      { q: "Do you include FRBO scripts?", a: "Yes. The Playbook includes FRBO call scripts for agents, leasing agents, property managers and investors, each with an opener, discovery questions and objection handling, plus voicemail and text templates." },
    ],
    closingHeading: "Find your next landlord lead today",
    closingLine: "Search your city free and see which landlords are renting on their own.",
  },
};

function ScriptLines({ text }: { text: string }) {
  return (
    <div className="space-y-2">
      {text.split(/\n+/).filter(Boolean).map((line, i) =>
        /^\[.*\]$/.test(line.trim()) ? (
          <p key={i} className="text-sm italic text-muted-foreground">{line}</p>
        ) : (
          <p key={i} className="text-foreground">{line}</p>
        ),
      )}
    </div>
  );
}

export default function OwnerAudiencePage({ audience }: { audience: Audience }) {
  const { actionCosts } = usePricingSettings();
  const content = audiences[audience];
  const { title, description, sample } = content;
  const path = paths[audience];
  const faqsBeforeContact = "faqsBeforeContact" in content ? content.faqsBeforeContact : 3;
  const faqs = [
    ...content.faqs.slice(0, faqsBeforeContact),
    { q: "What contact info do I get?", a: `Owner name, phone number and email when available. Each owner contact lookup uses ${actionCosts.owner_contact} credits, and a city search uses ${actionCosts.city_search}. Not every owner has contact info on file.` },
    ...content.faqs.slice(faqsBeforeContact),
    { q: "What about Do Not Call rules?", a: "Brivano shows a calling notice before your first call or text, handles STOP replies automatically, and lets you mark any owner as Do not contact. You are still responsible for checking the Do Not Call registry." },
    { q: "Is there a free plan?", a: "Yes. You can start free, run your first city search, and upgrade from Billing when you need more credits." },
  ];

  return (
    <main className="min-h-screen bg-background">
      <Seo title={title} description={description} path={path} />

      <header className="border-b border-border/60">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/"><BrivanoLogo className="h-28" /></Link>
          <Button asChild size="sm"><Link to="/auth?mode=signup">Start Free</Link></Button>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <p className="mb-3 text-xs font-medium uppercase tracking-widest text-primary">{content.eyebrow}</p>
        <h1 className="font-display text-4xl font-bold text-foreground sm:text-5xl">{content.headline}</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {content.subhead}
        </p>
        <Button asChild size="lg" className="mt-10 gap-2">
          <Link to="/auth?mode=signup">Start Free <ArrowRight className="h-4 w-4" /></Link>
        </Button>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="mb-10 text-center font-display text-3xl font-bold text-foreground">{content.stepsHeading}</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {content.steps.map((s, i) => (
            <div key={s.title} className="rounded-xl border border-border bg-card p-6">
              <s.icon className="mb-4 h-6 w-6 text-primary" />
              <h3 className="mb-2 font-semibold text-foreground">{i + 1}. {s.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="mb-6 font-display text-3xl font-bold text-foreground">{content.contactHeading}</h2>
        <div className="rounded-xl border border-border bg-card p-6">
          <ul className="space-y-2 text-foreground">
            <li>Owner name</li>
            <li>Phone number, when available</li>
            <li>Email address, when available</li>
            <li>Property details and a link to the original listing</li>
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            One owner contact lookup uses <strong className="text-foreground">{actionCosts.owner_contact} credits</strong>. A city search uses {actionCosts.city_search} credit. Every plan includes monthly credits, and your first city search is free.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="mb-2 font-display text-3xl font-bold text-foreground">{content.scriptHeading}</h2>
        <p className="mb-6 text-muted-foreground">{content.scriptIntro}</p>
        <div className="space-y-6 rounded-xl border border-border bg-card p-6">
          {content.scripts.map((block) => {
            const script = callScripts.find((s) => s.id === block.id);
            if (!script) return null;
            const objection = script.objections?.find((o) => o.theySay === block.objection);
            return (
              <div key={block.id} className="space-y-6">
                {block.label && <h3 className="font-semibold text-foreground">{block.label}</h3>}
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-widest text-primary">Opener</p>
                  <ScriptLines text={fillTokens(script.opener, sample)} />
                </div>
                {!block.openerOnly && (
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-widest text-primary">Questions to ask</p>
                    <ul className="list-disc space-y-1 pl-5 text-foreground">
                      {script.discovery.slice(0, 3).map((q) => <li key={q}>{fillTokens(q, sample)}</li>)}
                    </ul>
                  </div>
                )}
                {!block.openerOnly && objection && (
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-widest text-primary">When they say "{objection.theySay}"</p>
                    <p className="text-foreground">{fillTokens(objection.youSay, sample)}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="mb-6 font-display text-3xl font-bold text-foreground">{content.faqHeading}</h2>
        <Accordion type="single" collapsible>
          {faqs.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <nav aria-label="Related" className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 text-sm text-muted-foreground sm:px-6 lg:px-8">
        <span className="font-medium text-foreground">Related</span>
        {relatedLinks.filter((link) => link.to !== path).map((link) => (
          <Link key={link.to} to={link.to} className="text-primary underline underline-offset-4">{link.label}</Link>
        ))}
      </nav>

      <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-bold text-foreground">{content.closingHeading}</h2>
        <p className="mt-4 text-muted-foreground">{content.closingLine}</p>
        <Button asChild size="lg" className="mt-8 gap-2">
          <Link to="/auth?mode=signup">Start Free <ArrowRight className="h-4 w-4" /></Link>
        </Button>
      </section>
    </main>
  );
}
