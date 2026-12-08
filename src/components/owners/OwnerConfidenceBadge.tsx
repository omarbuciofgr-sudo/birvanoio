import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ownerConfidenceBand, ownerConfidenceChecks, ownerScore } from '@/lib/ownerAccuracy';

export function OwnerConfidenceBadge({ row, showWhenUnscored = true, leadId }: { row: { skip_trace_confidence?: number | null; confidence_breakdown?: Array<{ label: string; points: number; passed: boolean }> | null; contact_accuracy_version?: number | null }; showWhenUnscored?: boolean; leadId?: string }) {
  const [boost, setBoost] = useState(0);
  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail?.leadId === leadId && detail?.reason === 'correct') setBoost(value => Math.min(10, value + 5));
    };
    window.addEventListener('brivano:owner-feedback', listener);
    return () => window.removeEventListener('brivano:owner-feedback', listener);
  }, [leadId]);
  if (!showWhenUnscored && row.contact_accuracy_version !== 2) return null;
  const score = Math.min(100, ownerScore(row) + boost);
  const band = ownerConfidenceBand(score);
  const checks = [...ownerConfidenceChecks(row), ...(boost ? [{ label: 'Confirmed correct by user feedback', points: boost, passed: true }] : [])];
  return <Tooltip>
    <TooltipTrigger asChild><Badge variant={band === 'High' ? 'default' : band === 'Medium' ? 'secondary' : 'outline'} tabIndex={0}>{band} {score}</Badge></TooltipTrigger>
    <TooltipContent className="z-[10000] max-w-sm">
      <p className="font-medium">Owner contact confidence: {band} ({score}/100)</p>
      {checks.length ? <ul className="mt-2 space-y-1 text-xs">{checks.map((check, index) => <li key={`${check.label}-${index}`}>{check.passed ? '✓' : '○'} {check.label} · +{check.points}</li>)}</ul> : <p className="mt-1 text-xs">Find contact info to calculate an evidence-based score.</p>}
    </TooltipContent>
  </Tooltip>;
}
