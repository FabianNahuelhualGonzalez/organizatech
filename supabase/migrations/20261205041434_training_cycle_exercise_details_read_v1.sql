-- Lectura del detalle por ejercicio de un ciclo: método, plan por serie (objetivo, drops y fallo)
-- y la última ejecución registrada con sus series y drops. Sólo lectura: no crea ni altera tablas,
-- no escribe datos y no modifica RPC existentes. Alumno y coach reciben exactamente la misma forma.
begin;

create function private.training_cycle_exercise_details_json(p_user_id uuid, p_cycle_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
set statement_timeout = '5s' as $fn$
declare v_plan_version_id uuid; v_result jsonb;
begin
  select c.current_plan_version_id into v_plan_version_id
  from public.training_cycles c
  where c.id = p_cycle_id and c.user_id = p_user_id
    and c.portal_scope = 'usuario' and c.deleted_at is null;
  if not found then
    raise exception 'cycle not found' using errcode = 'P0002';
  end if;
  -- Ciclos anteriores al plan por serie no tienen versión de plan: no hay detalle por método.
  if v_plan_version_id is null then
    return pg_catalog.jsonb_build_object('cycleId', p_cycle_id, 'exercises', '[]'::jsonb);
  end if;

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'dayCode', d.day_code,
    'routineName', d.routine_name,
    'dayOrder', d.sort_order,
    'order', x.sort_order,
    'lineageId', x.exercise_lineage_id,
    'name', x.name_snapshot,
    'technique', x.technique,
    'plan', (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'targetReps', ps.target_reps,
        'targetKg', ps.target_kg,
        'toFailure', ps.to_failure,
        'drops', (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
            'targetReps', pd.reps, 'targetKg', pd.kg) order by pd.sort_order), '[]'::jsonb)
          from public.training_cycle_plan_drops pd
          where pd.set_id = ps.id and pd.user_id = p_user_id and pd.version_id = v_plan_version_id)
      ) order by ps.sort_order), '[]'::jsonb)
      from public.training_cycle_plan_sets ps
      where ps.exercise_id = x.id and ps.user_id = p_user_id and ps.version_id = v_plan_version_id),
    'last', (select pg_catalog.jsonb_build_object(
        'performedOn', last_run.performed_on,
        'sets', (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
            'completed', es.completed,
            'reps', es.actual_reps,
            'kg', es.actual_kg,
            'reachedFailure', es.reached_failure,
            'plannedToFailure', es.planned_to_failure_snapshot,
            'targetReps', es.target_reps_snapshot,
            'targetKg', es.target_kg_snapshot,
            'drops', (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
                'completed', ed.completed,
                'reps', ed.actual_reps,
                'kg', ed.actual_kg,
                'targetReps', ed.target_reps_snapshot,
                'targetKg', ed.target_kg_snapshot) order by ed.sort_order), '[]'::jsonb)
              from public.training_cycle_execution_drops ed
              where ed.execution_set_id = es.id and ed.user_id = p_user_id)
          ) order by es.sort_order), '[]'::jsonb)
          from public.training_cycle_execution_sets es
          where es.execution_exercise_id = last_run.execution_exercise_id and es.user_id = p_user_id))
      from (select xe.id execution_exercise_id, e.performed_on
        from public.training_cycle_execution_exercises xe
        join public.training_cycle_executions e on e.id = xe.execution_id
          and e.user_id = p_user_id and e.cycle_id = p_cycle_id and e.portal_scope = 'usuario'
        where xe.user_id = p_user_id and xe.cycle_id = p_cycle_id
          and xe.exercise_lineage_id = x.exercise_lineage_id
        order by e.performed_at desc, e.id desc limit 1) last_run),
    'firstTopKg', (select max(es.actual_kg)
      from public.training_cycle_execution_sets es
      where es.user_id = p_user_id and es.completed
        and es.execution_exercise_id = (select xe.id
          from public.training_cycle_execution_exercises xe
          join public.training_cycle_executions e on e.id = xe.execution_id
            and e.user_id = p_user_id and e.cycle_id = p_cycle_id and e.portal_scope = 'usuario'
          where xe.user_id = p_user_id and xe.cycle_id = p_cycle_id
            and xe.exercise_lineage_id = x.exercise_lineage_id
          order by e.performed_at asc, e.id asc limit 1))
  ) order by d.sort_order, x.sort_order), '[]'::jsonb)
    into v_result
  from public.training_cycle_plan_days d
  join public.training_cycle_plan_exercises x on x.day_id = d.id
    and x.user_id = p_user_id and x.version_id = v_plan_version_id
  where d.version_id = v_plan_version_id and d.user_id = p_user_id and d.cycle_id = p_cycle_id;

  return pg_catalog.jsonb_build_object('cycleId', p_cycle_id, 'exercises', v_result);
end;
$fn$;

revoke all on function private.training_cycle_exercise_details_json(uuid,uuid)
  from public, anon, authenticated, service_role;

create function public.get_own_training_cycle_exercise_details(p_cycle_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
set statement_timeout = '5s' as $fn$
begin
  if auth.uid() is null then
    raise exception 'training_cycle_forbidden' using errcode = '42501';
  end if;
  if p_cycle_id is null then
    raise exception 'invalid cycle' using errcode = '22023';
  end if;
  return private.training_cycle_exercise_details_json(auth.uid(), p_cycle_id);
end;
$fn$;

create function public.get_own_coach_student_cycle_exercise_details(p_episode_id uuid, p_cycle_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
set statement_timeout = '5s' as $fn$
declare v_student uuid;
begin
  v_student := private.require_own_coach_student_training_subject(p_episode_id);
  if p_cycle_id is null then
    raise exception 'invalid cycle' using errcode = '22023';
  end if;
  return private.training_cycle_exercise_details_json(v_student, p_cycle_id);
end;
$fn$;

revoke all on function public.get_own_training_cycle_exercise_details(uuid),
  public.get_own_coach_student_cycle_exercise_details(uuid,uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.get_own_training_cycle_exercise_details(uuid),
  public.get_own_coach_student_cycle_exercise_details(uuid,uuid) to authenticated;

commit;
