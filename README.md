# Triumph Athletics Club · 0.1

A mobile-first training notebook for track and field. Coaches plan independent sessions, assign athletes and record individual repetitions. Athletes see their own schedule, feedback and performance history.

## Try the local demo

On the development Mac, open [Untitled Track Demo.html](Untitled%20Track%20Demo.html) in Safari or a Chromium browser. It is a self-contained React build with a fictional roster, three sessions today, earlier training results and one upcoming competition. It uses browser storage and works without an account or a server. Keep the file in the same location and use the same browser to revisit the notebook. Browser support for persistent storage on file URLs varies.

Choose **New session** to plan a workout. Select a group or individual athletes, add blocks, then save. Open the session to mark attendance and enter times. A pause or blur saves a valid result. **Details** accepts DNS, DNF, Skipped, wind, timing and a note. **Individual plan** changes one athlete’s repetition count or target. Review and complete the session when ready. **Settings → Preview athlete view** opens a fictional read-only athlete workspace. **Coach view** returns to the demo coach. This preview selector exists only in local mode.

Athlete profiles and Results show recorded repetitions. The dashboard chart sums completed running distances from timed repetitions in running categories. Compare mean and fastest times within a block. Empty results and non-finishes contribute neither elapsed time nor distance. The demonstration browser stores the full fictional notebook locally. Use live mode for personal information.

## Standard development setup

Use Node 24 LTS or newer, npm and Git. From the project root, run the following in a network-enabled development environment.

```sh
npm install
npm run dev
```

Open the loopback address printed by Vite. With both Supabase variables empty, this starts a separate local demonstration notebook for that browser origin. Commit the generated package-lock.json after the first successful install and switch CI to npm ci.

```sh
npm test
npx playwright install chromium
npm run test:ui
npm run build
npx vite preview
```

The build uses TypeScript, Vite and Tailwind. The production preview is the entry point for PWA installation. On a phone, use a trusted HTTPS origin and the browser’s install or Add to Home Screen action. The service worker precaches application assets. Shared records require a network connection. Pending form values are scoped to the current account, team and tab. Signing out clears result drafts. Keep the tab available when working through a failed save.

## Connect a private Supabase project

1. Use a project approved by the founder. Apply `supabase/migrations/001_notebook.sql` once through the SQL editor or an authorized migration runner.
2. In Authentication settings, disable new-user signups and anonymous sign-ins. Configure the exact approved site URL and redirect URLs, including any Pages project subpath. Configure email delivery for the pilot.
3. Invite users from the Supabase Auth dashboard. In the SQL editor, create the team and its memberships. Use the resulting auth user UUIDs. Roles are either coach or athlete. Coach-created athlete profiles can be linked to an invited athlete account. A trusted operator handles team creation and invitations for this release.
4. Copy .env.example to .env.local. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Use the public sb_publishable_ key. Keep all service-role keys, database passwords and administrative tokens outside frontend configuration. Restart Vite or rebuild.
5. Sign in with an invited address using the email link in the same browser. The client requests an existing-user sign-in. Verify the account has an assigned team. A coach belonging to several teams can switch teams in Settings.

Example operator SQL, using placeholders to replace in the private SQL editor. Keep actual user identifiers out of source control.

```sql
insert into public.teams(name) values ('Pilot team') returning id;

insert into public.memberships(team_id, user_id, role)
values ('<team UUID>', '<coach auth UUID>', 'coach'),
       ('<team UUID>', '<athlete auth UUID>', 'athlete');

update public.athletes
set user_id = '<athlete auth UUID>'
where team_id = '<team UUID>' and id = '<athlete profile UUID>';
```

