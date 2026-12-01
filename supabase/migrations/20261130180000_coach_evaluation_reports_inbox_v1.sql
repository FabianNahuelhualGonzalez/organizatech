begin;

-- A completed response is a report only while its coach/student link is active.
-- Opening it does not mark it reviewed.
create table private.evaluation_report_reviews (
  assignment_id uuid primary key references private.evaluation_assignments(id) on delete cascade,
  coach_user_id uuid not null references public.coach_registrations(user_id) on delete cascade,
  reviewed_at timestamptz not null default clock_timestamp()
);
alter table private.evaluation_report_reviews enable row level security;
alter table private.evaluation_report_reviews force row level security;
revoke all on private.evaluation_report_reviews from public, anon, authenticated;

create function public.get_own_coach_inbox_report(p_report_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $fn$
declare v_coach uuid := auth.uid(); v_result jsonb;
begin
  if v_coach is null or p_report_id is null then
    raise exception 'coach_report_forbidden' using errcode = '42501'; end if;

  select jsonb_build_object(
    'id', assignment.id, 'studentName', episode.student_name_snapshot,
    'episodeId', episode.id, 'kind', 'evaluation', 'message', null,
    'sentAt', response.completed_at, 'reviewedAt', review.reviewed_at,
    'items', '[]'::jsonb,
    'evaluation', jsonb_build_object(
      'id', assignment.id, 'sendBatchId', assignment.send_batch_id,
      'studentName', episode.student_name_snapshot, 'snapshot', assignment.snapshot,
      'status', 'completed', 'sentAt', assignment.sent_at,
      'dueAt', assignment.due_at, 'completedAt', response.completed_at,
      'consentConfirmed', response.consent_confirmed, 'answers', response.answers,
      'canMutate', false, 'canRemind', false,
      'reminderCount', 0, 'lastReminderAt', null
    )
  ) into v_result
  from private.evaluation_assignments assignment
  join private.evaluation_responses response on response.assignment_id = assignment.id
    and response.student_user_id = assignment.student_user_id
    and response.state = 'completed'
  join private.coach_relationship_episodes episode on episode.id = assignment.relationship_episode_id
    and episode.coach_user_id = v_coach and episode.student_user_id = assignment.student_user_id
    and episode.ended_at is null
  left join private.evaluation_report_reviews review
    on review.assignment_id = assignment.id and review.coach_user_id = v_coach
  where assignment.id = p_report_id and assignment.coach_user_id = v_coach
    and exists (select 1 from public.coach_registrations registration where registration.user_id = v_coach);

  if v_result is not null then return v_result; end if;
  return public.get_own_coach_progress_report(p_report_id);
end;
$fn$;

create function public.set_own_coach_inbox_report_reviewed(p_report_id uuid, p_reviewed boolean)
returns jsonb language plpgsql security definer set search_path = '' as $fn$
declare v_coach uuid := auth.uid(); v_evaluation boolean;
begin
  if v_coach is null or p_report_id is null or p_reviewed is null then
    raise exception 'coach_report_forbidden' using errcode = '42501'; end if;
  select true into v_evaluation
  from private.evaluation_assignments assignment
  join private.evaluation_responses response on response.assignment_id = assignment.id
    and response.student_user_id = assignment.student_user_id and response.state = 'completed'
  join private.coach_relationship_episodes episode on episode.id = assignment.relationship_episode_id
    and episode.coach_user_id = v_coach and episode.student_user_id = assignment.student_user_id
    and episode.ended_at is null
  where assignment.id = p_report_id and assignment.coach_user_id = v_coach
    and exists (select 1 from public.coach_registrations registration where registration.user_id = v_coach)
  for update of episode;
  if v_evaluation then
    if p_reviewed then
      insert into private.evaluation_report_reviews (assignment_id, coach_user_id)
        values (p_report_id, v_coach) on conflict (assignment_id) do nothing;
    else
      delete from private.evaluation_report_reviews
        where assignment_id = p_report_id and coach_user_id = v_coach;
    end if;
    return public.get_own_coach_inbox_report(p_report_id);
  end if;
  return public.set_own_coach_progress_report_reviewed(p_report_id, p_reviewed);
end;
$fn$;

create function public.page_own_coach_inbox_reports(
  p_status text, p_kind text, p_query text, p_limit integer, p_offset integer
) returns jsonb language plpgsql stable security definer set search_path = '' as $fn$
declare v_coach uuid := auth.uid(); v_result jsonb;
begin
  if v_coach is null or p_status is null or p_status not in ('pending', 'reviewed', 'all')
    or (p_kind is not null and p_kind not in ('photos', 'medical_document', 'evaluation'))
    or p_query is null or length(p_query) > 100
    or p_limit is null or p_limit not between 1 and 50
    or p_offset is null or p_offset not between 0 and 10000
    or not exists (select 1 from public.coach_registrations where user_id = v_coach)
  then raise exception 'coach_report_forbidden' using errcode = '42501'; end if;

  with visible as materialized (
    select report.id, report.student_user_id, report.relationship_episode_id,
      episode.student_name_snapshot, report.kind, report.sent_at, review.reviewed_at,
      count(item.report_id) filter (where
        (item.asset_kind = 'photo' and private.can_coach_read_shared_photo(item.asset_id, v_coach))
        or (item.asset_kind = 'medical_document'
          and private.can_coach_read_medical_document_asset(item.asset_id, v_coach)))::integer as item_count,
      null::text as evaluation_name
    from private.progress_reports report
    join private.coach_relationship_episodes episode
      on episode.id = report.relationship_episode_id and episode.coach_user_id = v_coach
      and episode.student_user_id = report.student_user_id and episode.ended_at is null
    left join private.progress_report_reviews review
      on review.report_id = report.id and review.coach_user_id = v_coach
    left join private.progress_report_items item on item.report_id = report.id
    where report.coach_user_id = v_coach and not exists (
      select 1 from private.progress_report_items restricted
      where restricted.report_id = report.id and restricted.asset_kind = 'medical_document'
        and not private.can_coach_read_medical_document_asset(restricted.asset_id, v_coach))
    group by report.id, episode.student_name_snapshot, review.reviewed_at
    union all
    select assignment.id, assignment.student_user_id, assignment.relationship_episode_id,
      episode.student_name_snapshot, 'evaluation'::text, response.completed_at, review.reviewed_at,
      0::integer, assignment.snapshot->>'name'
    from private.evaluation_assignments assignment
    join private.evaluation_responses response on response.assignment_id = assignment.id
      and response.student_user_id = assignment.student_user_id
      and response.state = 'completed'
    join private.coach_relationship_episodes episode
      on episode.id = assignment.relationship_episode_id and episode.coach_user_id = v_coach
      and episode.student_user_id = assignment.student_user_id and episode.ended_at is null
    left join private.evaluation_report_reviews review
      on review.assignment_id = assignment.id and review.coach_user_id = v_coach
    where assignment.coach_user_id = v_coach
  ), filtered as (
    select * from visible where (p_status = 'all'
      or (p_status = 'pending' and reviewed_at is null)
      or (p_status = 'reviewed' and reviewed_at is not null))
      and (p_kind is null or kind = p_kind)
      and (p_query = '' or position(lower(p_query) in lower(student_name_snapshot)) > 0)
  ), page as (
    select * from filtered order by sent_at desc, id desc limit p_limit offset p_offset
  )
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'id', row.id, 'studentName', row.student_name_snapshot,
      'studentUserId', row.student_user_id, 'episodeId', row.relationship_episode_id,
      'kind', row.kind, 'sentAt', row.sent_at, 'reviewedAt', row.reviewed_at,
      'itemCount', row.item_count, 'evaluationName', row.evaluation_name
    ) order by row.sent_at desc, row.id desc) from page row), '[]'::jsonb),
    'pending', (select count(*) from visible where reviewed_at is null),
    'reviewed', (select count(*) from visible where reviewed_at is not null),
    'hasMore', (select count(*) > p_offset + p_limit from filtered)
  ) into v_result;
  return v_result;
end;
$fn$;

revoke all on function public.get_own_coach_inbox_report(uuid),
  public.set_own_coach_inbox_report_reviewed(uuid, boolean),
  public.page_own_coach_inbox_reports(text, text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.get_own_coach_inbox_report(uuid),
  public.set_own_coach_inbox_report_reviewed(uuid, boolean),
  public.page_own_coach_inbox_reports(text, text, text, integer, integer)
  to authenticated;

commit;
