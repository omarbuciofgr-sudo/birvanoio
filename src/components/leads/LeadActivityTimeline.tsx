import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Check, FileText, Flag, Mail, MessageSquare, Phone, PhoneCall, PhoneIncoming, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { addFollowUp, daysFromNow, localDate, markFollowUpDone, nextWeek, prettyDate } from "@/lib/followUps";
import { LEAD_STAGES } from "@/lib/leadPipeline";
import { buildLeadTimeline, filterTimeline, groupTimelineByDay, sinceLabel, timelineSummary, type TimelineFilter, type TimelineFollowUp, type TimelineItem, type TimelineLog } from "@/lib/leadTimeline";

interface LeadActivityTimelineProps { leadId: string; maxHeight?: string }

const FILTERS: { key: TimelineFilter; label: string }[] = [
  { key: "all", label: "All" }, { key: "call", label: "Calls" }, { key: "message", label: "Messages" }, { key: "note", label: "Notes" }, { key: "followup", label: "Follow-ups" },
];

function itemIcon(item: TimelineItem) {
  if (item.kind === "call") return item.inbound ? PhoneIncoming : Phone;
  if (item.kind === "message") return item.channel === "email" ? Mail : MessageSquare;
  if (item.kind === "followup") return Check;
  if (item.kind === "milestone") return Flag;
  return FileText;
}

const stageLabel = (status?: string | null) => LEAD_STAGES.find((s) => s.value === status)?.label ?? (status ? status.replace(/_/g, " ") : "—");