The frontend requests team-scoped rows. Database policies check the current authenticated user’s memberships and linked profile. An athlete can select personal participant, modification and result rows and the common plan for assigned sessions. Only authorized coaches can write notebook rows. Membership grants and team creation require an operator. Composite foreign keys constrain participant, block, rep and result references to the same team/session. Atomic change batches compare old rows and reject stale edits. [Supabase RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Auth configuration](https://supabase.com/docs/guides/auth/general-configuration)

## Deployment

The pilot repository builds on pushes to main and on manual runs. The workflow verifies calculations, PostgreSQL policies and desktop/mobile browser tests before publishing dist. Select GitHub Actions as the repository’s Pages source. The pilot build uses its public project URL and publishable key. Other repositories must provide VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY as Actions variables for a manual deployment. Keep the Supabase site URL and redirect allowlist aligned with the published URL. Run tests/pilot-privacy.sql in the pilot SQL Editor to check the deployed database roles using temporary fixtures. The script rolls its changes back.

Vite uses a relative base. The app uses in-page navigation and needs no server rewrite rules. Only the static build artifact is uploaded. Offline assets use a versioned cache. CSV exports and database dumps belong outside the deployment directory.

## Privacy, retention and recovery

- Store only the athlete information required for coaching. For youth teams, document who can view records, the responsible adult contact, the authorization process, the retention period and the person responsible for deletion requests before collecting names or results.
- Archiving an athlete removes them from new assignment choices. Existing participants, attendance and performances remain available. Membership revocation is separate. To revoke access while preserving history, atomically unlink the athlete profile from the auth user and delete that team membership in an operator transaction.
- Results exports contain personal information in live mode. Limit distribution and storage. CSV exports contain times and statuses and are unsuitable for restoring the relational notebook.
- For a logical backup, configure a private PostgreSQL service entry named ut_backup and credentials in the operator’s protected credential store. From a restricted backup directory outside the repository, run `pg_dump --dbname=service=ut_backup --format=custom --schema=public --schema=private --file=training.dump`. Encrypt backups at rest and restrict operator access. The dump covers notebook data and policy helpers. Auth identities and service configuration need their own approved recovery procedure.
- Rehearse restore on a separate staging database with the Supabase auth schemas, matching user IDs and roles already available. Restore into empty application schemas using `pg_restore --dbname=service=ut_restore --exit-on-error --single-transaction --no-owner training.dump`. Verify counts, training history and RLS with a coach and two athletes. Restore procedures have yet to be exercised against a hosted project.
- Agree the retention schedule with the team. An operator can remove an athlete’s rep results, modifications, meet results, participants, group links and profile in a reviewed transaction, then revoke membership. Include exported copies, backups and any linked auth identity in the retention review. Avoid deleting a shared identity used by another team.

## Verification on the development Mac

The domain model and fictional dataset passed strict TypeScript checking. Four dependency-free Node tests passed. They cover parsing, missing results, non-finishes, arithmetic, fictional data and the eight-athlete workflow. Run them with `node --test tests/workflow.test.mjs`.

The standalone React demo was compiled with the installed TypeScript compiler and exercised inside a local WebKit view at 390 px and 1440 px. At both widths the test created eight profiles, assigned two groups of four to separate same-day workouts, changed one 300 m athlete from three reps to two, recorded 31 results, marked attendance, completed both sessions, reloaded and opened the individual history. The athlete preview exposed one session and read-only result fields. These are viewport tests on the Mac. Real-phone keyboard behavior, outdoor readability and home-screen installation still need device testing.

The sandbox denied npm registry DNS and local HTTP listeners. The standalone preview uses the installed React runtime from the local development toolchain. The standard Vite production build, Playwright projects and embedded PostgreSQL policy suite require project dependencies. npm test reports the missing PGlite package in this environment. No live Supabase project, authenticated cross-account test, public deployment or backup restore was available. Treat hosted security verification as a pilot gate.

## Project map

| Location | Responsibility |
| --- | --- |
| src/config.ts, src/ui.tsx, src/style.css | Branding, English navigation catalogue, formatting, reusable controls, themes and breakpoints |
| src/model.ts, src/demo.ts | Typed training records, calculations, assignment snapshots and fictional fixtures |
| src/App.tsx, src/cloud.ts | Authentication, mode selection, team access and persistence |
| src/Builder.tsx, src/Recording.tsx | Structured plans, individual adjustments, trackside entry and review |
| src/Dashboard.tsx, src/Calendar.tsx, src/Management.tsx | Overview, schedules, roster, groups, history, meets and export |
| supabase/migrations | Team-scoped schema, constraints, RLS and transactional writes |
| tests | Calculation, workflow, PostgreSQL permission and browser acceptance suites |
| AGENTS.md, ROADMAP.md | Product contract, design decisions, verification gates and later milestones |
