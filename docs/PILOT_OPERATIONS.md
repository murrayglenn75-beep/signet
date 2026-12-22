# Signet pilot operations — release runbook

Status: draft, for operator review. Not evidence of production readiness.

## Release gate
- Verify the original and new CI suites, including the actual production build, at the same final commit.
- The candidate SQL in supabase/pilot-event-guard.sql is generated into a temporary local migration by CI. Commit the actual CLI-generated migration before deployment, then remove the temporary generation step. Do not edit historical migrations or manually apply this candidate to a hosted database.
- Check for historical duplicate time-entry and change-order decision IDs before applying the migration. If duplicates exist, stop and investigate; do not rewrite event history to force a migration to succeed.
- Verify staging migration, database advisors, tenant isolation, real auth sessions, demo denial, and fresh-session/revocation behaviour. Keep SIGNET_PILOT_WRITES_ENABLED unset until these checks pass. The flag is not an authorization boundary; the database must enforce authorization independently.
- Verify a preview URL, mobile/desktop forms, replay/retry paths, export and browser sign-in. Do not merge a failing build.

## Assisted customer onboarding
1. Agree written pilot scope and fees, data-processing terms and retention before customer data is accepted. Start with synthetic records.
2. Use a fresh, random organization UUID for each pilot; never reuse production or demo organization IDs. Record the assignment in a restricted operator register.
3. Provision invited users only using trusted Supabase admin facilities. Set protected app_metadata org_id to the assigned UUID and demo_mode to false; do not use user-editable metadata. Keep public signup disabled; verify token hook and read-only demo boundary. Do not send passwords in email or store credentials in Git.
4. Sign in with two different staging tenant accounts, verify the issued org claim, create synthetic projects and verify cross-tenant read/write denial for every event type and export. Verify token refresh and revoked/stale-session behavior. For now, only approved owner/operators may be provisioned; role separation remains a release gate.
5. On the pilot account, create project and client, add budget lines, record labour and submit scope requests; confirm approved changes and cost-to-date calculations against source records.
6. Confirm export completeness, formula-safe CSV handling and correct tenant ownership. Current export is limited to 1,000 projects and fails rather than silently truncating.
7. Only enable the write flag and accept customer data after final documented approval.

## Recovery, corrections and offboarding
- Record backup coverage and recovery objectives from the actual hosting plan; restore into an isolated non-production project and verify event-chain and projection replay. A GitHub database reset is not a hosted backup test.
- Do not overwrite or delete historical events to correct project values. Define compensating correction events and validate replay before offering editable accounting records.
- Offboarding: stop access, revoke sessions, verify existing tokens cannot continue, export agreed records, document retention/deletion obligations and support completion. Do not promise hard deletion of immutable history without an approved design that satisfies legal obligations.

## Commercial and legal preparation
The proposed offer is €250 guided pilot and €99/month thereafter, subject to acceptance, taxes and support terms. Prepare a reviewed privacy notice, processor agreement where applicable, subprocessors, security/incident terms, cancellation, invoicing, retention and liability terms. Manual invoicing is sufficient for the first pilot. Do not collect payment or confidential data until terms and technical gates are accepted.

## Scope limits
No automated bulk CSV import, full accounting, expense ledger, customer admin self-service, or automatic billing is claimed. The initial workflow records labour cost only; broader expense/correction/invoice management requires separate tested event types. Fee less accrued labour cost is a cost-to-date metric, not projected final profit.
