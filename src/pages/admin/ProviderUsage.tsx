import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { format, parseISO } from 'date-fns';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { OUTCOMES } from '@/lib/playbook';
import { formatCallLength } from '@/lib/callTracking';
import { supabase } from '@/integrations/supabase/client';
import { answerGroupLabel, answerRates, formatMoney, formatRate, lookupLabel, pivotDaily, providerRates, resultLabel, type AnswerCall, type AnswerGroup, type AnswerStats, type ProviderDashboard, type ProviderSummary } from '@/lib/providerUsageStats';

const PERIODS = [7, 14, 30];
const PROVIDER_NAMES: Record<string, string> = { tracerfy: 'Tracerfy', trestle: 'Trestle' };
const PROVIDER_ROLES: Record<string, string> = { tracerfy: 'Backup owner lookup', trestle: 'Phone owner check' };
const SERIES: Record<string, string> = { tracerfy: 'hsl(var(--primary))', trestle: 'hsl(var(--muted-foreground))' };
const name = (provider: string) => PROVIDER_NAMES[provider] ?? provider;
const seconds = (ms: number | null) => (ms === null || ms === undefined ? '—' : `${(ms / 1000).toFixed(1)}s`);

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-lg font-semibold tabular-nums">{value}</dd>{hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}</div>;
}

function ProviderCard({ summary, days }: { summary: ProviderSummary; days: number }) {
  const today = providerRates(summary.today);
  const period = providerRates(summary.period);
  const isTracerfy = summary.provider === 'tracerfy';
  const capUsed = summary.daily_cap > 0 ? Math.min(100, (summary.today.live / summary.daily_cap) * 100) : 100;
  return (
    <Card data-testid={`provider-${summary.provider}`}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{name(summary.provider)}</CardTitle>
        <CardDescription>{PROVIDER_ROLES[summary.provider]}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="mb-1 flex justify-between text-xs"><span>Today: {summary.today.live.toLocaleString()} of {summary.daily_cap.toLocaleString()} paid calls</span><span className="tabular-nums">{formatMoney(summary.today.cost)} est.</span></div>
          <Progress value={capUsed} className="h-1.5" aria-label={`${name(summary.provider)} daily cap used`} />
          {summary.today.capped > 0 && <p className="mt-1 text-xs text-destructive">{summary.today.capped} lookups skipped today because the daily cap was reached.</p>}
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
          <Stat label={`Est. spend, ${days} days`} value={formatMoney(summary.period.cost)} hint={`${summary.period.live.toLocaleString()} paid calls`} />
          <Stat label="Provider answered" value={formatRate(period.responseRate)} hint={`${summary.period.error} failed · today ${formatRate(today.responseRate)}`} />
          <Stat label={isTracerfy ? 'Owner found' : 'Name confirmed'} value={formatRate(period.foundRate)} hint={isTracerfy ? `${summary.period.hits} found · ${summary.period.misses} no match` : `${summary.period.name_match} match · ${summary.period.name_mismatch} someone else`} />
          <Stat label={isTracerfy ? 'Cost per owner found' : 'Cost per confirmed phone'} value={formatMoney(period.costPerFound)} />
          <Stat label="Served from saved answers" value={formatRate(period.cacheRate)} hint={`${summary.period.cached.toLocaleString()} free repeats`} />
          <Stat label="Average answer time" value={seconds(summary.period.avg_ms)} />
        </dl>
      </CardContent>
    </Card>
  );
}

function AnswerTable({ title, firstColumn, rows }: { title: string; firstColumn: string; rows: AnswerGroup[] }) {
  return (
    <div className="overflow-auto">
      <h3 className="mb-1 text-xs font-medium">{title}</h3>
      <table className="w-full text-xs">
        <thead><tr className="text-left text-muted-foreground"><th className="py-1.5">{firstColumn}</th><th>Calls</th><th>Answered</th><th>Voicemail</th><th>No answer</th><th>Leads reached</th></tr></thead>
        <tbody>{rows.map(row => { const rates = answerRates(row); return <tr key={row.group} className="border-t border-border tabular-nums"><td className="py-1.5">{answerGroupLabel(row.group)}</td><td>{row.calls}</td><td>{row.answered} · {formatRate(rates.answerRate)}</td><td>{row.voicemail}</td><td>{row.no_answer}</td><td>{row.leads_reached} of {row.leads_called}</td></tr>; })}</tbody>
      </table>
    </div>
  );
}

