import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "@/components/landing/Footer";
import Navbar from "@/components/landing/Navbar";
import { Seo } from "@/components/Seo";
import { comparisonIndex, competitorComparisons, competitorSlugs } from "@/data/competitors";

export default function CompareIndex() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo title={comparisonIndex.title} description={comparisonIndex.description} path="/compare" />
      <Navbar />
      <main>
        <section className="mx-auto max-w-5xl px-4 pb-16 pt-32 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">{comparisonIndex.heading}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">{comparisonIndex.intro}</p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {competitorSlugs.map((slug) => {
              const comparison = competitorComparisons[slug];
              return (
                <Link
                  key={slug}
                  to={comparison.path}
                  className="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
                  aria-label={`Compare Brivano and ${comparison.name}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-foreground">Brivano vs {comparison.name}</h2>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{comparison.h1Suffix}</p>
                    </div>
                    <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
