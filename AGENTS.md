# Triumph Athletics Club

The founder is the athlete and creative director. Build a modern training notebook for track and field coaches and athletes. Replace paper notebooks, scattered spreadsheets and group-chat plans. Keep the product focused on training. Exclude social feeds, advertising, tracking, readiness scoring and injury predictions.

## Product contract

- Coaches manage authorized teams, invite athletes, create groups, plan sessions, assign individuals, record and correct results, annotate reps and athletes, manage attendance, competitions and schedules, and review team history and analytics.
- Athletes use their phones to view assigned sessions, upcoming competitions, personal results, history and coach feedback. Official training results are coach-owned. Private peer records require explicit authorization. Version 0.1 grants no peer access.
- Overview shows the local date, independent sessions, participants, objectives, locations, times, recoveries and planned, ongoing or completed status. Same-day long sprint, short sprint and recovery workouts must coexist.
- Profiles have names and disciplines. Groups are reusable, overlap and can change. One-off participant selections provide temporary day groups. Archive athletes and preserve historical records. Individual changes affect only the selected participant.
- The builder supports sprinting, speed endurance, special endurance, tempo, hurdles, starts and acceleration, endurance running, jumps, throws, strength, plyometrics, mobility, technical work and recovery. Blocks specify exercise, distance, reps, sets, both recovery intervals, target time, intensity, weight, instructions and notes. Support warm-ups and cool-downs, multi-set workouts, duplication and reusable templates.
- Trackside recording generates fields from each plan. Desktop rows contain athletes and ordered reps. Phones focus on one athlete. Support rapid next-field entry, seconds, minutes, decimal separators, autosave, error recovery, corrections, attendance, individual targets, wind, timing, rep notes, participant feedback and completion review. Preserve drafts on accidental navigation. Blank, skipped, DNS and DNF are distinct. Never invent results. Compute fastest and mean only for comparable timed reps. Count completed running distance from recorded marks.
- Calendar supports weekly/monthly planning, past and future dates, multiple sessions, group/athlete filters, category or group colors, duplicating sessions and days, competitions and rest days. Athletes see only their own assignments.
- Athlete profiles ultimately include groups, attendance, past sessions, feedback, training history, season and personal bests, competition results and progression charts. Separate training bests from competition marks. Respect timing, wind, environment, event, workout structure, recoveries and conditions.
- Analytics ultimately cover repeated-workout comparison, individual reps, average, fastest, consistency, weekly running distance, athlete comparisons for coaches and filters by date, athlete, group, distance and category. Avoid misleading comparisons across different workloads.
- Competitions ultimately cover meets, countdowns, participants, events, targets, official marks, places, wind, timing method and history.
- Export training records to CSV, support backups and restore testing, document retention, deletion and underage-athlete privacy. Keep demo data fictional and separate. Keep actual records, backups and secrets outside Git and public site assets.

## Architecture and design

Use React, TypeScript, Vite, Tailwind CSS, PostgreSQL and Supabase Auth. Static assets must support GitHub Pages project subpaths. Ship a fast installable mobile-first PWA. Keep a light appearance for daylight. Prefer free-tier-compatible services. Centralize product naming in src/config.ts and synchronize the static title, launcher icons and manifest when rebranding. English is the initial locale. Extend the message catalogue and date formatting for Latvian.

Use charcoal surfaces, off-white text, electric lime, bold tabular numbers, restrained charts, rounded corners and subtle borders. The athletics visual identity combines precise navigation and purposeful spacing with track geometry. Limit motion, respect reduced motion and provide clear focus states. Use desktop side navigation and mobile bottom navigation. Coach destinations are Overview, Calendar, Athletes, Groups, Results, Competitions and Settings. Athlete destinations are Today, Calendar, My Results and Profile.

Use independent UUIDs per session. Participants are historical snapshots, and block/rep plans are separate from performance records. Store athlete-specific overrides independently. Copy plans when duplicating or instantiating templates. Never infer historical membership from a current group. Use composite foreign keys to keep related records inside the same team and session.

The relational model includes auth users, teams, memberships, profiles, groups, group memberships, sessions, participants, blocks, planned reps, modifications, results, participant attendance and coach notes, competitions, competition results and templates. PostgreSQL RLS is authoritative. Athlete ownership is derived from the verified auth user and team membership. Keep privilege-granting operations server-side. Anonymous clients have no team access. Use only a publishable Supabase key in the browser.

Local demo mode has its own fictional storage namespace. Live mode loads authorized rows through Supabase and commits changes transactionally. A failed authorization or connection must never silently open a demo workspace. Service workers may cache public application assets only.

## Delivery and acceptance

Prioritize the complete daily workflow for 0.1. Create eight athletes, assign four to 3 × 300 m and four to 5 × 60 m on one day, modify one individual plan, mark attendance, record every planned rep, complete both sessions, reload and inspect an athlete profile. Test phone and desktop layouts. Independently test authenticated database access against same-team peers and unrelated teams. Report differences between model tests, browser tests and deployed-service tests.

Inspect the project and Mac environment first. Ask before installing software, accessing unrelated folders, creating external accounts, provisioning paid services or publishing. Keep Git milestones, README setup/deployment instructions, tests and a versioned roadmap. Fix reproducible errors. Avoid fake controls and invented analytics. Document unavailable external integration checks. Keep implementation decisions reversible and explain them clearly.
