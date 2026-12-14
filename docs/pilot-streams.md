# BunManage parallel implementation pack
Baseline: evidence-first pilot release `0d7d2f69e36681af0c650e26d556d51ca47d3904`. These are proposed repository files, not applied changes.

## Corrections to the supplied plan
- Preserve the released pricing at $5M/$50M breakpoints; $25M/$100M creates new rules and a gap. Keep the public “under $1M” choice.
- The output of mock rules is “ready for review,” not “verified” or “settled.” Preparing a sample packet must not imply money or evidence was verified, moved or stored.
- Mention named systems only as a buyer’s existing stack or a proposed connection, not supported read/write connectors without a test.
- No copying .env.local or .env.development.local. The only parser inputs in the first slice are bundled synthetic samples. In-memory processing alone does not guarantee that proxies, logs, error reporting or providers never retain data.
- A request is submitted only after the existing delivery path confirms acceptance; an email draft or dev log is not a success receipt. No lead body, email, or secrets in fallback logs. Leave telemetry unsent until consent and provider are defined. Use actual organization/site metadata, not operational SoftwareApplication claims. Shared-link OG preview should not expose workflow inputs or use crawlers to evaluate personal data.
- Real upload, CRM/Slack, tenant creation, and production analytics are gated separately. No paid service or outbound action in this pack.

## Shared handoff and work order
1. Review AGENTS.md, .worktreeinclude, and docs/bunmanage-contracts.ts on a foundation branch.
2. Start four isolated branches from the same approved foundation SHA. Give each stream an explorer phase only when useful and keep the write assignments below. Do not assume existing paths other than those listed. Use local synthetic data.
3. Integrate in order: Marketing → Sample product proof → Pilot blueprint → Server/QA. The integration owner alone changes shared `vercel.json`, `app.js`, `styles.css`, shared shell generator and public nav. Build a staging integration branch and rerun checks there before production approval.

## Four paste-ready prompts
### 1. Marketing (BM-101–104)
Own index.html, the three current vertical .html pages and pricing.html. Keep the released headline and verified estimate thresholds. Give each vertical five sections: operational cost (qualitative only), sample room mount, three illustrative review checks, systems boundary, and downloadable sample/pilot CTA. Do not edit intake or shared scripts. Leave mount hooks plus integration instructions. Verify six routes and responsive navigation.

### 2. Interactive sample product proof (BM-201–204, BM-401–404)
Own new isolated sample UI module/CSS and standalone integrations and trust candidate pages. Build Blocked → Ready for review → Sample packet generated, clearly fictional. Provide keyboard-accessible inspector, visible human timeline and JSON/CSV exports, and show operator next steps. Separate “existing tools buyers use” from “supported by BunManage.” Any ROI tool takes buyer-supplied baseline and assumptions, shows the formula and never prepopulates purported gains. Do not wire shared files; hand integration owner the init/mount contract. Verify keyboard/focus, mobile layout and artifact accuracy.

### 3. Pilot blueprint (BM-301/302/304/601)
Own intake.html plus new blueprint and telemetry modules. Use canonical product/products/families/volume/stack fields; preserve existing links and exact selected families on the pricing round-trip. Build a viewable and shareable draft with suggested human review checks, no login or email required. Keep contact and free text out of the URL and share previews. Implement a no-op analytics interface with allowed categorical fields until consent and a provider are approved. Request the route/asset wiring from the integration owner. Verify refresh, share, invalid links and no-email preview.

### 4. Intake, synthetic packet demo and QA (BM-303/501–503/603)
Own api/, packet-demo module, synthetic fixtures and tests/. Extend validation of the existing enquiry endpoint instead of introducing a second production intake receiver. Use mocked provider acceptance/failure to verify status and retries. Build sample-only packet interpretation and a clearly local onboarding checklist; do not accept real uploads or create tenants. No external webhook or persistence until reviewed. Verify browser paths end-to-end, including no external side effects in demo mode, invalid inputs and accessible controls. Submit separate specs for real parsing and workspace provisioning.
