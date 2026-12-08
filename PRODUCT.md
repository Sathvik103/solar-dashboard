# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Households in Telangana** (Hyderabad first) who are considering rooftop solar or already have it. Jobs: size and price a system, check an installer's quote, understand the subsidy and net-metering rules, read their electricity bill, and see whether their panels are producing what they should.
- **Installers and solar consultants** who use the product alongside a household: sizing a system with them, checking a quote against the subsidy formula and market price, and explaining bills and generation.

Both groups use it on phones and laptops.

## Product Purpose

SolarIntel turns a household's own bills, meter readings and live weather into concrete numbers: how much a system will produce, what it will save under the LT-I slab tariff, what the PM Surya Ghar subsidy covers, where the net-metering credit stands, and whether the installed system is performing. Success is a household (or the installer helping them) making a solar decision, or trusting a reading, from numbers they can trace to a source.

## Positioning

Every figure comes from a deterministic calculator, the user's own records, or cited regulations, never from placeholders. Generation is modelled from live irradiance at the user's location (a physics model calibrated to their logged days, plus a neural 24-hour forecast trained on 19 years of local data). Tariffs, subsidy and net-metering rules are coded from TGSPDCL, TGERC and MNRE sources and shown with those sources. When data is missing the product says so instead of estimating.

## Operating Context

- Signed-in app: Overview, Devices (inverters, meters, loggers with token-based telemetry), Energy log (daily readings, CSV import), Bills (net-metering ledger for the April–March settlement year, bill upload and checks), Planner (what-if sizing, 25-year cashflow, installer quote checker), Regulations (retrieval over the knowledge base with citations), Settings (profile, sanctioned load, roof).
- An assistant panel on every page (Ctrl+J) that answers with calculator outputs, charts and tables; a command palette (Ctrl+K).
- Public: landing page, guides (tariff, subsidy, Hyderabad generation), sign-in and sign-up.
- Currency is INR; energy in kWh, power in kW; dates and the settlement year follow IST.

## Capabilities and Constraints

- Next.js 16 App Router, Supabase (Postgres + RLS), Tailwind CSS v4, shadcn-style UI components, Recharts, lucide icons.
- Numbers must stay traceable: "modelled", "logged", "forecast" and "measured" are distinct states the UI must keep visibly distinct.
- Empty states and `—` are product behaviour, not gaps: nothing is filled with defaults.
- The neural forecast is optional (served by an external Python service); the UI must work with it absent.

## Brand Commitments

- Name: SolarIntel. The user has said nothing about the brand is fixed: the logo mark and visual identity are open, provided product features and data stay intact.

## Evidence on Hand

- Real tariff, subsidy and APPC constants with sources (`lib/calculations/tariffs.ts`), a knowledge base of unofficial regulation summaries (`data/knowledge/`, labelled as such), and per-user data from Supabase.
- No customer testimonials, user counts, press, or partner logos exist; none may be invented.

## Product Principles

1. Traceable numbers: every figure shows where it came from, and modelled values never pass as measured ones.
2. Honest absence: missing data is stated plainly rather than estimated.
3. One decision at a time: each screen answers the question a household or installer brought to it.
4. Local by default: Telangana tariffs, rules, weather and units, not generic solar advice.