function Stat({ label, value, hint, alert }: { label: string; value: string; hint?: string; alert?: boolean }) {
  return <div className="border-l-2 border-border pl-3"><dt className="text-xs text-muted-foreground">{label}</dt><dd className={`text-sm font-semibold capitalize ${alert ? "text-destructive" : ""}`}>{value}</dd>{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</div>;
}

/** A lead's follow-up view: where it stands, what is due next, and every call, message, note and follow-up in order. */
export function LeadActivityTimeline({ leadId, maxHeight = "400px" }: LeadActivityTimelineProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<TimelineFilter>("all");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const queryKey = ["lead-timeline", leadId];

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const logs: TimelineLog[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase.from("conversation_logs")
          .select("id, type, direction, subject, content, created_at, outcome, call_date, next_step, follow_up_date, dialed_phone, duration_seconds")
          .eq("lead_id", leadId).order("created_at", { ascending: false }).order("id").range(offset, offset + 999);
        if (error) throw error;
        logs.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      const [followUps, lead] = await Promise.all([
        supabase.from("lead_follow_ups").select("id, due_date, note, done_at, created_at").eq("lead_id", leadId).order("due_date"),
        supabase.from("leads").select("status, created_at, do_not_contact").eq("id", leadId).maybeSingle(),
      ]);
      if (followUps.error) throw followUps.error;
      if (lead.error) throw lead.error;
      return { logs, followUps: (followUps.data ?? []) as TimelineFollowUp[], lead: lead.data };
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey });

  const saveNote = async () => {
    const text = note.trim();
    if (!text || !user || busy) return;
    setBusy(true);
    const { error } = await supabase.from("conversation_logs").insert({ lead_id: leadId, client_id: user.id, type: "note", content: text.slice(0, 5000) });
    setBusy(false);
    if (error) return toast.error("Couldn't save the note. Please try again.");
    setNote("");
    toast.success("Note added");
    refresh();
  };

  const setFollowUp = async (date: string) => {
    if (busy) return;
    setBusy(true);
    const { error } = await addFollowUp(leadId, date, note);
    setBusy(false);
    if (error) return toast.error(error);
    setNote("");
    toast.success(`Follow-up set for ${prettyDate(date)}`);
    refresh();
  };

  const completeFollowUp = async (id: string) => {
    const { error } = await markFollowUpDone(id);
    if (error) return toast.error(error);
    refresh();
  };

  if (query.isLoading) return <div className="space-y-4">{[1, 2, 3].map((i) => <div key={i} className="flex gap-3"><Skeleton className="h-9 w-9 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-full" /></div></div>)}</div>;
  if (query.isError || !query.data) return <div className="space-y-2 py-6 text-center"><p className="text-sm text-destructive">Couldn't load this lead's history.</p><Button variant="outline" size="sm" onClick={() => query.refetch()}>Try again</Button></div>;

  const today = localDate();
  const { items, upcoming } = buildLeadTimeline({ logs: query.data.logs, followUps: query.data.followUps, leadCreatedAt: query.data.lead?.created_at, today });
  const summary = timelineSummary(items, upcoming, today);
  const blocked = Boolean(query.data.lead?.do_not_contact);
  const groups = groupTimelineByDay(filterTimeline(items, filter));
  const count = (key: TimelineFilter) => (key === "all" ? items.length : key === "followup" ? items.filter((i) => i.kind === "followup").length + upcoming.length : items.filter((i) => i.kind === key).length);

  return (
    <div className="space-y-5" data-testid="lead-follow-up">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Stage" value={blocked ? "Do not contact" : stageLabel(query.data.lead?.status)} alert={blocked} />
        <Stat label="Last contact" value={sinceLabel(summary.daysSinceContact)} hint={summary.lastContact ? prettyDate(summary.lastContact) : undefined} />
        <Stat label="Calls" value={String(summary.calls)} hint={summary.calls ? `${summary.answered} answered · ${summary.messages} messages` : `${summary.messages} messages`} />
        <Stat label="Next follow-up" value={summary.nextFollowUp ? prettyDate(summary.nextFollowUp.due_date) : "None set"} hint={summary.nextFollowUp?.overdue ? "Overdue" : undefined} alert={summary.nextFollowUp?.overdue} />
      </dl>

      {upcoming.length > 0 && <section aria-label="Coming up" className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">Coming up</h3>
        <ul className="divide-y divide-border rounded-md border border-border">{upcoming.map((f) => <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 p-2 pl-3 text-sm">
          <span className="flex min-w-0 flex-wrap items-center gap-2"><CalendarClock className="h-4 w-4 shrink-0 text-primary" /><span className="font-medium">{prettyDate(f.due_date)}</span>{f.overdue && <Badge variant="destructive">Overdue</Badge>}{f.note && <span className="break-words text-muted-foreground">{f.note}</span>}</span>
          <Button variant="outline" size="sm" className="min-h-9" onClick={() => completeFollowUp(f.id)}><Check className="mr-1 h-3.5 w-3.5" />Done</Button>
        </li>)}</ul>
      </section>}

      <section aria-label="Add to this lead" className="space-y-2">
        <Textarea aria-label="Note" rows={2} maxLength={5000} placeholder="Write a note, or what to do at the next follow-up" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" className="min-h-9" disabled={!note.trim() || busy} onClick={saveNote}><Plus className="mr-1 h-3.5 w-3.5" />Add note</Button>
          {!blocked && <>
            <span className="text-xs text-muted-foreground">Follow up:</span>
            <Button size="sm" variant="outline" className="min-h-9" disabled={busy} onClick={() => setFollowUp(daysFromNow(1))}>Tomorrow</Button>
            <Button size="sm" variant="outline" className="min-h-9" disabled={busy} onClick={() => setFollowUp(daysFromNow(3))}>In 3 days</Button>
            <Button size="sm" variant="outline" className="min-h-9" disabled={busy} onClick={() => setFollowUp(nextWeek())}>Next week</Button>
            <Button asChild size="sm" variant="outline" className="min-h-9 sm:ml-auto"><Link to={`/dashboard/call-tracking?lead=${encodeURIComponent(leadId)}`}><PhoneCall className="mr-1 h-3.5 w-3.5" />Call and log</Link></Button>
          </>}
        </div>
      </section>

      <section aria-label="Timeline" className="space-y-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show">
          {FILTERS.map((f) => <Button key={f.key} size="sm" variant={filter === f.key ? "default" : "outline"} className="min-h-9" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>{f.label}<span className="ml-1.5 tabular-nums opacity-70">{count(f.key)}</span></Button>)}
        </div>
        {groups.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">{filter === "followup" && upcoming.length ? "No completed follow-ups yet. Open ones are listed under Coming up." : "Nothing here yet."}</p> : (
          <div className="overflow-auto pr-2" style={{ maxHeight }}>
            {groups.map((group) => <div key={group.day} className="pb-2">
              <p className="py-1 text-xs font-medium text-muted-foreground">{group.day === today ? "Today" : prettyDate(group.day)}{group.day.slice(0, 4) !== today.slice(0, 4) ? `, ${group.day.slice(0, 4)}` : ""}</p>
              <ol className="relative ml-4 space-y-4 border-l border-border py-2 pl-6">
                {group.items.map((item) => { const Icon = itemIcon(item); return (
                  <li key={`${item.kind}-${item.id}`} className="relative">
                    <span className={`absolute -left-[38px] flex h-7 w-7 items-center justify-center rounded-full border border-border ${item.answered || item.inbound ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`}><Icon className="h-3.5 w-3.5" /></span>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="break-words text-sm font-medium">{item.title}</p>
                      {item.kind !== "milestone" && <time className="text-xs tabular-nums text-muted-foreground" dateTime={item.at}>{new Date(item.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</time>}
                    </div>
                    {item.meta.length > 0 && <p className="break-words text-xs text-muted-foreground">{item.meta.join(" · ")}</p>}
                    {item.detail && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{item.detail}</p>}
                  </li>
                ); })}
              </ol>
            </div>)}
          </div>
        )}
      </section>
    </div>
  );
}
