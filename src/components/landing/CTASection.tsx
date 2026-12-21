import * as React from "react";
import { Link } from "react-router-dom";
import { usePricingSettings } from "@/hooks/usePricingSettings";
import { ownerLookupsFor } from "@/lib/planUsage";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useScrollAnimation } from "@/hooks/useScrollAnimation";

const CTASection = React.forwardRef<HTMLDivElement>(function CTASection(_props, ref) {
  const { actionCosts, plans: planRules } = usePricingSettings();
  const freeLookups = ownerLookupsFor(planRules.free.credits, actionCosts.owner_contact);
  const { ref: scrollRef, isVisible } = useScrollAnimation();

  return (
    <div ref={ref} style={{ display: "contents" }}>
    <section className="py-24">
      <div ref={scrollRef} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className={`transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
            See {freeLookups} owners in your city, free.
          </h2>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">
            Search a city, look up the owners you want, and keep every follow-up organized.
          </p>

          <Button
            size="lg"
            asChild
            className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-6 text-base group"
          >
            <Link to="/auth?mode=signup">
              See {freeLookups} owners free
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
    </div>
  );
});

CTASection.displayName = "CTASection";

export default CTASection;
