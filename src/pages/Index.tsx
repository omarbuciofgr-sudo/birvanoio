import * as React from "react";
import { Seo } from "@/components/Seo";
import { usePricingSettings } from "@/hooks/usePricingSettings";
import { ownerLookupsFor } from "@/lib/planUsage";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";

import HowItWorks from "@/components/landing/HowItWorks";
import Services from "@/components/landing/Services";
import ProductDemo from "@/components/landing/ProductDemo";
import Pricing from "@/components/landing/Pricing";
import CTASection from "@/components/landing/CTASection";
import Footer from "@/components/landing/Footer";
import ChatWidget from "@/components/landing/ChatWidget";
import ExitIntentPopup from "@/components/landing/ExitIntentPopup";
import FAQ from "@/components/landing/FAQ";
import DataQuality from "@/components/landing/DataQuality";
import CustomerProof from "@/components/landing/CustomerProof";
import { useLocation } from "react-router-dom";

const Index = React.forwardRef<HTMLDivElement>(function Index(_props, ref) {
  const { hash } = useLocation();
  const { actionCosts, plans: planRules } = usePricingSettings();
  const freeLookups = ownerLookupsFor(planRules.free.credits, actionCosts.owner_contact);
  React.useEffect(() => {
    if (!hash) return;
    const id = decodeURIComponent(hash.slice(1));
    document.getElementById(id)?.scrollIntoView();
  }, [hash]);
  return (
    <div ref={ref} className="min-h-screen bg-background">
      <Seo
        title="FSBO and FRBO Leads with Owner Contact Info | Brivano"
        description={`Search any US city for FSBO and FRBO listings and look up the owner's phone and email when available. See ${freeLookups} owners free, no credit card.`}
        path="/"
      />
      <Navbar />
      <Hero />
      
      {/* Core value prop: what you get & how it works */}
      <ProductDemo />
      <HowItWorks />
      <Services />
      <DataQuality />
      <CustomerProof />
      <Pricing />
      <FAQ />
      <CTASection />
      <Footer />
      <ChatWidget />
      <ExitIntentPopup />
    </div>
  );
});

Index.displayName = "Index";

export default Index;
