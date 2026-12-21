import * as React from "react";
import { Link } from "react-router-dom";
import { Instagram, Linkedin, Twitter, Mail, Phone } from "lucide-react";
import { BrivanoLogo } from "@/components/BrivanoLogo";

const Footer = React.forwardRef<HTMLElement>(function Footer(_props, ref) {
  const currentYear = new Date().getFullYear();

  return (
    <footer ref={ref} className="py-12 border-t border-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 md:items-end">
          <div className="md:col-span-2 flex flex-col">
            <Link to="/" className="flex items-center mb-3">
              <BrivanoLogo className="h-28" />
            </Link>
            <p className="text-sm text-muted-foreground max-w-lg">
              Find owner-listed properties, get available contact information, and manage your outreach in one place.
            </p>
          </div>

          <div className="flex flex-col">
            <h4 className="font-display text-sm font-semibold text-foreground mb-3">Links</h4>
            <ul className="space-y-2">
              <li><Link to="/features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">AI features</Link></li>
              <li><Link to="/#how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors">How it works</Link></li>
              <li><Link to="/pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</Link></li>
              <li><Link to="/compare" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Compare</Link></li>
              <li><Link to="/about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">About Brivano</Link></li>
              <li><Link to="/customers" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Who uses Brivano</Link></li>
              <li><Link to="/who-we-help/agents" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Real Estate Agents</Link></li>
              <li><Link to="/who-we-help/property-managers" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Property Managers</Link></li>
              <li><Link to="/who-we-help/investors" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Investors</Link></li>
              <li><Link to="/frbo-leads" className="text-sm text-muted-foreground hover:text-foreground transition-colors">FRBO Leads</Link></li>
            </ul>
          </div>

          <div className="flex flex-col">
            <h4 className="font-display text-sm font-semibold text-foreground mb-3">Contact</h4>
            <ul className="space-y-2 mb-4">
              <li>
                <a href="mailto:info@brivano.io" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  <Mail className="w-3.5 h-3.5" /> info@brivano.io
                </a>
              </li>
              <li>
                <a href="tel:8723070387" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  <Phone className="w-3.5 h-3.5" /> (872) 307-0387
                </a>
              </li>
            </ul>
            <div className="flex gap-2">
              {[
                { icon: Instagram, href: "https://www.instagram.com/brivano.io/", label: "Brivano on Instagram" },
                { icon: Linkedin, href: "https://www.linkedin.com/company/brivano-io/", label: "Brivano on LinkedIn" },
                { icon: Twitter, href: "https://x.com/brivanoio", label: "Brivano on X" },
              ].map(({ icon: Icon, href, label }) => (
                <a key={href} href={href} aria-label={label} target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors">
                  <Icon className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-xs text-muted-foreground">© {currentYear} Brivano. All rights reserved.</p>
          <div className="flex gap-4">
            <Link to="/privacy" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Privacy</Link>
            <Link to="/terms" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
});

Footer.displayName = "Footer";

export default Footer;
