# Signet — guided commercial pilot

Status: release candidate; not cleared for live customer data. Initial offer and pricing are hypotheses to validate with customers.

## Target
Small engineering consultancies, agencies and other project-based service firms with 5–30 staff and several concurrent fixed-fee projects. Start with one owner-led firm and one limited portfolio. Do not market Signet as accounting software, an ERP, a security certification or autonomous financial decision maker.

## Offer
- Free discovery call and synthetic read-only demo.
- Proposed €250 guided pilot fee for a 30-day evaluation, payable only after scope and readiness are agreed.
- Proposed €99/month thereafter, subject to acceptance and written agreement. Taxes and support terms must be made explicit before invoicing.
- Manual invoicing and supervised onboarding initially; no payment collection or unrestricted public self-registration.
- Pilot success criteria: customer can reconcile agreed project fees, cost-to-date and hours with source records, review scope decisions and identify actionable budget risk. No savings guarantees.

## Release blockers (must be verified, not assumed)
- [ ] CI passes against the final release candidate (install, database reset, tests, production build).
- [ ] Preview product page renders on desktop and mobile, enquiry opens a draft to the published business contact, and demo and sign-in links work.
- [ ] Production demo is reachable without user credentials, contains only synthetic data, and cannot write through UI or direct RPC.
- [ ] Provision and deprovision two isolated test organizations using a documented admin-only process; prove reads and writes cannot cross tenants, including altered organization IDs, stale JWTs and direct RPC calls.
- [ ] Verify authorized workflows for creating projects, recording time/costs, budget and change orders, correction events and duplicate/conflicting requests. If inputs require operator-only import, document and test that process with synthetic fixtures before offering it.
- [ ] Reconcile the agreed input dataset and metrics, test empty/missing/error states, and document definitions (cost to date vs projected margin, unbilled exposure vs lost revenue).
- [ ] Test recovery from backup in a non-production environment, export and customer offboarding, and document retention and deletion handling for append-only records.
- [ ] Agree privacy notice, appropriate controller/processor terms, data processing agreement, retention, subprocessors, AI data handling, access roles, support and incident contact. Confirm rights to commercialize all dependencies, assets and code.
- [ ] Check quotas, operating costs and support capacity. No guarantees of uptime or savings without evidence.
- [ ] Obtain explicit customer acceptance of pilot scope and fees before accepting real data or payment.

## Sales and delivery
1. Prospect via existing professional network and direct owner outreach.
2. Run a synthetic demo and ask about current project-cost and scope-change workflow.
3. Agree measurable evaluation criteria and data minimization before provisioning.
4. If any release blocker fails, keep the customer on synthetic demo only.
5. On successful acceptance, offer subscription and arrange support and renewal.

## Out of scope for first pilot
Self-service billing, arbitrary third-party integrations, autonomous actions, payroll, bank connections, full ERP replacement, custom accounting reports. Preserve the existing authorization and event boundaries; avoid widening direct table permissions for convenience.
