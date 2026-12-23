import { useEffect, useState, useMemo, lazy, Suspense } from "react";
import { ListMapToggle, useListMapLayout } from "@/components/maps/ListMapToggle";
const OwnerMap = lazy(() => import("@/components/maps/OwnerMap"));
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { CommunicationPanel } from "@/components/leads/CommunicationPanel";
import { CSVImportDialog } from "@/components/leads/CSVImportDialog";
import { CreateLeadDialog } from "@/components/leads/CreateLeadDialog";
import { LeadScoreBadge } from "@/components/leads/LeadScoreBadge";
import { LeadKanbanBoard } from "@/components/leads/LeadKanbanBoard";
import { ListingSignedDialog } from "@/components/leads/ListingSignedDialog";
import { LeadActivityTimeline } from "@/components/leads/LeadActivityTimeline";
import { TeamAssignment } from "@/components/leads/TeamAssignment";
import { AIQualifyPanel } from "@/components/leads/AIQualifyPanel";
import { AIOutreachPanel } from "@/components/leads/AIOutreachPanel";
import { AISmartReply } from "@/components/leads/AISmartReply";
import { AISubjectOptimizer } from "@/components/leads/AISubjectOptimizer";
import { AICallPrep } from "@/components/leads/AICallPrep";
import { AIMeetingNotes } from "@/components/leads/AIMeetingNotes";
import { AddToCampaignDialog } from "@/components/leads/AddToCampaignDialog";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { trackActivation, trackConversion } from "@/lib/analytics/personaAnalytics";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Search, ExternalLink, Download, Filter, Upload, Sparkles,
  LayoutGrid, List, Plus, X, ChevronDown, MoreHorizontal,
  Phone, Mail, Globe, MapPin, Calendar, Building2, Users,
  ArrowUpDown, Trash2, Tag, UserCheck, Eye, EyeOff,
  CheckCircle, Clock, TrendingUp, AlertTriangle, Send,
} from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { useLeadsData } from "@/hooks/useLeadsData";
import { usePersona } from "@/hooks/usePersona";
import DataPageSkeleton from "@/components/dashboard/DataPageSkeleton";
import { HideDncSwitch, OwnerPhone, PhoneExportDialog } from '@/components/compliance/OwnerPhone';
import { OwnerConfidenceBadge } from '@/components/owners/OwnerConfidenceBadge';
import { OwnerEmail } from '@/components/owners/OwnerEmail';
import { isNoLongerListed } from '@/lib/ownerAccuracy';
import { buildOwnerAccuracyCsv, downloadOwnerCsv } from '@/lib/ownerExport';
import { refreshStaleListings } from '@/lib/listingFreshness';

const notesSchema = z.string().max(5000, "Notes must be less than 5000 characters");

function leadListingDetails(notes?: string | null) {
  const kind = notes?.match(/^Listing type:\s*(sale|rental)/im)?.[1];
  const price = notes?.match(/^Price:\s*([^\n]+)/im)?.[1];
  return { kind, price };
}

type Lead = Database["public"]["Tables"]["leads"]["Row"] & {
  lead_score?: number | null;
};
type LeadStatus = Database["public"]["Enums"]["lead_status"];

