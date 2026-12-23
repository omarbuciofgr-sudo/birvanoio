# Roadmap

## Owner lookup email alerts (December 23)
- [x] Email the project owner when owner contact lookups use Tracerfy or both providers fail, with sanitized provider and error details.
- [x] Cap each alert type to one email per UTC day while later events update the daily count; alert delivery never affects lookup or charging outcomes.
- [x] 172 tests and project checks pass; three lookup functions deployed; live fictional-address no-match alert accepted for delivery with zero credits and test records removed.

## Public hero and script promotion cleanup (December 22)
- [x] Update homepage hero text and retain FSBO and FRBO leads in metadata.
- [x] Remove public script promotions, sample sections, FAQ entries, and comparison rows; signed-in features and pricing unchanged.
- [x] Check all 17 public pages and metadata, unchanged $49 Starter display, 164 tests and build; inventory signed-in script offerings and plan dependencies.

## Zillow listing role correction (December 22)
- [x] Remove profile-link agent inference, retain explicit role evidence, and explain chips.
- [x] Repair 41 cached contacts and 40 saved rows without fetches/credits; Spartan listing score restores 55 → 85, combined 56.
- [x] 164 tests pass; signed-in test-user preview verifies Owner/evidence tooltip on owner page and results, Medium 56 and no Likely managed tag. Local responses only; build passes; tracerfy-skip-trace deployed.

## Automatic Find Owners selection (December 22)
- [x] Remove match boxes, auto-search missing city/types, and reuse loaded session results without repeat charges.
- [x] Sort visible listings by existing match scores; preserve badges and lookup updates.
- [x] 138 tests and build pass. Signed-in desktop/phone checks cover switching, empty/failed loads, city changes, manual search, missing-only Both and zero-credit reuse, using local responses with no real charges or paid provider calls.

## Find Owners listing scores (December 22)
- [x] Compute shared pre-lookup and combined match scores; keep all weak matches visible in Possible.
- [x] Test scoring rules, saved Las Vegas rentals (11 strong / 9 possible) and Arlington sales (5 strong / 1 possible), plus simulated contact outcomes and phone cards; 129 tests and build pass. Browser used a temporary test account with exact saved rows as local responses, no paid calls.

## Funnel events (December 21)
- [x] Signup, first city search, first owner lookup and purchase events sent once per user to HeyCatch and the dataLayer; helper tests pass.
- [ ] Confirm each event live with a real signed-in account (needs a test signup and a test checkout).
- [ ] Admin funnel view by week and signup source (waits on the owner approving one admin-only database function).