const shortLabel = (group: string) => ({ other: 'Other', not_checked: 'Not checked', verified: 'Verified owner', checked: 'Checked, not confirmed', not_recorded: 'Not recorded' } as Record<string, string>)[group] ?? answerGroupLabel(group);

function AnswerCalls({ calls }: { calls: AnswerCall[] }) {
  return (
    <div className="overflow-auto" data-testid="answer-calls">
      <h3 className="mb-1 text-xs font-medium">Latest logged calls</h3>
      <table className="w-full text-xs">
        <thead><tr className="text-left text-muted-foreground"><th className="py-1.5">Logged</th><th>Lead</th><th>Phone called</th><th>Phone source</th><th>Trestle check</th><th>Outcome</th><th>Length</th></tr></thead>
        <tbody>{calls.map(call => <tr key={call.id} className="border-t border-border">
          <td className="py-1.5 tabular-nums">{format(parseISO(call.created_at), 'MMM d, h:mm a')}</td>
          <td><Link to={`/dashboard/leads/${call.lead_id}`} className="text-primary hover:underline">{call.lead_name || 'Open lead'}</Link>{call.owner_name && <span className="text-muted-foreground"> · {call.owner_name}</span>}</td>
          <td className="tabular-nums">{call.phone_last4 ? `••${call.phone_last4}` : '—'}{!call.dialed && call.phone_last4 && <span className="text-muted-foreground"> (main phone)</span>}</td>
          <td>{shortLabel(call.source_group)}</td>
          <td>{shortLabel(call.check_group)}</td>
          <td><Badge variant={call.answered ? 'default' : 'secondary'}>{OUTCOMES.find(item => item.key === call.outcome)?.label ?? call.outcome}</Badge></td>
          <td className="tabular-nums">{formatCallLength(call.duration_seconds) || '—'}</td>
        </tr>)}</tbody>
      </table>
      <p className="mt-2 text-xs text-muted-foreground">"Main phone" means the call was logged without dialing from Call Tracking, so the lead's main number is assumed.</p>
    </div>
  );
}

function AnswerCard({ answers, days }: { answers: AnswerStats; days: number }) {
  const total = answerRates(answers.total);
  return (
    <Card data-testid="phone-answers">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Phones actually answered</CardTitle>
        <CardDescription>From call outcomes logged by all users in the last {days} days. Answered means a person picked up: Conversation, Not interested, Appointment set or Do not call. Voicemail and No answer do not count.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {answers.total.calls > 0 ? <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            <Stat label="Calls answered" value={formatRate(total.answerRate)} hint={`${answers.total.answered} of ${answers.total.calls} calls`} />
            <Stat label="Leads reached" value={formatRate(total.leadsReachedRate)} hint={`${answers.total.leads_reached} of ${answers.total.leads_called} leads called`} />
            <Stat label="Went to voicemail" value={formatRate(total.voicemailRate)} hint={`${answers.total.voicemail} calls`} />
            <Stat label="No answer" value={String(answers.total.no_answer)} hint="calls" />
          </dl>
          <div className="grid gap-4 lg:grid-cols-2">
            <AnswerTable title="By where the phone came from" firstColumn="Phone source" rows={answers.by_source} />
            <AnswerTable title="By Trestle phone check" firstColumn="Check at time of call" rows={answers.by_check} />
          </div>
          {!!answers.recent?.length && <AnswerCalls calls={answers.recent} />}
        </> : <p className="text-sm text-muted-foreground">No call outcomes were logged in this period. Each call logged in Call Tracking or Follow-Ups is counted here.</p>}
      </CardContent>
    </Card>
  );
}