const statusOptions: LeadStatus[] = ["new", "contacted", "qualified", "converted", "lost"];

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  new: { label: "New", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400", icon: TrendingUp },
  contacted: { label: "Contacted", color: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400", icon: Phone },
  qualified: { label: "Qualified", color: "bg-purple-500/10 text-purple-600 dark:text-purple-400", icon: UserCheck },
  converted: { label: "Converted", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: CheckCircle },
  appointment_set: { label: "Appointment set", color: "bg-purple-500/10 text-purple-600 dark:text-purple-400", icon: UserCheck },
  listing_signed: { label: "Listing signed", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: CheckCircle },
  lost: { label: "Lost", color: "bg-destructive/10 text-destructive", icon: AlertTriangle },
};

type SortField = "business_name" | "created_at" | "status" | "lead_score" | "city";
type SortDir = "asc" | "desc";

const Leads = () => {
  const [hideDnc, setHideDnc] = useState(true);
  const [showInactive, setShowInactive] = useState(false);
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { isRealtor } = usePersona();
  const { data: sharedLeads = [], isLoading: leadsLoading, refetch: refetchLeads } = useLeadsData(user?.id);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [scoreFilter, setScoreFilter] = useState<string>("all");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());

  const [notes, setNotes] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneEdited, setPhoneEdited] = useState(false);

  const [isUpdating, setIsUpdating] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"people" | "companies">("people");
  const [peopleLayout, setPeopleLayout] = useState<"table" | "kanban">("table");
  const [mapLayout, setMapLayout] = useListMapLayout("my-leads");
  const viewMode: "table" | "kanban" | "companies" =
    activeTab === "companies" ? "companies" : peopleLayout;
  const [campaignDialogLeadIds, setCampaignDialogLeadIds] = useState<string[] | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [companyFilter, setCompanyFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;

  // Column visibility
  const [visibleColumns, setVisibleColumns] = useState({
    contact: true,
    email: true,
    phone: true,
    location: true,
    industry: true,
    score: true,
    source: true,
    created: false,
  });

  useEffect(() => {
    if (!loading && !user) navigate("/auth");
  }, [user, loading, navigate]);

  useEffect(() => {
    setLeads(sharedLeads);
  }, [sharedLeads]);

  useEffect(() => {
    if (!selectedLead) return;
    setNotes(selectedLead.notes || "");
    setContactName(selectedLead.contact_name || "");
    setEmail(selectedLead.email || "");
    setPhone(selectedLead.phone || "");
    setPhoneEdited(false);
  }, [selectedLead]);

  const fetchLeads = async () => {
    await refetchLeads();
  };

  // Derived data for filters
  const industries = useMemo(() => [...new Set(leads.map(l => l.industry).filter(Boolean))].sort() as string[], [leads]);
  const states = useMemo(() => [...new Set(leads.map(l => l.state).filter(Boolean))].sort() as string[], [leads]);

  const filteredLeads = useMemo(() => {
    let filtered = leads;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(l =>
        l.business_name.toLowerCase().includes(q) ||
        l.contact_name?.toLowerCase().includes(q) ||
        l.email?.toLowerCase().includes(q) ||
        l.phone?.includes(q) ||
        l.city?.toLowerCase().includes(q) ||
        l.industry?.toLowerCase().includes(q)
      );
    }

    if (!showInactive) filtered = filtered.filter(l => !isNoLongerListed(l));
    if (statusFilter !== "all") filtered = filtered.filter(l => l.status === statusFilter);
    if (industryFilter !== "all") filtered = filtered.filter(l => l.industry === industryFilter);
    if (stateFilter !== "all") filtered = filtered.filter(l => l.state === stateFilter);
    if (companyFilter) filtered = filtered.filter(l => l.business_name === companyFilter);
    // People tab: only show leads representing an actual person (has contact info)
    if (activeTab === "people" && !companyFilter) {
      filtered = filtered.filter(l => !!(l.contact_name || l.email || l.phone));
    }
    if (scoreFilter !== "all") {
      if (scoreFilter === "hot") filtered = filtered.filter(l => (l.lead_score ?? 0) >= 70);
      else if (scoreFilter === "warm") filtered = filtered.filter(l => (l.lead_score ?? 0) >= 40 && (l.lead_score ?? 0) < 70);
      else if (scoreFilter === "cold") filtered = filtered.filter(l => (l.lead_score ?? 0) < 40);
      else if (scoreFilter === "unscored") filtered = filtered.filter(l => l.lead_score == null);
    }

    // Sort
    filtered = [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "business_name": cmp = a.business_name.localeCompare(b.business_name); break;
        case "created_at": cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime(); break;
        case "status": cmp = a.status.localeCompare(b.status); break;
        case "lead_score": cmp = (a.lead_score ?? -1) - (b.lead_score ?? -1); break;
        case "city": cmp = (a.city || "").localeCompare(b.city || ""); break;
      }
      return sortDir === "desc" ? -cmp : cmp;
    });

    return filtered;
  }, [leads, searchQuery, statusFilter, industryFilter, stateFilter, scoreFilter, sortField, sortDir, companyFilter, activeTab, showInactive]);

  // Companies aggregation
  const companies = useMemo(() => {
    const map = new Map<string, { name: string; count: number; industries: Set<string>; locations: Set<string>; statuses: Record<string, number>; topScore: number; lastActivity: string; }>();
    for (const l of leads) {
      const key = l.business_name || "—";
      const existing = map.get(key) ?? { name: key, count: 0, industries: new Set<string>(), locations: new Set<string>(), statuses: {}, topScore: 0, lastActivity: l.created_at };
      existing.count += 1;
      if (l.industry) existing.industries.add(l.industry);
      const loc = [l.city, l.state].filter(Boolean).join(", ");
      if (loc) existing.locations.add(loc);
      existing.statuses[l.status] = (existing.statuses[l.status] || 0) + 1;
      existing.topScore = Math.max(existing.topScore, l.lead_score ?? 0);
      if (new Date(l.created_at) > new Date(existing.lastActivity)) existing.lastActivity = l.created_at;
      map.set(key, existing);
    }
    let arr = Array.from(map.values());
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      arr = arr.filter(c => c.name.toLowerCase().includes(q));
    }
    return arr.sort((a, b) => b.count - a.count);
  }, [leads, searchQuery]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [searchQuery, statusFilter, industryFilter, stateFilter, scoreFilter, companyFilter, viewMode]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const pagedLeads = useMemo(() => filteredLeads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filteredLeads, page]);

  const activeFilterCount = [statusFilter, industryFilter, stateFilter, scoreFilter].filter(f => f !== "all").length;

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("desc"); }
  };

  const toggleSelectAll = () => {
    const visible = pagedLeads.length > 0 ? pagedLeads : filteredLeads;
    const allSelected = visible.every(l => selectedLeads.has(l.id));
    if (allSelected) {
      setSelectedLeads(prev => {
        const next = new Set(prev);
        visible.forEach(l => next.delete(l.id));
        return next;
      });
    } else {
      setSelectedLeads(prev => {
        const next = new Set(prev);
        visible.forEach(l => next.add(l.id));
        return next;
      });
    }
  };

  const toggleSelectLead = (id: string) => {
    setSelectedLeads(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const bulkUpdateStatus = async (status: LeadStatus) => {
    const ids = Array.from(selectedLeads);
    const { error } = await supabase.from("leads").update({ status }).in("id", ids);
    if (error) toast.error("Failed to update");
    else {
      toast.success(`Updated ${ids.length} leads to ${status}`);
      if (status === "converted") {
        trackConversion("lead_converted", { count: ids.length });
      } else if (status === "qualified" || status === "contacted") {
        trackActivation("lead_worked", { status, count: ids.length });
      }
      fetchLeads();
      setSelectedLeads(new Set());
    }
  };

  const bulkDelete = async () => {
    const ids = Array.from(selectedLeads);
    const { error } = await supabase.from("leads").delete().in("id", ids);
    if (error) toast.error("Failed to delete");
    else { toast.success(`Deleted ${ids.length} leads`); fetchLeads(); setSelectedLeads(new Set()); }
  };

  const [signedLeadId, setSignedLeadId] = useState<string | null>(null);
  const updateLeadStatus = async (leadId: string, status: LeadStatus) => {
    setIsUpdating(true);
    const updates: any = { status };
    if (status === "contacted" && !selectedLead?.contacted_at) updates.contacted_at = new Date().toISOString();
    if (status === "converted" && !selectedLead?.converted_at) updates.converted_at = new Date().toISOString();
    const { error } = await supabase.from("leads").update(updates).eq("id", leadId);
    if (error) toast.error("Failed to update status");
    else { toast.success("Status updated"); fetchLeads(); if (selectedLead) setSelectedLead({ ...selectedLead, status, ...updates }); if (status === "listing_signed") setSignedLeadId(leadId); }
    setIsUpdating(false);
  };

  const updateLeadNotes = async () => {
    if (!selectedLead) return;
    const validation = notesSchema.safeParse(notes);
    if (!validation.success) { toast.error(validation.error.errors[0].message); return; }
    setIsUpdating(true);
    const { error } = await supabase.from("leads").update({ notes: notes.trim() || null }).eq("id", selectedLead.id);
    if (error) toast.error("Failed to save notes");
    else { toast.success("Notes saved"); fetchLeads(); setSelectedLead({ ...selectedLead, notes: notes.trim() || null }); }
    setIsUpdating(false);
  };

  const updateLeadContactInfo = async () => {
    if (!selectedLead) return;
    const contactSchema = z.object({
      contact_name: z.string().trim().max(255).optional(),
      email: z.string().trim().max(255).email("Please enter a valid email").or(z.literal("")).optional(),
      phone: z.string().trim().max(50).optional(),
    });
    const validation = contactSchema.safeParse({ contact_name: contactName, email, phone });
    if (!validation.success) { toast.error(validation.error.errors[0].message); return; }
    const payload = { contact_name: contactName.trim() || null, email: email.trim() || null, ...(phoneEdited ? { phone: phone.trim() || null } : {}) };
    setIsUpdating(true);
    const { error } = await supabase.from("leads").update(payload).eq("id", selectedLead.id);
    if (error) toast.error("Failed to save contact info");
    else { toast.success("Contact info saved"); fetchLeads(); setSelectedLead({ ...selectedLead, ...payload }); setPhoneEdited(false); }
    setIsUpdating(false);
  };

  const exportLeads = async (excludeDnc: boolean) => {
    const rows = selectedLeads.size > 0 ? leads.filter(l => selectedLeads.has(l.id)) : filteredLeads;
    const freshRows = await refreshStaleListings(rows);
    const result = await buildOwnerAccuracyCsv(freshRows.map(lead => ({ ...lead, all_phones: Array.isArray(lead.all_phones) ? lead.all_phones as any : [], all_emails: Array.isArray(lead.all_emails) ? lead.all_emails as any : [] })), excludeDnc);
    if (!result.count) { toast.info('No currently listed leads to export.'); return; }
    downloadOwnerCsv(result.csv, `leads-${new Date().toISOString().split('T')[0]}.csv`);
    toast.success(`Exported ${result.count} lead${result.count === 1 ? '' : 's'}${result.excludedInactive ? ` · ${result.excludedInactive} no longer listed excluded` : ''}`);
  };

  if (loading || leadsLoading) return <DataPageSkeleton />;

  if (!user) return null;

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
          <div className="shrink-0">
            <h1 className="text-2xl font-semibold tracking-tight">
              {activeTab === "companies" ? "Companies" : "My Leads"}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activeTab === "companies"
                ? `${companies.length} compan${companies.length === 1 ? "y" : "ies"} · grouped from your leads`
                : `${filteredLeads.length} of ${leads.length} leads`}
              {activeFilterCount > 0 && ` · ${activeFilterCount} filter${activeFilterCount > 1 ? 's' : ''} active`}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center [&>*]:shrink-0 [&_label]:whitespace-nowrap">
            {activeTab === "people" && (
              <ToggleGroup
                type="single"
                value={peopleLayout}
                onValueChange={(v) => v && setPeopleLayout(v as "table" | "kanban")}
              >
                <ToggleGroupItem value="table" aria-label="List view" className="min-h-11 gap-1 px-2.5 text-xs sm:h-8 sm:min-h-0">
                  <List className="w-3.5 h-3.5" />
                  <span>List</span>
                </ToggleGroupItem>
                <ToggleGroupItem value="kanban" aria-label="Pipeline view" className="min-h-11 gap-1 px-2.5 text-xs sm:h-8 sm:min-h-0">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Pipeline</span>
                </ToggleGroupItem>
              </ToggleGroup>
            )}
            <Button onClick={() => setCreateDialogOpen(true)} size="sm" className="min-h-11 gap-1.5 text-xs sm:h-8 sm:min-h-0">
              <Plus className="w-3.5 h-3.5" /> {activeTab === "companies" ? "Add Company" : "Add Lead"}
            </Button>
            <Button onClick={() => setImportDialogOpen(true)} variant="outline" size="sm" className="min-h-11 gap-1.5 text-xs sm:h-8 sm:min-h-0">
              <Upload className="w-3.5 h-3.5" /> Import
            </Button>
            <HideDncSwitch checked={hideDnc} onChange={setHideDnc} />
            <label className="flex min-h-11 items-center gap-2 text-xs sm:min-h-0"><Checkbox checked={showInactive} onCheckedChange={value => setShowInactive(value === true)} />Show no longer listed</label>
            <PhoneExportDialog onExport={exportLeads}><Button variant="outline" size="sm" className="min-h-11 gap-1.5 text-xs sm:h-8 sm:min-h-0">
              <Download className="w-3.5 h-3.5" /> Export
            </Button></PhoneExportDialog>
          </div>
        </div>

        {/* People / Companies tabs */}
        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as "people" | "companies"); setCompanyFilter(null); }}>
          <TabsList className="h-11 sm:h-9">
            <TabsTrigger value="people" className="gap-1.5 text-xs">
              <Users className="w-3.5 h-3.5" /> Leads
              <Badge variant="secondary" className="ml-1 h-4 px-1.5 text-[9px]">
                {leads.filter(l => !!(l.contact_name || l.email || l.phone)).length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="companies" className="gap-1.5 text-xs">
              <Building2 className="w-3.5 h-3.5" /> Companies
              <Badge variant="secondary" className="ml-1 h-4 px-1.5 text-[9px]">
                {companies.length}
              </Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Search + Filter Bar */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, phone, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 pl-8 text-xs sm:h-8"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-11 w-full text-xs sm:h-8 sm:w-32">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {statusOptions.map(s => (
                <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant={showFilters ? "secondary" : "outline"}
            size="sm"
            className="min-h-11 gap-1.5 text-xs sm:h-8 sm:min-h-0"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="w-3 h-3" />
            Filters
            {activeFilterCount > 1 && (
              <Badge className="h-4 w-4 p-0 text-[9px] rounded-full flex items-center justify-center">{activeFilterCount}</Badge>
            )}
          </Button>

          {/* Column Visibility */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="hidden gap-1.5 text-xs sm:flex sm:h-8">
                <Eye className="w-3 h-3" /> Columns
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-48 p-2" align="end">
              <p className="text-[10px] font-medium text-muted-foreground px-2 mb-1">Toggle columns</p>
              {Object.entries(visibleColumns).map(([key, visible]) => (
                <label key={key} className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted/50 rounded cursor-pointer">
                  <Checkbox
                    checked={visible}
                    onCheckedChange={(checked) => setVisibleColumns(prev => ({ ...prev, [key]: !!checked }))}
                  />
                  <span className="text-xs capitalize">{key}</span>
                </label>
              ))}
            </PopoverContent>
          </Popover>

          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" className="text-xs h-8 text-muted-foreground" onClick={() => {
              setStatusFilter("all"); setIndustryFilter("all"); setStateFilter("all"); setScoreFilter("all");
            }}>
              <X className="w-3 h-3 mr-1" /> Clear
            </Button>
          )}
        </div>

        {/* Advanced Filters Row */}
        {showFilters && (
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg border border-border/60 bg-muted/20">
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Filters:</span>

            <Select value={industryFilter} onValueChange={setIndustryFilter}>
              <SelectTrigger className="w-40 h-7 text-xs">
                <Building2 className="w-3 h-3 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Industry" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Industries</SelectItem>
                {industries.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={stateFilter} onValueChange={setStateFilter}>
              <SelectTrigger className="w-36 h-7 text-xs">
                <MapPin className="w-3 h-3 mr-1 text-muted-foreground" />
                <SelectValue placeholder="State" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All States</SelectItem>
                {states.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={scoreFilter} onValueChange={setScoreFilter}>
              <SelectTrigger className="w-36 h-7 text-xs">
                <Sparkles className="w-3 h-3 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Score" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Scores</SelectItem>
                <SelectItem value="hot">🔥 Hot (70+)</SelectItem>
                <SelectItem value="warm">🌡️ Warm (40-69)</SelectItem>
                <SelectItem value="cold">❄️ Cold (&lt;40)</SelectItem>
                <SelectItem value="unscored">— Unscored</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Bulk Actions Bar */}
        {selectedLeads.size > 0 && (
          <div className="flex flex-wrap items-center gap-3 p-2.5 rounded-lg border border-primary/20 bg-primary/[0.03]">
            <span className="text-xs font-medium">{selectedLeads.size} selected</span>
            <Separator orientation="vertical" className="h-4" />
            <Select onValueChange={(v) => bulkUpdateStatus(v as LeadStatus)}>
              <SelectTrigger className="h-11 w-36 text-xs sm:h-7">
                <SelectValue placeholder="Change status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(s => (
                  <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 text-xs gap-1 sm:h-7 sm:min-h-0"
              onClick={() => setCampaignDialogLeadIds(Array.from(selectedLeads))}
            >
              <Send className="w-3 h-3" /> Add to Campaign
            </Button>
            <Button variant="destructive" size="sm" className="min-h-11 text-xs gap-1 sm:h-7 sm:min-h-0" onClick={bulkDelete}>
              <Trash2 className="w-3 h-3" /> Delete
            </Button>
            <Button variant="ghost" size="sm" className="min-h-11 text-xs sm:ml-auto sm:h-7 sm:min-h-0" onClick={() => setSelectedLeads(new Set())}>
              Cancel
            </Button>
          </div>
        )}

        {/* Active company filter banner */}
        {companyFilter && (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-primary/20 bg-primary/[0.04]">
            <div className="flex items-center gap-2 text-xs">
              <Building2 className="w-3.5 h-3.5 text-primary" />
              <span>Showing prospects at <span className="font-semibold">{companyFilter}</span></span>
              <Badge variant="outline" className="text-[10px]">{filteredLeads.length}</Badge>
            </div>
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setCompanyFilter(null)}>
              <X className="w-3 h-3 mr-1" /> Clear company
            </Button>
          </div>
        )}

        <ListingSignedDialog leadId={signedLeadId} onClose={(saved) => { setSignedLeadId(null); if (saved) fetchLeads(); }} />
        {/* View Content */}
        {isRealtor && viewMode === "table" && <ListMapToggle value={mapLayout} onChange={setMapLayout} />}
        {isRealtor && viewMode === "table" && mapLayout === "map" ? (
          <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-lg bg-muted" />}>
            <OwnerMap
              items={filteredLeads.filter((l) => l.business_name).map((lead) => {
                const details = leadListingDetails(lead.notes);
                const priceNum = details.price ? Number(details.price.replace(/[^0-9.]/g, "")) : NaN;
                const address = [lead.business_name, lead.city, lead.state].filter(Boolean).join(", ");
                return {
                  id: lead.id,
                  address: lead.business_name.includes(",") ? lead.business_name : address,
                  kind: details.kind === "sale" ? "sale" as const : "rental" as const,
                  price: Number.isFinite(priceNum) && priceNum > 0 ? priceNum : null,
                  flags: [],
                  lat: lead.latitude ?? null,
                  lng: lead.longitude ?? null,
                  leadId: lead.id,
                  extra: statusConfig[lead.status]?.label,
                  onOpen: () => navigate(lead.industry === "Real Estate" ? `/dashboard/owners/${encodeURIComponent(`lead:${lead.id}`)}` : `/dashboard/leads/${lead.id}`),
                };
              })}
            />
          </Suspense>
        ) : viewMode === "kanban" ? (
          <LeadKanbanBoard
            leads={filteredLeads}
            onLeadClick={(lead) => navigate(lead.industry === "Real Estate" ? `/dashboard/owners/${encodeURIComponent(`lead:${lead.id}`)}` : `/dashboard/leads/${lead.id}`)}
            onLeadsUpdate={fetchLeads}
            realEstate={isRealtor}
          />
        ) : viewMode === "companies" ? (
          <div className="space-y-3">
            {companies.length === 0 ? (
              <div className="rounded-lg border border-border/60 p-16 text-center text-muted-foreground">
                <Building2 className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-sm font-medium">No companies found</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {companies.map((c) => (
                  <Card
                    key={c.name}
                    className="cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all"
                    onClick={() => navigate(`/dashboard/accounts/${encodeURIComponent(c.name)}`)}
                  >
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-md bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <p className="font-medium text-sm truncate" title={c.name}>{c.name}</p>
                        </div>
                        <Badge variant="secondary" className="text-[10px] flex-shrink-0">{c.count}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {Array.from(c.industries).slice(0, 2).map(i => (
                          <Badge key={i} variant="outline" className="text-[9px] font-normal">{i}</Badge>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span className="truncate">
                          {Array.from(c.locations)[0] || "—"}
                        </span>
                        {c.topScore > 0 && (
                          <span className="flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" /> {c.topScore}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-border/40">
                        {Object.entries(c.statuses).map(([s, n]) => (
                          <span key={s} className={`text-[9px] px-1.5 py-0.5 rounded-full ${statusConfig[s]?.color || ''}`}>
                            {n} {s}
                          </span>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            <p className="text-[10px] text-muted-foreground text-center pt-2">
              {companies.length} compan{companies.length === 1 ? 'y' : 'ies'} · click a card to view its prospects
            </p>
          </div>
        ) : (
          <>
          <div className="hidden rounded-lg border border-border/60 overflow-hidden md:block">
            <div className="overflow-auto max-h-[calc(100vh-320px)]">
              <Table className="[&_th]:whitespace-nowrap [&_th]:px-4 [&_td]:px-4 [&_td]:py-4 [&_td]:align-top [&_td]:[overflow-wrap:normal] [&_td_.inline-flex]:whitespace-nowrap">
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="w-12 min-w-12">
                      <Checkbox
                        checked={pagedLeads.length > 0 && pagedLeads.every(l => selectedLeads.has(l.id))}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="min-w-[240px] cursor-pointer select-none" onClick={() => toggleSort("business_name")}>
                      <div className="flex items-center gap-1 text-xs">
                        Business {sortField === "business_name" && <ArrowUpDown className="w-3 h-3" />}
                      </div>
                    </TableHead>
                    {visibleColumns.contact && <TableHead className="min-w-[180px] text-xs">Contact</TableHead>}
                    {visibleColumns.email && <TableHead className="min-w-[260px] text-xs hidden md:table-cell">Email</TableHead>}
                    {visibleColumns.phone && <TableHead className="min-w-[240px] text-xs hidden lg:table-cell">Phone</TableHead>}
                    {visibleColumns.location && (
                      <TableHead className="min-w-[170px] text-xs hidden lg:table-cell cursor-pointer select-none" onClick={() => toggleSort("city")}>
                        <div className="flex items-center gap-1">
                          Location {sortField === "city" && <ArrowUpDown className="w-3 h-3" />}
                        </div>
                      </TableHead>
                    )}
                    {visibleColumns.industry && <TableHead className="min-w-[120px] text-xs hidden xl:table-cell">Industry</TableHead>}
                    <TableHead className="min-w-[140px] cursor-pointer select-none" onClick={() => toggleSort("status")}>
                      <div className="flex items-center gap-1 text-xs">
                        Status {sortField === "status" && <ArrowUpDown className="w-3 h-3" />}
                      </div>
                    </TableHead>
                    {visibleColumns.score && (
                      <TableHead className="min-w-[110px] text-xs cursor-pointer select-none" onClick={() => toggleSort("lead_score")}>
                        <div className="flex items-center gap-1">
                          Score {sortField === "lead_score" && <ArrowUpDown className="w-3 h-3" />}
                        </div>
                      </TableHead>
                    )}
                    {visibleColumns.source && <TableHead className="min-w-[90px] text-xs hidden sm:table-cell">Source</TableHead>}
                    {visibleColumns.created && (
                      <TableHead className="min-w-[130px] text-xs hidden xl:table-cell cursor-pointer select-none" onClick={() => toggleSort("created_at")}>
                        <div className="flex items-center gap-1">
                          Created {sortField === "created_at" && <ArrowUpDown className="w-3 h-3" />}
                        </div>
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedLeads.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center py-16 text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <Users className="w-8 h-8 text-muted-foreground/30" />
                          <p className="text-sm font-medium">No leads found</p>
                          <p className="text-xs">Try adjusting your filters or add a new lead</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    pagedLeads.map((lead) => {
                      const sc = statusConfig[lead.status] || statusConfig.new;
                      const location = [lead.city, lead.state].filter(Boolean).join(", ") || "—";
                      return (
                        <TableRow
                          key={lead.id}
                          className={`cursor-pointer transition-colors ${selectedLeads.has(lead.id) ? 'bg-primary/[0.04]' : ''}`}
                          onClick={() => navigate(lead.industry === "Real Estate" ? `/dashboard/owners/${encodeURIComponent(`lead:${lead.id}`)}` : `/dashboard/leads/${lead.id}`)}
                        >
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              checked={selectedLeads.has(lead.id)}
                              onCheckedChange={() => toggleSelectLead(lead.id)}
                            />
                          </TableCell>
                          <TableCell>
                            <p title={lead.business_name} className="font-medium text-sm text-foreground truncate max-w-[240px]">{lead.business_name}</p>
                          </TableCell>
                          {visibleColumns.contact && (
                            <TableCell className="text-sm text-muted-foreground">
                              <div className="flex flex-col items-start gap-2">
                                <span title={lead.contact_name || undefined} className="max-w-[180px] truncate">{lead.contact_name || "—"}</span>
                                {lead.industry === 'Real Estate' && <Badge variant="outline" className="text-[10px]">{lead.owner_match_status || 'unverified'}</Badge>}
                              </div>
                            </TableCell>
                          )}
                          {visibleColumns.email && (
                            <TableCell className="hidden md:table-cell">
                              {lead.email ? (
                                <div title={lead.email} className="max-w-[260px] [&>div]:space-y-1 [&>div>div]:flex-col [&>div>div]:items-start [&_a]:block [&_a]:max-w-full [&_a]:truncate [&_a]:text-xs [&_button]:text-muted-foreground">
                                  <OwnerEmail email={lead.email} leadId={lead.id} actions={false} />
                                </div>
                              ) : <span className="text-xs text-muted-foreground">—</span>}
                            </TableCell>
                          )}
                          {visibleColumns.phone && (
                            <TableCell className="hidden lg:table-cell [&>div]:max-w-[260px]">
                              {lead.phone ? (
                                <OwnerPhone phone={lead.phone} phoneDetails={lead.all_phones as any} leadId={lead.id} hideDnc={hideDnc} blocked={lead.do_not_contact} />
                              ) : <span className="text-xs text-muted-foreground">—</span>}
                            </TableCell>
                          )}
                          {visibleColumns.location && (
                            <TableCell className="hidden lg:table-cell text-xs text-muted-foreground whitespace-nowrap">
                              {location}
                            </TableCell>
                          )}
                          {visibleColumns.industry && (
                            <TableCell className="hidden xl:table-cell">
                              {lead.industry ? (
                                <Badge variant="outline" className="text-[10px] font-normal">{lead.industry}</Badge>
                              ) : <span className="text-xs text-muted-foreground">—</span>}
                            </TableCell>
                          )}
                          <TableCell>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${sc.color}`}>
                              {lead.status}
                            </span>
                          </TableCell>
                          {visibleColumns.score && (
                            <TableCell onClick={(e) => e.stopPropagation()}>
                              {lead.industry === 'Real Estate' ? <OwnerConfidenceBadge row={{ ...lead, skip_trace_confidence: lead.lead_score }} leadId={lead.id} /> : <LeadScoreBadge
                                leadId={lead.id}
                                score={lead.lead_score ?? null}
                                onScoreUpdate={(newScore) => {
                                  setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, lead_score: newScore } : l));
                                }}
                              />}
                            </TableCell>
                          )}
                          {visibleColumns.source && (
                            <TableCell className="hidden sm:table-cell">
                              {lead.source_url ? (
                                <a href={lead.source_url} target="_blank" rel="noopener noreferrer"
                                  className="text-xs text-primary hover:underline inline-flex items-center gap-0.5"
                                  onClick={(e) => e.stopPropagation()}>
                                  View <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              ) : <span className="text-xs text-muted-foreground">—</span>}
                            </TableCell>
                          )}
                          {visibleColumns.created && (
                            <TableCell className="hidden xl:table-cell text-xs text-muted-foreground">
                              {new Date(lead.created_at).toLocaleDateString()}
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          <div className="grid gap-3 md:hidden">
            {pagedLeads.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No leads found</div>
            ) : pagedLeads.map((lead) => {
              const details = leadListingDetails(lead.notes);
              const status = statusConfig[lead.status] || statusConfig.new;
              const location = [lead.city, lead.state].filter(Boolean).join(", ");
              const openLead = () => navigate(lead.industry === "Real Estate" ? `/dashboard/owners/${encodeURIComponent(`lead:${lead.id}`)}` : `/dashboard/leads/${lead.id}`);
              return (
                <div
                  key={lead.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${lead.business_name}`}
                  onClick={openLead}
                  onKeyDown={(event) => { if (event.key === "Enter" && event.target === event.currentTarget) openLead(); }}
                  className={`rounded-lg border bg-card p-4 shadow-sm transition-colors ${selectedLeads.has(lead.id) ? 'border-primary/40 bg-primary/[0.03]' : 'border-border/60'}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-6 shrink-0 items-center justify-center" onClick={(event) => event.stopPropagation()}>
                      <Checkbox className="h-5 w-5" checked={selectedLeads.has(lead.id)} onCheckedChange={() => toggleSelectLead(lead.id)} aria-label={`Select ${lead.business_name}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold leading-5">{lead.business_name}</p>
                          {location && <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3 shrink-0" />{location}</p>}
                        </div>
                        {details.price && <p className="shrink-0 text-base font-semibold leading-5">{details.price}</p>}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 border-t border-border/60 pt-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                      <span className="break-words text-xs font-medium">{lead.contact_name || "No contact name"}</span>
                      {lead.industry === 'Real Estate' && <Badge variant="outline" className="text-[10px] capitalize">{lead.owner_match_status || 'unverified'}</Badge>}
                    </div>
                    {lead.phone && (
                      <div className="grid grid-cols-[16px_minmax(0,1fr)] items-start gap-2" onClick={(event) => event.stopPropagation()}>
                        <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                        <div className="min-w-0 [&>div]:space-y-1.5 [&>div>div]:items-start [&_a]:text-sm [&_a]:font-medium">
                          <OwnerPhone phone={lead.phone} phoneDetails={lead.all_phones as any} leadId={lead.id} hideDnc={hideDnc} blocked={lead.do_not_contact} />
                        </div>
                      </div>
                    )}
                    {lead.email && (
                      <div className="grid grid-cols-[16px_minmax(0,1fr)] items-start gap-2" onClick={(event) => event.stopPropagation()}>
                        <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />
                        <div className="min-w-0 [&>div]:space-y-1.5 [&>div>div]:items-start [&_a]:text-sm">
                          <OwnerEmail email={lead.email} leadId={lead.id} actions={false} />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-3" onClick={(event) => event.stopPropagation()}>
                    {details.kind && <Badge variant="secondary">{details.kind === "sale" ? "Selling" : "Renting"}</Badge>}
                    <Badge variant="outline" className={status.color}>{status.label}</Badge>
                    {lead.industry === 'Real Estate' && <OwnerConfidenceBadge row={{ ...lead, skip_trace_confidence: lead.lead_score }} leadId={lead.id} />}
                    {lead.source_url && (
                      <a href={lead.source_url} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex min-h-8 items-center gap-1 text-xs text-primary hover:underline">
                        View listing <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {/* Pagination */}
          {filteredLeads.length > PAGE_SIZE && (
            <div className="flex flex-col gap-2 px-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Showing <span className="font-medium text-foreground">{(page - 1) * PAGE_SIZE + 1}</span>–
                <span className="font-medium text-foreground">{Math.min(page * PAGE_SIZE, filteredLeads.length)}</span> of
                <span className="font-medium text-foreground"> {filteredLeads.length}</span>
              </p>
              <div className="grid grid-cols-4 items-center gap-1 sm:flex">
                <Button variant="outline" size="sm" className="min-h-11 text-xs sm:h-7 sm:min-h-0" disabled={page === 1} onClick={() => setPage(1)}>First</Button>
                <Button variant="outline" size="sm" className="min-h-11 text-xs sm:h-7 sm:min-h-0" disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Prev</Button>
                <span className="text-xs px-2">Page {page} / {totalPages}</span>
                <Button variant="outline" size="sm" className="min-h-11 text-xs sm:h-7 sm:min-h-0" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Next</Button>
                <Button variant="outline" size="sm" className="min-h-11 text-xs sm:h-7 sm:min-h-0" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>Last</Button>
              </div>
            </div>
          )}
          </>
        )}

        {/* Lead Detail Sheet (slide-out panel) */}
        <Sheet open={!!selectedLead} onOpenChange={() => setSelectedLead(null)}>
          <SheetContent className="w-full sm:max-w-lg p-0 flex flex-col">
            <SheetHeader className="px-5 pt-5 pb-0">
              <SheetTitle className="text-base font-semibold">{selectedLead?.business_name}</SheetTitle>
              {selectedLead && (
                <div className="flex items-center justify-between gap-2 mt-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${statusConfig[selectedLead.status]?.color}`}>
                      {selectedLead.status}
                    </span>
                    {selectedLead.industry && <Badge variant="outline" className="text-[10px]">{selectedLead.industry}</Badge>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1 shrink-0"
                    onClick={() => setCampaignDialogLeadIds([selectedLead.id])}
                  >
                    <Send className="w-3 h-3" /> Add to Campaign
                  </Button>
                </div>
              )}
            </SheetHeader>

            {selectedLead && user && (
              <Tabs defaultValue="details" className="flex-1 flex flex-col overflow-hidden">
                <TabsList className="mx-5 mt-4 h-8 p-0.5 bg-muted/60 grid grid-cols-6">
                  <TabsTrigger value="details" className="text-[10px]">Details</TabsTrigger>
                  <TabsTrigger value="ai" className="text-[10px]">AI</TabsTrigger>
                  <TabsTrigger value="outreach" className="text-[10px]">Outreach</TabsTrigger>
                  <TabsTrigger value="activity" className="text-[10px]">Activity</TabsTrigger>
                  <TabsTrigger value="team" className="text-[10px]">Team</TabsTrigger>
                  <TabsTrigger value="comms" className="text-[10px]">Comms</TabsTrigger>
                </TabsList>

                <ScrollArea className="flex-1 px-5 py-4">
                  <TabsContent value="details" className="mt-0 space-y-5">
                    {/* Quick Stats */}
                    <div className="grid grid-cols-3 gap-3">
                      <Card className="border-border/60">
                        <CardContent className="p-3 text-center">
                          <p className="text-[10px] text-muted-foreground">Score</p>
                          <div className="mt-1">
                            <LeadScoreBadge
                              leadId={selectedLead.id}
                              score={selectedLead.lead_score ?? null}
                              onScoreUpdate={(newScore) => {
                                setSelectedLead({ ...selectedLead, lead_score: newScore });
                                setLeads(prev => prev.map(l => l.id === selectedLead.id ? { ...l, lead_score: newScore } : l));
                              }}
                            />
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-border/60">
                        <CardContent className="p-3 text-center">
                          <p className="text-[10px] text-muted-foreground">Added</p>
                          <p className="text-xs font-medium mt-1">{new Date(selectedLead.created_at).toLocaleDateString()}</p>
                        </CardContent>
                      </Card>
                      <Card className="border-border/60">
                        <CardContent className="p-3 text-center">
                          <p className="text-[10px] text-muted-foreground">Revenue</p>
                          <p className="text-xs font-medium mt-1">{selectedLead.estimated_revenue || "—"}</p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Contact Info */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] text-muted-foreground">Name</label>
                          <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Contact name" className="h-8 text-xs" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-muted-foreground">Email</label>
                          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="h-8 text-xs" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-muted-foreground">Phone</label>
                          {selectedLead.phone && <OwnerPhone phone={selectedLead.phone} blocked={selectedLead.do_not_contact} />}
                          <Input value={phoneEdited ? phone : ''} onChange={(e) => { setPhoneEdited(true); setPhone(e.target.value); }} placeholder={selectedLead.phone ? 'Replace phone' : 'Phone'} className="h-8 text-xs" />
                          {selectedLead.phone && <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setPhoneEdited(true); setPhone(''); }}>Clear phone</Button>}
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-muted-foreground">Location</label>
                          <p className="text-xs pt-2">{[selectedLead.city, selectedLead.state, selectedLead.zip_code].filter(Boolean).join(", ") || "—"}</p>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <Button onClick={updateLeadContactInfo} disabled={isUpdating || (contactName === (selectedLead.contact_name || "") && email === (selectedLead.email || "") && (!phoneEdited || phone === (selectedLead.phone || "")))} size="sm" variant="outline" className="h-7 text-xs">
                          Save Contact
                        </Button>
                      </div>
                    </div>

                    <Separator />

                    {/* Status */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</h4>
                      <div className="flex gap-1.5">
                        {statusOptions.map(s => {
                          const sc = statusConfig[s];
                          return (
                            <Button
                              key={s}
                              variant={selectedLead.status === s ? "default" : "outline"}
                              size="sm"
                              className="h-7 text-[10px] gap-1"
                              onClick={() => updateLeadStatus(selectedLead.id, s)}
                              disabled={isUpdating}
                            >
                              {sc.label}
                            </Button>
                          );
                        })}
                      </div>
                    </div>

                    <Separator />

                    {/* Source */}
                    {selectedLead.source_url && (
                      <div className="space-y-1">
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Source</h4>
                        <a href={selectedLead.source_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
                          {selectedLead.source_url} <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}

                    {/* Notes */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Notes</h4>
                      <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Add notes about this lead..."
                        rows={4}
                        className="text-xs resize-none"
                      />
                      <Button onClick={updateLeadNotes} disabled={isUpdating || notes === (selectedLead.notes || "")} size="sm" className="h-7 text-xs">
                        Save Notes
                      </Button>
                    </div>

                    {/* Timestamps */}
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      {selectedLead.contacted_at && (
                        <div>
                          <p className="text-[10px] text-muted-foreground">First Contacted</p>
                          <p className="text-xs">{new Date(selectedLead.contacted_at).toLocaleDateString()}</p>
                        </div>
                      )}
                      {selectedLead.converted_at && (
                        <div>
                          <p className="text-[10px] text-muted-foreground">Converted</p>
                          <p className="text-xs">{new Date(selectedLead.converted_at).toLocaleDateString()}</p>
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="ai" className="mt-0 space-y-4">
                    <AIQualifyPanel lead={selectedLead} />
                    <Separator />
                    <AICallPrep lead={selectedLead} />
                    <Separator />
                    <AIMeetingNotes lead={selectedLead} />
                  </TabsContent>

                  <TabsContent value="outreach" className="mt-0 space-y-4">
                    <AIOutreachPanel lead={selectedLead} />
                    <Separator />
                    <AISubjectOptimizer />
                    <Separator />
                    <AISmartReply lead={selectedLead} />
                  </TabsContent>

                  <TabsContent value="activity" className="mt-0">
                    <LeadActivityTimeline leadId={selectedLead.id} maxHeight="500px" />
                  </TabsContent>

                  <TabsContent value="team" className="mt-0">
                    <TeamAssignment leadId={selectedLead.id} clientId={user.id} />
                  </TabsContent>

                  <TabsContent value="comms" className="mt-0">
                    <CommunicationPanel leadId={selectedLead.id} clientId={user.id} leadEmail={selectedLead.email} leadPhone={selectedLead.phone} leadName={selectedLead.contact_name} />
                  </TabsContent>
                </ScrollArea>
              </Tabs>
            )}
          </SheetContent>
        </Sheet>

        <CSVImportDialog open={importDialogOpen} onOpenChange={setImportDialogOpen} onImportComplete={fetchLeads} />
        <CreateLeadDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} onLeadCreated={fetchLeads} />
        <AddToCampaignDialog
          open={campaignDialogLeadIds !== null}
          onOpenChange={(o) => { if (!o) setCampaignDialogLeadIds(null); }}
          leadIds={campaignDialogLeadIds ?? []}
          onSuccess={() => setSelectedLeads(new Set())}
        />
      </div>
    </DashboardLayout>
  );
};

export default Leads;
