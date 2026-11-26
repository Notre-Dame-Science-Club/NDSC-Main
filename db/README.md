# Database Migration Files - Numbering Guide

All migration files in the `db/` folder follow a numbered prefix system for clear execution order.

## File Naming Convention

Format: `XX_descriptive_name.sql`

- `XX` = Two-digit number (01, 02, 03, etc.)
- Use sequential numbers based on chronological order
- Files should be run in numerical order

## Current Migration Files (Organized)

### Core Schema
- `01_schema.sql` - Base database schema (all tables, core structure)
- `02_init_roles.sql` - Initialize database roles and permissions

### Feature Migrations (in chronological order)
- `03_migration_member_password.sql` - Member password authentication
- `04_migration_team_optional.sql` - Optional team registration
- `05_migration_segments.sql` - Activity registration segments
- `06_migration_team_name.sql` - Team name field
- `07_migration_team_member_links.sql` - Team member relationships
- `08_migration_notify_publicly.sql` - Public notification system for activities
- `09_migration_per_session_appearance.sql` - Per-session appearance customization
- `10_migration_per_session_appearance_combined.sql` - Combined appearance settings
- `11_migration_form_graphs.sql` - Form graph system (new registration engine)
- `12_migration_form_graphs_02_backrefs.sql` - Form graph backreferences
- `13_migration_phase6_1_backfill_graphs.sql` - Backfill form graphs from old data
- `14_migration_chat_system.sql` - Real-time chat system
- `15_migration_user_types_refactor.sql` - User type system refactor
- `16_migration_users_table.sql` - Users table structure
- `17_migration_unified_stage_system.sql` - Unified stage/level system
- `18_migration_achievements_stage.sql` - Member achievements and stages
- `19_migration_tasks_system.sql` - Task/project management system
- `20_migration_event_start_end.sql` - Event date range (start/end dates)
- `21_migration_publication_flipbook_url.sql` - Per-publication flip-book link
- `22_migration_organizer_username.sql` - Organizer login username (paired with organizer_password, set from Admin → Olympiads)
- `23_migration_backfill_oauth_institution.sql` - Backfill oauth institution data
- `24_migration_consolidate_exam_schedule.sql` - Collapses `exam_date` + `scheduled_start_at`/`scheduled_end_at` + the unused `auto_start` flag into a single `scheduled_start_at`/`scheduled_end_at` pair (same day = one-day exam)
- `38_migration_split_users_and_members.sql` - **Accounts vs club members.** Renames the old all-in-one `members` table to `users` (ids, FKs and logins untouched), adds `membership_applications` ("Become a member" requests) and a new `members` table holding ONLY approved NDC club members. Run after a DB backup; on a fresh install run it after `00_UNIFIED_MASTER_SCHEMA.sql`.
- `41_migration_notices_and_messages.sql` - **Dashboard notices + message box.** `notices` / `notice_dismissals` (admin-written notices targeted at a college and/or batch, e.g. a batch's WhatsApp group link, with a link and optional schedule) and `member_messages` (the dashboard "Contact Us" box: professional obligation / report a problem / tell us something, resolved from /admin/messages). Requires migration 38. Idempotent; server-only access (RLS on, no browser policies).
- `43_migration_rate_limits.sql` - **Shared rate limiter.** `rate_limits` table + `rate_limit_hit(key, limit, window_sec)` function used by `checkRateLimitShared()` (cross-instance fixed-window counters). RLS on, no policies; function executable by `service_role` only. Idempotent. (Numbered 43 because 42 is `42_cleanup_bot_accounts.sql`.)
- `44_migration_allow_multiple_entries.sql` - **"Allow multiple entries" on a terminal form node.** Adds `registration_slots.allow_multiple`, rebuilds the two slot unique indexes as partial indexes (`WHERE NOT allow_multiple`) and replaces `complete_registration()` with a version taking `p_allow_multiple` (default false, so older callers keep working). Lets one person submit the same terminal form many times (e.g. a publication's call for articles/photos). Run after 36/37. Idempotent.
- `31_migration_certificate_pdf.sql` - Per-event certificate PDF (`activity_sessions.certificate_pdf_url`), uploaded by the organizer and shown to registrants on their dashboard

### Data Seeds
- `98_seed_local.sql` - Local development seed data
- `98_update_08_07_2026.sql` - Specific data update from Aug 2026

### Cleanup Migrations (run last)
- `99_drop_legacy_olympiad_system.sql` - ⚠️ **DO NOT RUN.** Its precondition
  ("no production code references olympiad_registrations") is false — the
  table is still the live storage for every standalone olympiad. Running it
  breaks standalone-olympiad registration with
  "Could not find the table 'public.olympiad_registrations' in the schema
  cache". If it's already been run against an environment, run
  `30_migration_restore_olympiad_registrations.sql` to recreate the table.

### Fixes
- `30_migration_restore_olympiad_registrations.sql` - Recreates
  `olympiad_registrations` after it was mistakenly dropped by `99_...` while
  still in active use. Safe/idempotent to run any time; a no-op if the table
  already exists.

## When Adding New Migrations

1. Determine the next available number (currently 21)
2. Name file: `21_your_feature_name.sql`
3. Update this README
4. Add comments in the SQL file explaining what it does
5. Make migrations idempotent when possible (use IF EXISTS/IF NOT EXISTS)

## Special Files

- `UNIFIED_MASTER_SCHEMA.sql` - Complete schema snapshot (not a migration, kept for reference)
- Files in `archived/` - Old/deprecated migrations, kept for history

## Running Migrations

In Supabase SQL Editor:
1. Run files in numerical order
2. Check for errors after each file
3. Verify schema changes in Table Editor
4. Test application after migration

## Notes

- Never modify existing migration files after they've been run in production
- Create new migrations to fix issues
- Keep migrations small and focused on one feature
- Document breaking changes clearly
