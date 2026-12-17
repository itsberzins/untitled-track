# Development roadmap

## 0.1 — Daily training notebook

The first implementation covers coach and athlete navigation, fictional local storage, roster archiving, overlapping groups, day-specific assignments, multi-block sessions, per-athlete repetition changes, attendance, draft recovery, result corrections, rep details, session review, weekly/monthly calendar, profile history, CSV export and competition scheduling. The volume chart uses entered timed repetitions.

Supabase migrations, RLS, invited-user sign-in, transactional writes and a manually triggered Pages deployment workflow are included. The acceptance workflow has run against the standalone local demo in WebKit. Hosted authentication, the PostgreSQL permission suite, the standard dependency-installed build, real-phone PWA installation and a staging restore remain release gates.

## 0.2 — Private team pilot

1. Install and lock dependencies in a network-enabled build environment. Run TypeScript, Vite, PostgreSQL permission tests and both Playwright projects in CI.
2. Connect an approved private Supabase staging project. Verify real invitation links, expiry, revoked access, two teams, two athletes, a coach, offline edits and competing saves. Test auth redirects under the deployed subpath.
3. Add coach-led team setup, server-side invitations, revocation and membership changes. Add session templates, whole-day duplication, rest days and consistent calendar category colors.
4. Test entry outdoors on an iPhone and an Android phone. Measure tap count, keyboard travel, portrait/landscape fit and accessibility. Extend offline draft recovery into explicit conflict resolution for multiple devices.
5. Add tested backup/restore and retention operations, audit trails for corrections and a private team pilot.

## 0.3 — Competition records and comparisons

Add meet entries, official marks, placements and indoor/outdoor conditions. Maintain separate competition and training bests. Add comparable-workout progression, season bests, consistency and filters for category, group, distance, date and athlete. Distinguish hand timing, timing gates and FAT. Add dedicated mark types for jumps, throws, strength and untimed completion before reporting those categories as completed work.

## 0.4 — Localization and larger teams

Extract remaining English interface text and plural forms, ship Latvian translations reviewed by a native speaker, add explicit group/individual note visibility, multi-team switching for athletes and indexed, paginated history queries for large rosters.