## SEO basics batch (December 21)
- [x] One shared set of head tags on every public page; noindex on sign-in, checkout and connection return pages.
- [x] Homepage hero and closing section rebuilt around the five-free-owners offer.
- [x] New /frbo-leads page, Related rows, footer link, sitemap and llms.txt entries.
- [x] Browser checks on 13 public pages, tests and build pass.
- [ ] Publish and recheck the live twitter tags (requires the owner's review and publishing approval).

## Public-page discoverability (December 21)
- [x] Read Search Console sitemap status and five requested URL index records.
- [x] Link Features/Pricing in desktop and phone menus; add the requested footer links.
- [x] Redirect /home to / in the browser and date the homepage navigation change; preserve unchanged dates.
- [x] Desktop/phone navigation, browser redirect, nine-URL sitemap, and build health pass.
- [ ] Publish these changes (requires publishing approval).

## Provider accuracy waterfall
- [x] Add Tracerfy backup and Trestle verification with single-owner merging and scoring.
- [x] Add service-only caches, atomic daily caps, usage logs, and admin spend controls.
- [x] Connect display/export verification and badges without changing DNC/TCPA.
- [x] 71 rule tests, frontend/server checks, four deployments, invalid-token denial, and fictional-contact browser/CSV checks pass; zero paid calls.
- [ ] Live provider key validation and admin screen end-to-end check (blocked: documented Tracerfy costs exceed a few cents total; no matching signed-in preview account).

## Owner contact accuracy
- [x] Return and select one owner without mixing people; persist match source/status.
- [x] Preserve and rank phone metadata; verify/cache emails with ZeroBounce.
- [x] Compute shared evidence-based confidence and listing freshness; use them in UI and exports.
- [x] Add private feedback, suppression/demotion, and admin accuracy reporting.
- [x] Preserve DNC/TCPA behavior; 55 tests, frontend/backend checks, deployment, and preview build pass.
- [ ] Verify live provider matching, email verification, and freshness end to end (blocked: no matching signed-in preview account; no paid provider calls made).

## Owner phone DNC flagging
- [x] Preserve provider flags and add shared phone verification, private suppression, and admin totals.
- [x] Add badges, flagged-number warnings, default hiding, and CSV controls.
- [ ] Verify a live provider lookup end to end (blocked: no signed-in preview session or test-user approval).

## HeyCatch analytics
- [x] Install the latest stable SDK and initialize once in the shared client entry point
- [x] Identify authenticated sessions/reset on sign-out once in the shared entry; verified SDK 0.8.5 prod initialization, no runtime errors, SPA short-link forwarding and published /x HTTP 200
- [ ] Confirm live ingestion (blocked: publish and real-browser activity required)

## Website audit improvements (November 5)
- [x] Quick wins: pricing access/mobile menu, truthful FAQ, real-estate AI discovery/schema, value anchor and page metadata
- [x] Public About/Features/Customers pages and sitemap; data-quality explanation (Customers remains noindex until real stories are provided)
- [x] Verify public pages, signup navigation, FAQ, pricing schema, mobile overflow; 27 regression tests pass and build OK
- [ ] Confirm production page-speed/transfer metrics (blocked: local preview serves development assets, not published output)
- [ ] Customer quotes/photos, approved usage count, founder identity/story/photo/profile and third-party mentions (blocked: owner-supplied evidence required)
- [ ] Real scoring screenshot and measured freshness/match quality (blocked: authenticated screenshot and measured evidence required)
- [ ] Competitor comparison pages (blocked: existing project rule excludes direct competitor comparisons)

## First owner contact experience
- [x] First-search guidance, primary listing lookup buttons, free allowance counters, contact success and miss states
- [x] Server-side successful-only allowance and credit charging, audit every attempt
- [x] Wire the requested one-time signup welcome email into the existing sender
- [x] Verify 27 rule/regression tests, build health, signup form and upgrade destination; list changed files
- [ ] Verify a real signed-in lookup and welcome delivery (blocked: requesting user has no matching app account; verified sender delivery unavailable)

## Lead Pipeline and credit visibility
- [x] Show each signed-in user's server-returned remaining credits in the top-right corner, linked to Billing
- [x] Add Lead Pipeline with listing, status changes, latest call outcome, next follow-up, and lead-scoped Call Tracking links
- [x] Verify 22 tests, build OK, homepage without runtime errors, and signed-out pipeline redirect
- [ ] Verify signed-in credit balance, status changes, and lead-specific Call Tracking (blocked: no account matches the requesting user; sign in in the preview)

## Call Tracking
- [x] Add a Call Tracking page with saved-lead selection, outcome, call date, next step, and optional follow-up
- [x] Reuse call history and daily goals with secure saved records
- [x] Link desktop navigation and phone More menu; 20 tests pass, build OK, signed-out access redirects
- [ ] Verify signed-in logging and daily progress (blocked: no account matches the requesting user; sign in in the preview)

## Follow-Ups page
- [x] Follow-Ups page: schedule call/text follow-ups with editable playbook script (tokens filled), next step, quick dates
- [x] Log outcome from a follow-up writes to Call Tracking (log_tracked_call) and marks the follow-up done
- [x] Route, Core + Real Estate sidebar links, phone More menu, Call Tracking cross-link
- [ ] Verify signed-in scheduling and outcome logging (blocked: no matching preview account)

- [x] Add Find Owners as the first Real Estate sidebar tool
- [x] Rework the Scout Real Estate search controls and user-facing language
- [x] Rename actions, filters, table columns, and empty state
- [x] Add dynamic credit costs to credit-consuming actions
- [x] Replace raw errors with a safe message and admin logging
- [x] Diagnose and fix My past searches connectivity
- [x] Verify desktop behavior and build health

## Real estate landing page
- [x] Rewrite hero with supplied real estate copy and CTAs
- [x] Replace numeric stats with three-step workflow
- [x] Remove competitor comparison, ROI calculator, and broad use-case section
- [x] Add existing AI feature section and mark Voice Agent Beta
- [x] Add Who we help nav dropdown and three audience pages
- [x] Update public and dashboard browser titles
- [x] Verify landing page and routes

## Real Estate workspace
- [x] Limit the Real Estate sidebar to five ordered items
- [x] Consolidate Campaigns, Sequences, and Templates under Outreach tabs
- [x] Put the Pipeline board toggle inside My Leads
- [x] Add server-validated admin route protection
- [x] Verify database policies, signed-out route denial, and build health
- [x] Verify signed-in Real Estate navigation and non-admin route denial (blocked: no matching preview account)

## New-user Home dashboard
- [x] Replace KPI cards with an automatic Get started checklist below five saved leads
- [x] Remove fabricated trend badges
- [x] Gate advanced AI and hourly performance widgets until 14 days of activity
- [x] Show remaining credits with a Billing link
- [x] Verify type safety and build health
- [x] Verify signed-in new-user and established-user states (blocked: no matching preview account)

## Data consistency
- [x] Use one shared leads query for Home, My Leads, and Reports totals
- [x] Prevent empty-state flashes and replace Voice Agent loading text with skeletons
- [x] Remove subscription management from Settings
- [x] Verify affected signed-in pages in the browser (blocked: preview account access required)

## Credit pricing and fair use
- [x] Centralize plan allowances, action costs, fair-use limits, cache TTL, and add-on pricing
- [x] Align landing Pricing and Billing with the centralized rules
- [x] Enforce successful-action charging and AI fair-use limits server-side
- [x] Reuse matching city searches for 24 hours
- [x] Show credit costs on every credit-spending action
- [x] Verify types, build, and key pricing flows
- [x] Centralize plan allowances, action costs, AI message limits, and add-on pricing in database settings
- [x] Update landing pricing and Billing plan displays with real-estate descriptions and credit explanations
- [x] Charge city searches, successful owner contact lookups, SMS, and voice minutes from centralized costs
- [x] Keep AI messages credit-free while enforcing monthly per-seat fair-use limits
- [x] Show AI message monthly usage in Billing and clear limit messaging
- [x] Add 500-credit / $25 add-on purchase option
- [x] Cache city owner searches for 24 hours without repeat provider calls
- [x] Show credit costs on every credit-consuming action
- [x] Verify build and key pricing flows

## Communication compliance
- [x] Require one-time TCPA and Do Not Call acknowledgment before first app SMS or call
- [x] Process STOP, UNSUBSCRIBE, and CANCEL replies and block future texts
- [x] Add sender address and unsubscribe link to campaign email footers
- [x] Require recorded lead consent for AI Voice Agent calls and retain Beta labeling
- [x] Publish substantive Privacy and Terms pages from the landing footer
- [x] Verify database rules, functions, and types
- [x] Verify signed-in browser-visible compliance states (blocked: no preview account access)

## Real Estate mobile experience
- [x] Add persistent native/manual install controls and Settings instructions for every signed-in user
- [x] Extend bottom navigation to all signed-in users and simplify mobile Home actions
- [x] Verify iPhone instructions, role-aware navigation, 375px/390px overflow, unchanged desktop shortcuts, 107 tests, and build health
- [ ] Verify the native Android prompt and physical-phone installation (requires the published site and a device)
- [x] Replace the phone sidebar with Home, Find Owners, My Leads, Outreach, and More tabs
- [x] Render Find Owners and My Leads as stacked phone cards while preserving desktop tables
- [x] Add pinned Call, Text, and Email actions to owner details on phones
- [x] Add manifest-only home-screen install support, app icons, splash color, and one-time install tip
- [x] Audit every Real Estate page at 375px for overflow and 44px tap targets
- [x] Verify build health and phone interactions

## Appointment booking
- [x] Booking link + Cal.com connect in Settings, Insert booking link buttons, Cal.com webhook

## Follow-up plans (sequences)
- [x] FSBO 45-day and FRBO 30-day editable plans
- [x] "Start plan" on owner page; steps become follow-ups with AI drafts (claude-ai), never auto-send
- [x] Auto-stop on reply / Appointment set / Listing signed / Lost / Do not contact
- [x] Progress on lead ("Step 3 of 7, next: call on Oct 12")
- [x] Idempotent scheduled job that catches up missed days

## Find Owners listing link
- [x] Show a link to the actual listing on every Find Owners result (list, phone cards, map card, owner page)

## Claude chat
- [x] Confirm whether users have a Claude chat (answer the user)

## Claude chat
- [x] Switch in-app chat assistant to Claude

## Brivano Assistant (uploaded brief)
- [x] Plan and build Claude assistant with tools, confirmations, automations
- [x] City exclusivity add-on ($149/mo per city, paid plans, blocks others)

## Prospecting Playbook
- [x] Replace rewritten content exactly, format stage cues and copy text, add five-step reminders; verify actual script display and copy at desktop/375px (signed-in page check blocked: no matching preview account)
- [x] Playbook content file, page in nav (all users), copy buttons, mobile layout
- [x] Prospecting role in onboarding (+ company/phone if missing), changeable on Playbook
- [x] Call script button on owner and lead pages with filled tokens
- [x] Call outcome logging with follow-up date; Do not call hides call/text

## Marketing
- [x] Sent 4 Houston email invites (Kevan Pewitt, Al Bunch: form/phone only, manual)
- [ ] Real dashboard/lead-card screenshots for promo video v2

## Zillow "Listed by" contact
- [x] Read the listing's own contact during a lookup, show it first as "From listing", free when it is the only result
- [x] Backfill rows whose earlier lookups found nothing (38 rows, no provider calls)