function RatesForm({ summary, onSaved }: { summary: ProviderSummary; onSaved: () => void }) {
  const [cap, setCap] = useState(String(summary.daily_cap));
  const [standard, setStandard] = useState(String(summary.standard_cost));
  const [advanced, setAdvanced] = useState(String(summary.advanced_cost));
  const [note, setNote] = useState('');
  const isTracerfy = summary.provider === 'tracerfy';
  const save = async () => {
    const dailyCap = Number(cap), standardCost = Number(standard), advancedCost = isTracerfy ? Number(advanced) : Number(standard);
    if (!Number.isInteger(dailyCap) || dailyCap < 0 || dailyCap > 100000) { setNote('Enter a whole-number cap from 0 to 100000.'); return; }
    if (![standardCost, advancedCost].every(v => Number.isFinite(v) && v >= 0 && v <= 100)) { setNote('Enter each price as dollars per call, such as 0.03.'); return; }
    const { error } = await supabase.from('owner_provider_settings').update({ daily_cap: dailyCap, standard_cost: standardCost, advanced_cost: advancedCost }).eq('provider', summary.provider);
    setNote(error ? 'Could not save. Try again.' : 'Saved. New prices apply to calls from now on.');
    if (!error) onSaved();
  };
  const field = (label: string, value: string, set: (v: string) => void, step: string) => (
    <label className="text-xs">{label}<Input aria-label={`${name(summary.provider)} ${label}`} type="number" min="0" step={step} className="mt-1 h-8 w-28" value={value} onChange={e => set(e.target.value)} /></label>
  );
  return (
    <div className="flex flex-wrap items-end gap-3 border-t border-border py-3 first:border-t-0">
      <strong className="w-20 pb-1.5 text-sm">{name(summary.provider)}</strong>
      {field('Daily cap', cap, setCap, '1')}
      {field(isTracerfy ? 'Price per hit, name + address ($)' : 'Price per check ($)', standard, setStandard, '0.01')}
      {isTracerfy && field('Price per hit, address only ($)', advanced, setAdvanced, '0.01')}
      <Button size="sm" variant="outline" className="h-8" onClick={save}>Save</Button>
      <p role="status" className="pb-1.5 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

export default function ProviderUsage() {
  const [params, setParams] = useSearchParams();
  const requested = Number(params.get('days'));
  const days = PERIODS.includes(requested) ? requested : 14;
  const queryClient = useQueryClient();
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['owner-provider-dashboard', days],
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('owner_provider_dashboard', { p_days: days });
      if (error) throw error;
      return data as unknown as ProviderDashboard;
    },
  });
  const { data: alerts } = useQuery({
    queryKey: ['admin-alerts'],
    refetchInterval: 60000,
    queryFn: async () => {
      const since = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      const { data, error } = await supabase.from('admin_alerts').select('id, kind, alert_date, message, details').gte('alert_date', since).order('alert_date', { ascending: false }).order('id').limit(20);
      if (error) throw error;
      return data;
    },
  });
  const chart = data ? pivotDaily(data.daily) : [];
  const totalToday = data?.providers.reduce((sum, p) => sum + Number(p.today.cost), 0) ?? 0;
  const totalPeriod = data?.providers.reduce((sum, p) => sum + Number(p.period.cost), 0) ?? 0;
  const hasCalls = !!data?.recent.length;
  const day = (value: string) => format(parseISO(value), 'MMM d');

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold">Provider usage</h1>
            <p className="text-sm text-muted-foreground">Tracerfy and Trestle calls, estimated spend, how often each provider answers and how often the phones they return are picked up. Days run midnight to midnight UTC, matching the daily caps.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-md border border-border p-0.5" role="group" aria-label="Period">
              {PERIODS.map(p => <Button key={p} size="sm" variant={p === days ? 'secondary' : 'ghost'} className="h-7 px-2.5 text-xs" aria-pressed={p === days} onClick={() => setParams(prev => { const next = new URLSearchParams(prev); next.set('days', String(p)); return next; })}>{p} days</Button>)}
            </div>
            <Button size="sm" variant="outline" className="h-8" onClick={() => refetch()} aria-label="Refresh now"><RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} /></Button>
          </div>
        </div>

        {!!alerts?.length && (
          <div role="alert" data-testid="admin-alerts" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
            <p className="flex items-center gap-2 font-medium text-destructive"><AlertTriangle className="h-4 w-4" />Provider alerts, last 7 days</p>
            <ul className="mt-1.5 space-y-1 text-foreground">
              {alerts.map(a => {
                const d = (a.details ?? {}) as { balance?: number | null; cost?: number | null };
                return <li key={a.id}><span className="tabular-nums text-muted-foreground">{format(parseISO(a.alert_date), 'MMM d')}</span> · {a.message}{typeof d.balance === 'number' && ` Balance left: $${d.balance}.`}{typeof d.cost === 'number' && ` One lookup costs up to $${d.cost}.`}</li>;
              })}
            </ul>
          </div>
        )}

        {isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading provider usage…</p>}
        {isError && <p role="alert" className="text-sm text-destructive">Provider usage could not be loaded. Refresh to try again.</p>}

        {data && <>
          <p className="text-xs text-muted-foreground" data-testid="live-status">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary align-middle" />
            Live · updates every 15 seconds · last updated {format(parseISO(data.generated_at), 'h:mm:ss a')} · est. spend today <strong className="text-foreground">{formatMoney(totalToday)}</strong> · last {days} days <strong className="text-foreground">{formatMoney(totalPeriod)}</strong>
          </p>

          <div className="grid gap-4 lg:grid-cols-2">{data.providers.map(p => <ProviderCard key={p.provider} summary={p} days={days} />)}</div>

          {data.answers && <AnswerCard answers={data.answers} days={days} />}

          {!hasCalls && <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">No Tracerfy or Trestle calls have been recorded yet. They appear here as soon as an owner lookup needs them.</p>}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Estimated spend per day</CardTitle></CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="day" tickFormatter={day} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tickFormatter={v => `$${v}`} tick={{ fontSize: 11 }} width={44} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip labelFormatter={day} formatter={(v: number, key: string) => [formatMoney(v), key]} contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {data.providers.map(p => <Bar key={p.provider} dataKey={`${p.provider}_cost`} name={name(p.provider)} stackId="cost" fill={SERIES[p.provider]} isAnimationActive={false} />)}
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Paid calls per day</CardTitle></CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="day" tickFormatter={day} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={44} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip labelFormatter={day} contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {data.providers.map(p => <Bar key={p.provider} dataKey={`${p.provider}_calls`} name={name(p.provider)} fill={SERIES[p.provider]} isAnimationActive={false} />)}
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="pb-2"><CardTitle className="text-sm">By lookup type, last {days} days</CardTitle></CardHeader>
              <CardContent className="overflow-auto">
                {data.endpoints.length ? <table className="w-full text-xs">
                  <thead><tr className="text-left text-muted-foreground"><th className="py-1.5">Provider</th><th>Lookup</th><th>Paid calls</th><th>Answered</th><th>Found</th><th>Failed</th><th>Avg. time</th><th className="text-right">Est. spend</th></tr></thead>
                  <tbody>{data.endpoints.map(row => <tr key={row.provider + row.endpoint} className="border-t border-border tabular-nums"><td className="py-1.5">{name(row.provider)}</td><td>{lookupLabel(row.endpoint)}</td><td>{row.live}</td><td>{formatRate(row.success + row.errors > 0 ? row.success / (row.success + row.errors) : null)}</td><td>{row.found}</td><td>{row.errors}</td><td>{seconds(row.avg_ms)}</td><td className="text-right">{formatMoney(row.cost)}</td></tr>)}</tbody>
                </table> : <p className="text-sm text-muted-foreground">No paid calls in this period.</p>}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Failures, last {days} days</CardTitle></CardHeader>
              <CardContent>
                {data.errors.length ? <ul className="space-y-1.5 text-xs">{data.errors.map(row => <li key={row.provider + row.kind} className="flex justify-between gap-2"><span>{name(row.provider)} · {row.kind.replace('http_', 'HTTP ').replace('_', ' ')}</span><span className="tabular-nums text-muted-foreground">{row.count} · last {format(parseISO(row.last_at), 'MMM d, h:mm a')}</span></li>)}</ul>
                  : <p className="text-sm text-muted-foreground">No failed calls.</p>}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Latest calls</CardTitle><CardDescription>The 30 most recent lookups, newest first. Times are in your local time.</CardDescription></CardHeader>
            <CardContent className="max-h-96 overflow-auto">
              {hasCalls ? <table className="w-full text-xs">
                <thead><tr className="text-left text-muted-foreground"><th className="py-1.5">Time</th><th>Provider</th><th>Lookup</th><th>Result</th><th>Answer time</th><th className="text-right">Est. cost</th></tr></thead>
                <tbody>{data.recent.map(call => <tr key={call.id} className="border-t border-border"><td className="py-1.5 tabular-nums">{format(parseISO(call.created_at), 'MMM d, h:mm:ss a')}</td><td>{name(call.provider)}</td><td>{lookupLabel(call.endpoint)}</td><td className={call.status === 'error' ? 'text-destructive' : ''}>{resultLabel(call)}</td><td className="tabular-nums">{seconds(call.duration_ms)}</td><td className="text-right tabular-nums">{formatMoney(call.cost)}</td></tr>)}</tbody>
              </table> : <p className="text-sm text-muted-foreground">No calls yet.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Daily caps and prices</CardTitle><CardDescription>Spend is estimated from these prices at the time of each call, so it matches your invoices only when they match your provider rates. Tracerfy charges for hits only; failed calls and saved answers count as $0.</CardDescription></CardHeader>
            <CardContent>{data.providers.map(p => <RatesForm key={p.provider} summary={p} onSaved={() => queryClient.invalidateQueries({ queryKey: ['owner-provider-dashboard'] })} />)}</CardContent>
          </Card>
        </>}
      </div>
    </DashboardLayout>
  );
}
