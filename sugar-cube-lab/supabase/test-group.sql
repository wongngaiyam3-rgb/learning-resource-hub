-- Give the practice group its own identity and reset scope.
alter table sugar_cube_lab.entries
  drop constraint entries_student_check,
  add constraint entries_student_check check (student in (11,12,13,21,22,23,31,32,33,41,42,43,51,52,53,54,61,62,63,71));

insert into sugar_cube_lab.student_epochs(student) values (71)
  on conflict (student) do nothing;

CREATE OR REPLACE FUNCTION sugar_cube_lab.reset_records_in_scope(reset_target integer, group_target integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  reset_id uuid := gen_random_uuid();
  reset_at timestamptz := now();
  affected integer;
  cleared integer;
begin
  -- Lock the same epoch rows that student submissions lock, in a consistent order.
  perform student
    from sugar_cube_lab.student_epochs
    where (reset_target is null or student=reset_target)
      and (group_target is null or student / 10=group_target)
      and (reset_target is not null or group_target is not null or student < 70)
    order by student
    for update;
  update sugar_cube_lab.student_epochs set epoch=epoch+1
    where (reset_target is null or student=reset_target)
      and (group_target is null or student / 10=group_target)
      and (reset_target is not null or group_target is not null or student < 70);
  get diagnostics affected = row_count;
  if affected=0 then return jsonb_build_object('error','student'); end if;

  with removed as (
    delete from sugar_cube_lab.entries e
    where (reset_target is null or e.student=reset_target)
      and (group_target is null or e.student / 10=group_target)
      and (reset_target is not null or group_target is not null or e.student < 70)
    returning e as original_entry
  )
  insert into sugar_cube_lab.reset_archive (reset_id,archived_at,original_entry)
    select reset_id,reset_at,original_entry from removed;
  get diagnostics cleared = row_count;
  return jsonb_build_object('ok',true,'count',cleared,'resetId',reset_id);
end;
$function$;

CREATE OR REPLACE FUNCTION public.sugar_cube_lab_v1(action text, data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  config sugar_cube_lab.settings%rowtype;
  submission sugar_cube_lab.entries%rowtype;
  room text;
  pupil integer;
  device_key uuid;
  password text;
  token text;
  token_digest bytea;
  image_bytes bytea;
  report jsonb;
  cup text;
  centiseconds integer;
  run_id uuid;
  started_ms bigint;
  recorded_ms bigint;
  revision bigint;
  reset_target integer;
  group_target integer;
begin
  room := coalesce(data->>'room', '');
  if room !~ '^[0-9a-f]{40}$' then return jsonb_build_object('error','room'); end if;
  select * into config from sugar_cube_lab.settings;
  if config.room_hash is distinct from extensions.digest(room, 'sha256') then
    return jsonb_build_object('error','room');
  end if;

  if action = 'status' then return jsonb_build_object('open',config.open); end if;

  if action in ('student_read','save_times','save_time','save_photo','save_inquiry') then
    pupil := (data->>'student')::integer;
    device_key := (data->>'device')::uuid;
    if device_key is null or pupil is null
       or pupil not in (11,12,13,21,22,23,31,32,33,41,42,43,51,52,53,54,61,62,63,71) then
      return jsonb_build_object('error','student');
    end if;
    select epoch into revision from sugar_cube_lab.student_epochs where student=pupil for share;
    if action = 'student_read' then
      select * into submission from sugar_cube_lab.entries e where e.device=device_key and e.student=pupil;
      return jsonb_build_object('epoch',revision,'open',config.open,'stirred',submission.stirred,'still',submission.still,
        'photoAt',submission.photo_at,'inquiry',submission.inquiry);
    end if;
    if (data->>'epoch')::bigint is distinct from revision then
      return jsonb_build_object('error','reset_required');
    end if;
    if action = 'save_times' then
      if coalesce((data->>'stirred')::integer,0) not between 1 and 360000
         or coalesce((data->>'still')::integer,0) not between 1 and 360000 then
        return jsonb_build_object('error','times');
      end if;
      insert into sugar_cube_lab.entries as previous (device,student,stirred,still,time_at)
        values (device_key,pupil,(data->>'stirred')::integer,(data->>'still')::integer,now())
      on conflict (device) do update set
        stirred=excluded.stirred,still=excluded.still,time_at=excluded.time_at
      where previous.student=excluded.student returning * into submission;
    elsif action = 'save_time' then
      cup := data->>'cup';
      centiseconds := (data->>'centiseconds')::integer;
      run_id := (data->>'run')::uuid;
      started_ms := (data->>'startedMs')::bigint;
      recorded_ms := (data->>'recordedMs')::bigint;
      if coalesce(cup,'') not in ('A','B')
         or coalesce(centiseconds,0) not between 1 and 360000
         or run_id is null
         or coalesce(started_ms,0) not between 1 and 9999999999999
         or coalesce(recorded_ms,0) not between started_ms and 9999999999999 then
        return jsonb_build_object('error','times');
      end if;
      insert into sugar_cube_lab.entries as previous (
        device,student,still,stirred,time_at,timing_round,timing_started_ms,still_recorded_ms,stirred_recorded_ms
      ) values (
        device_key,pupil,
        case when cup='A' then centiseconds end,case when cup='B' then centiseconds end,now(),run_id,started_ms,
        case when cup='A' then recorded_ms end,case when cup='B' then recorded_ms end
      )
      on conflict (device) do update set
        timing_round=excluded.timing_round,timing_started_ms=excluded.timing_started_ms,time_at=excluded.time_at,
        still=case when cup='A' then excluded.still when previous.timing_round=run_id then previous.still end,
        stirred=case when cup='B' then excluded.stirred when previous.timing_round=run_id then previous.stirred end,
        still_recorded_ms=case when cup='A' then recorded_ms when previous.timing_round=run_id then previous.still_recorded_ms end,
        stirred_recorded_ms=case when cup='B' then recorded_ms when previous.timing_round=run_id then previous.stirred_recorded_ms end
      where previous.student=excluded.student and (
        previous.timing_started_ms is null
        or previous.timing_started_ms < started_ms
        or (previous.timing_started_ms=started_ms and previous.timing_round=run_id and
            recorded_ms >= coalesce(case when cup='A' then previous.still_recorded_ms else previous.stirred_recorded_ms end,0))
      )
      returning * into submission;
      if submission.id is null and exists (
        select 1 from sugar_cube_lab.entries e where e.device=device_key and e.student=pupil
      ) then return jsonb_build_object('error','stale'); end if;
    elsif action = 'save_inquiry' then
      select * into config from sugar_cube_lab.settings for share;
      if not config.open then return jsonb_build_object('error','locked'); end if;
      report := data->'inquiry';
      if jsonb_typeof(report) is distinct from 'object'
         or coalesce(report->>'prediction','') not in ('hot','cold','same')
         or coalesce(report->>'volume','') not in ('50','100')
         or coalesce(report->>'hotCup','') not in ('A','B')
         or coalesce(report->>'conclusion','') <> 'hot' then
        return jsonb_build_object('error','inquiry');
      end if;
      report := jsonb_build_object(
        'prediction', report->>'prediction',
        'volume', (report->>'volume')::integer,
        'hotCup', report->>'hotCup',
        'conclusion', 'hot',
        'hotCs', case when report->>'volume'='50' then 650 else 720 end,
        'coldCs', case when report->>'volume'='50' then 1250 else 1400 end,
        'submittedAt', now()
      );
      insert into sugar_cube_lab.entries as previous (device,student,inquiry)
        values (device_key,pupil,report)
      on conflict (device) do update set inquiry=excluded.inquiry
      where previous.student=excluded.student returning * into submission;
    else
      select * into config from sugar_cube_lab.settings for share;
      if not config.open then return jsonb_build_object('error','locked'); end if;
      if length(coalesce(data->>'photo','')) not between 32 and 1600000
         or (data->>'photo') !~ '^[A-Za-z0-9+/]+={0,2}$' then
        return jsonb_build_object('error','photo');
      end if;
      image_bytes := decode(data->>'photo','base64');
      if substring(image_bytes from 1 for 3) <> decode('ffd8ff','hex')
         or substring(image_bytes from octet_length(image_bytes)-1) <> decode('ffd9','hex') then
        return jsonb_build_object('error','photo');
      end if;
      insert into sugar_cube_lab.entries as previous (device,student,photo,photo_at)
        values (device_key,pupil,image_bytes,now())
      on conflict (device) do update set photo=excluded.photo,photo_at=excluded.photo_at
      where previous.student=excluded.student returning * into submission;
    end if;
    if submission.id is null then return jsonb_build_object('error','student'); end if;
    return jsonb_build_object('ok',true,'photoAt',submission.photo_at);
  end if;

  if action = 'login' then
    password := coalesce(data->>'password','');
    if octet_length(password) not between 1 and 72 then return jsonb_build_object('error','password'); end if;
    update sugar_cube_lab.settings
      set failed_logins=case when window_at<now()-interval '5 minutes' then 1 else least(failed_logins+1,13) end,
          window_at=case when window_at<now()-interval '5 minutes' then now() else window_at end
      where id returning * into config;
    if config.failed_logins>12 then return jsonb_build_object('error','rate'); end if;
    if extensions.crypt(password,config.password_hash)<>config.password_hash then
      return jsonb_build_object('error','password');
    end if;
    update sugar_cube_lab.settings set failed_logins=0 where id;
    delete from sugar_cube_lab.sessions where expires_at<=now();
    token := encode(extensions.gen_random_bytes(32),'hex');
    insert into sugar_cube_lab.sessions values (extensions.digest(token,'sha256'),now()+interval '12 hours');
    return jsonb_build_object('token',token);
  end if;

  token := coalesce(data->>'token','');
  if token !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','teacher'); end if;
  token_digest := extensions.digest(token,'sha256');
  if not exists (select 1 from sugar_cube_lab.sessions where token_hash=token_digest and expires_at>now()) then
    return jsonb_build_object('error','teacher');
  end if;

  if action = 'logout' then
    delete from sugar_cube_lab.sessions where token_hash=token_digest;
    return jsonb_build_object('ok',true);
  elsif action = 'reset_records' then
    reset_target := (data->>'student')::integer;
    group_target := (data->>'group')::integer;
    if group_target is not null then
      if reset_target is not null or group_target not between 1 and 7 then
        return jsonb_build_object('error','group');
      end if;
      if (data->>'confirm') is distinct from 'RESET_GROUP' then
        return jsonb_build_object('error','confirmation');
      end if;
      return sugar_cube_lab.reset_records_in_scope(null, group_target);
    end if;
    if (data->>'confirm') is distinct from (case when reset_target is null then 'RESET_ALL' else 'RESET_STUDENT' end) then
      return jsonb_build_object('error','confirmation');
    end if;
    return sugar_cube_lab.reset_student_records(reset_target);
  elsif action = 'gate' then
    if jsonb_typeof(data->'open') is distinct from 'boolean' then return jsonb_build_object('error','invalid'); end if;
    update sugar_cube_lab.settings set open=(data->>'open')::boolean where id returning * into config;
    return jsonb_build_object('open',config.open);
  elsif action = 'list' then
    return jsonb_build_object(
      'open',config.open,
      'rows',coalesce((
        select jsonb_agg(jsonb_build_object('id',id,'student',student,'stirred',stirred,'still',still,
          'timeAt',time_at,'photoAt',photo_at,'inquiry',inquiry)
          order by student,greatest(time_at,photo_at,(inquiry->>'submittedAt')::timestamptz) desc)
        from sugar_cube_lab.entries
      ),'[]'::jsonb)
    );
  elsif action = 'photo' then
    select * into submission from sugar_cube_lab.entries where id=(data->>'id')::bigint;
    if submission.photo is null then return jsonb_build_object('error','photo'); end if;
    return jsonb_build_object('photo',translate(encode(submission.photo,'base64'),E'\n\r',''));
  end if;

  return jsonb_build_object('error','invalid');
exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value then
  return jsonb_build_object('error','invalid');
end;
$function$;
