-- Otto keeps jobs, tailoring, the cover letter, the free tools, the extension, Pro and the MCP server. The app no
-- longer reads or writes what the cut features stored (the bell, share links, points, the portfolio, email
-- tracking, the career log, outreach messages and saved answers, writing style, referrals, the recap, reminders
-- and interview briefs), so it goes. Safe to run again.

-- Only cover letters stay among the writings; the kind check still allows the old kinds, which nothing writes now.
delete from public.writings where kind <> 'letter';
alter table public.writings
  drop column if exists question,
  drop column if exists subject,
  drop column if exists note,
  drop column if exists job_id;

-- squawk-ignore ban-drop-table
drop table if exists public.notifications;
-- squawk-ignore ban-drop-table
drop table if exists public.shares;
-- squawk-ignore ban-drop-table
drop table if exists public.points;
-- squawk-ignore ban-drop-table
drop table if exists public.portfolios;
-- squawk-ignore ban-drop-table
drop table if exists public.inbound_emails;
-- squawk-ignore ban-drop-table
drop table if exists public.inbound_handles;
-- squawk-ignore ban-drop-table
drop table if exists public.career_log_entries;

-- Follow-up reminders, interview reminders, briefs and "How did it go?" are gone; follow_up_at stays.
alter table public.applications
  drop column if exists reminded_at,
  drop column if exists interview_reminded_for,
  drop column if exists interview_briefed_for,
  drop column if exists interview_asked_for,
  drop column if exists interview_answered_for;

-- email_reminders and career_emails stay: they keep the opt-out of lists no longer sent, so it is never lost.
drop index if exists public.user_settings_career_due_idx;
drop index if exists public.user_settings_career_emailed_idx;
drop index if exists public.user_settings_referral_code_idx;
drop index if exists public.user_settings_referred_by_idx;
drop index if exists public.user_settings_calendar_token_idx;
alter table public.user_settings
  drop column if exists reminders_chosen,
  drop column if exists reminder_prompt_snoozed_at,
  drop column if exists jobs_noted_at,
  drop column if exists jobs_checked_at,
  drop column if exists writing_tone,
  drop column if exists writing_length,
  drop column if exists writing_spelling,
  drop column if exists writing_sign_off,
  drop column if exists writing_notes,
  drop column if exists writing_updated_at,
  drop column if exists career_checkins,
  drop column if exists career_week,
  drop column if exists career_weekday,
  drop column if exists career_time_zone,
  drop column if exists career_next_on,
  drop column if exists career_paused_until,
  drop column if exists career_job_role,
  drop column if exists career_job_company,
  drop column if exists career_last_month,
  drop column if exists career_last_at,
  drop column if exists career_emailed_month,
  drop column if exists career_emailed_at,
  drop column if exists career_prompt_closed_at,
  drop column if exists career_prompt_snoozed_at,
  drop column if exists active_days,
  drop column if exists recaps,
  drop column if exists referral_code,
  drop column if exists referral_device_ids,
  drop column if exists referral_code_at,
  drop column if exists referred_by,
  drop column if exists referral_status,
  drop column if exists referral_blocked_reason,
  drop column if exists referral_device_id,
  drop column if exists referral_rewarded_period,
  drop column if exists referral_rewarded_at,
  drop column if exists referred_at,
  drop column if exists calendar_feed_id,
  drop column if exists calendar_token_hash,
  drop column if exists calendar_feed_at,
  drop column if exists tracking_at,
  drop column if exists tracking_confirm_code,
  drop column if exists tracking_confirm_url,
  drop column if exists tracking_confirm_source,
  drop column if exists tracking_confirm_at,
  drop column if exists tracking_confirmed_at,
  drop column if exists tracking_sources,
  drop column if exists tracking_test_at,
  drop column if exists tracking_last_email_at,
  drop column if exists job_alerts;
