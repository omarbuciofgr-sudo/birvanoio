import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/landing/Footer";
import Navbar from "@/components/landing/Navbar";
import { Seo } from "@/components/Seo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { plans } from "@/components/landing/Pricing";
import { usePricingSettings } from "@/hooks/usePricingSettings";
import { ownerLookupsFor } from "@/lib/planUsage";
import {
  competitorComparisons,
  competitorSlugs,
  type CompetitorSlug,
} from "@/data/competitors";

function fillPricingTokens(text: string, starterPrice: number, starterLookups: number) {
  return text
    .split("{starterPrice}").join(starterPrice.toLocaleString())
    .split("{starterLookups}").join(starterLookups.toLocaleString());
}

export default function CompetitorComparison({ competitor }: { competitor: CompetitorSlug }) {
  const comparison = competitorComparisons[competitor];
  const { actionCosts, plans: planRules } = usePricingSettings();
  const starter = plans.find((plan) => plan.name === "Starter");
  const starterPrice = starter?.monthlyPrice ?? 0;
  const freeLookups = ownerLookupsFor(planRules.free.credits, actionCosts.owner_contact);
  const starterLookups = ownerLookupsFor(planRules.starter.credits, actionCosts.owner_contact);

  const brivanoFacts: Record<string, string> = {
    "Starting price": `Free plan. Paid plans from $${starterPrice.toLocaleString()}/month.`,
    "Free plan or trial": `Free plan with ${freeLookups.toLocaleString()} owner contact lookups, no credit card.`,
    "FSBO leads": "Included on every plan, including Free.",
    "FRBO leads": "Included on every plan, including Free.",
    "Other lead types": "None. No expired listings, pre-foreclosures or neighborhood search.",
    "How you get leads": "You search a city when you want and look up an owner's contact info one listing at a time. A lookup uses credits only when a contact is found.",
    "Calling tools": "Calls, texts and email from the lead record. No multi-line power dialer.",
    Scripts: "FSBO and FRBO call scripts by role (agent, leasing agent, property manager, investor) in the Playbook.",
    "Contact data": "Owner phone and email when available. Not every owner has contact info on file.",
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo title={comparison.title} description={comparison.description} path={comparison.path} />
      <Navbar />
      <main>
        <section className="mx-auto max-w-5xl px-4 pb-12 pt-32 sm:px-6 lg:px-8">
          <p className="mb-3 text-xs font-medium uppercase tracking-widest text-primary">Compare Brivano</p>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Brivano vs {comparison.name}: {comparison.h1Suffix}</h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">{comparison.intro}</p>
          <p className="mt-8 max-w-3xl rounded-lg border border-border bg-card p-4 text-sm leading-6 text-muted-foreground">
            Prices and features for {comparison.name} were checked on its own website on {comparison.asOf} and can change. Confirm current details at{" "}
            {comparison.sources.map((source, index) => (
              <span key={source.url}>
                {index > 0 && " and "}
                <a href={source.url} target="_blank" rel="nofollow noopener noreferrer" className="text-primary underline underline-offset-4">{source.label}</a>
              </span>
            ))}.
          </p>
        </section>

        <section aria-label={`Brivano and ${comparison.name} comparison`} className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <caption className="sr-only">Side-by-side comparison of Brivano and {comparison.name}</caption>
              <thead className="bg-muted/50">
                <tr>
                  <th scope="col" className="w-[20%] px-5 py-4 font-semibold text-foreground">Feature</th>
                  <th scope="col" className="w-[40%] px-5 py-4 font-semibold text-foreground">Brivano</th>
                  <th scope="col" className="w-[40%] px-5 py-4 font-semibold text-foreground">{comparison.name}</th>
                </tr>
              </thead>
              <tbody>
                {comparison.rows.map((row) => (
                  <tr key={row.label} className="border-t border-border align-top">
                    <th scope="row" className="px-5 py-4 font-medium text-foreground">{row.label}</th>
                    <td className="px-5 py-4 leading-6 text-muted-foreground">{row.brivano ?? brivanoFacts[row.label]}</td>
                    <td className="px-5 py-4 leading-6 text-muted-foreground">{row.competitor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-6 px-4 pb-16 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-bold text-foreground">When {comparison.name} is the better fit</h2>
            <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-6 text-muted-foreground">
              {comparison.competitorFit.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-display text-2xl font-bold text-foreground">When Brivano is the better fit</h2>
            <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-6 text-muted-foreground">
              {comparison.brivanoFit.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-16 sm:px-6 lg:px-8">
          <h2 className="mb-6 font-display text-3xl font-bold text-foreground">Questions</h2>
          <Accordion type="single" collapsible>
            {comparison.faqs.map((faq) => (
              <AccordionItem key={faq.question} value={faq.question}>
                <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                <AccordionContent className="leading-6 text-muted-foreground">
                  {fillPricingTokens(faq.answer, starterPrice, starterLookups)}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-foreground">See {freeLookups.toLocaleString()} owners in your city, free.</h2>
          <Button asChild size="lg" className="mt-8 gap-2">
            <Link to="/auth?mode=signup">See {freeLookups.toLocaleString()} owners free <ArrowRight className="h-4 w-4" /></Link>
          </Button>
          <p className="mt-5 text-sm">
            <Link to="/pricing" className="text-primary underline underline-offset-4">See Brivano pricing</Link>
          </p>
        </section>

        <nav aria-label="Related comparisons" className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-12 text-sm text-muted-foreground sm:px-6 lg:px-8">
          <span className="font-medium text-foreground">Related</span>
          {competitorSlugs.filter((slug) => slug !== competitor).map((slug) => (
            <Link key={slug} to={competitorComparisons[slug].path} className="text-primary underline underline-offset-4">Brivano vs {competitorComparisons[slug].name}</Link>
          ))}
          <Link to="/who-we-help/agents" className="text-primary underline underline-offset-4">FSBO leads for agents</Link>
          <Link to="/frbo-leads" className="text-primary underline underline-offset-4">FRBO leads</Link>
        </nav>

        <p className="mx-auto max-w-4xl px-4 pb-16 text-xs leading-5 text-muted-foreground sm:px-6 lg:px-8">
          {comparison.name} is a trademark of its owner. Brivano is not affiliated with or endorsed by {comparison.name}.
        </p>
      </main>
      <Footer />
    </div>
  );
}
