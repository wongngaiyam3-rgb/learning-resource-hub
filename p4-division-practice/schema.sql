-- Division Lab. Install once in the shared teaching project. The app's data lives in a private schema.
create schema p4_division_lab;
revoke all on schema p4_division_lab from public;
grant usage on schema p4_division_lab to anon, authenticated;

create table p4_division_lab.students (
  token uuid primary key,
  school_year integer not null,
  class_code text not null check (class_code in ('4A','4B','4C')),
  student_no integer not null check (student_no between 1 and 25),
  created_at timestamptz not null default clock_timestamp()
);
create table p4_division_lab.runs (
  token uuid primary key,
  student_token uuid not null references p4_division_lab.students(token),
  mode text not null check (mode in ('exact','remainder','speed')),
  seed integer not null check (seed between 0 and 99999),
  started_at timestamptz not null default clock_timestamp(),
  last_correct_at timestamptz,
  finished_at timestamptz,
  solved integer not null default 0 check (solved >= 0),
  last_attempt uuid
);
create index division_runs_student on p4_division_lab.runs(student_token);
create index division_students_roster on p4_division_lab.students(school_year,class_code,student_no);
create table p4_division_lab.teacher_config (
  singleton boolean primary key default true check (singleton),
  password_hash text not null
);
create table p4_division_lab.teacher_tokens (
  token_hash bytea primary key,
  expires_at timestamptz not null
);
create table p4_division_lab.teacher_failures (
  period timestamptz primary key,
  failures integer not null default 0
);

alter table p4_division_lab.students enable row level security;
alter table p4_division_lab.runs enable row level security;
alter table p4_division_lab.teacher_config enable row level security;
alter table p4_division_lab.teacher_tokens enable row level security;
alter table p4_division_lab.teacher_failures enable row level security;
revoke all on all tables in schema p4_division_lab from public, anon, authenticated;

create function p4_division_lab.school_year() returns integer
language sql stable set search_path = ''
as $$ select extract(year from (now() at time zone 'Asia/Hong_Kong') - interval '8 months')::integer $$;

create function p4_division_lab.question(p_mode text, p_seed integer, p_index integer) returns jsonb
language sql immutable set search_path = ''
as $$
  with pool as (
    select n, d, row_number() over (order by n,d) - 1 as pos, count(*) over () as size
    from generate_series(10,99) n cross join generate_series(1,9) d
    where p_mode = 'speed'
       or (d > 1 and p_mode = 'exact' and n % d = 0)
       or (d > 1 and p_mode = 'remainder' and n % d > 0)
  )
  select jsonb_build_object('n',n,'d',d)
  from pool where pos = (p_seed + 1009::bigint * p_index) % size
$$;

create function p4_division_lab.elapsed(p_start timestamptz, p_end timestamptz) returns bigint
language sql immutable set search_path = ''
as $$ select greatest(0, round(extract(epoch from (p_end - p_start)) * 1000)::bigint) $$;

create function p4_division_lab.run_result(p_run p4_division_lab.runs) returns jsonb
language sql volatile set search_path = ''
as $$
  select jsonb_build_object(
    'index', p_run.solved,
    'question',p4_division_lab.question(p_run.mode,p_run.seed,p_run.solved),
    'elapsed',p4_division_lab.elapsed(p_run.started_at,coalesce(p_run.finished_at,clock_timestamp())),
    'scoreTime',p4_division_lab.elapsed(p_run.started_at,p_run.last_correct_at),
    'finished',p_run.finished_at is not null
  )
$$;

create function p4_division_lab.best_results(p_year integer)
returns table(class_code text, student_no integer, solved integer, ms bigint)
language sql stable set search_path = ''
as $$
  select distinct on (s.class_code,s.student_no) s.class_code,s.student_no,r.solved,
    p4_division_lab.elapsed(r.started_at,r.last_correct_at) as ms
  from p4_division_lab.runs r
  join p4_division_lab.students s on s.token=r.student_token
  where s.school_year=p_year and r.mode='speed' and r.finished_at is not null and r.solved>0
  order by s.class_code,s.student_no,r.solved desc,ms asc
$$;

create function p4_division_lab.student_action(p_action text, p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s p4_division_lab.students;
  r p4_division_lab.runs;
  student_key uuid := (p->>'student')::uuid;
  run_key uuid := (p->>'run')::uuid;
  attempt_key uuid;
  mode_name text := p->>'mode';
  class_name text := p->>'class';
  seat_no integer := (p->>'number')::integer;
  q jsonb;
  n integer;
  d integer;
  place integer;
  answer integer;
  remainder integer;
  current_year integer := p4_division_lab.school_year();
begin
  if p_action = 'entry' then
    if student_key is null or class_name is null or class_name not in ('4A','4B','4C')
       or seat_no is null or seat_no not between 1 and 25 then
      return '{"error":"entry"}';
    end if;
    insert into p4_division_lab.students (token,school_year,class_code,student_no)
    values (student_key,current_year,class_name,seat_no) on conflict do nothing;
  end if;

  select * into s from p4_division_lab.students
  where token=student_key and school_year=current_year and created_at > clock_timestamp() - interval '24 hours';
  if not found then return '{"error":"expired"}'; end if;
  if p_action = 'entry' then
    if s.class_code <> class_name or s.student_no <> seat_no then return '{"error":"entry"}'; end if;
    return '{"ok":true}';
  end if;

  if p_action='board' then
    return jsonb_build_object('rows',coalesce((
      select jsonb_agg(to_jsonb(ranks) order by ranks.rank,ranks.student_no)
      from (
        select student_no,solved,ms,rank() over(order by solved desc,ms) as rank
        from p4_division_lab.best_results(current_year) where class_code=s.class_code
      ) ranks
    ),'[]'::jsonb));
  end if;

  if p_action = 'start' then
    if mode_name is null or mode_name not in ('exact','remainder','speed') or run_key is null then
      return '{"error":"mode"}';
    end if;
    insert into p4_division_lab.runs (token,student_token,mode,seed)
    values (run_key,s.token,mode_name,floor(random()*100000)::integer) on conflict do nothing;
  end if;
  select * into r from p4_division_lab.runs
  where token=run_key and student_token=s.token and started_at > clock_timestamp() - interval '8 hours' for update;
  if not found then return '{"error":"run"}'; end if;

  if p_action = 'start' or p_action = 'status' then
    return p4_division_lab.run_result(r);
  end if;

  if p_action = 'finish' and r.mode = 'speed' then
    update p4_division_lab.runs set finished_at=coalesce(finished_at,clock_timestamp())
    where token=r.token returning * into r;
    return p4_division_lab.run_result(r);
  end if;

  if p_action <> 'answer' or r.finished_at is not null then return '{"error":"closed"}'; end if;
  attempt_key := (p->>'attempt')::uuid;
  place := (p->>'index')::integer;
  answer := (p->>'quotient')::integer;
  remainder := (p->>'remainder')::integer;
  if attempt_key is null or place is null or answer is null or remainder is null then return '{"error":"answer"}'; end if;
  if r.last_attempt = attempt_key and place = r.solved - 1 then
    return p4_division_lab.run_result(r) || '{"correct":true}'::jsonb;
  end if;
  if place <> r.solved then return '{"error":"stale"}'; end if;
  q := p4_division_lab.question(r.mode,r.seed,place);
  n := (q->>'n')::integer;
  d := (q->>'d')::integer;
  if answer <> n/d or remainder <> n%d then return '{"correct":false}'; end if;
  update p4_division_lab.runs set solved=solved+1,last_attempt=attempt_key,last_correct_at=clock_timestamp()
  where token=r.token returning * into r;
  return p4_division_lab.run_result(r) || '{"correct":true}'::jsonb;
end
$$;

create function p4_division_lab.teacher_action(p_action text, p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  period_start timestamptz := date_trunc('minute',clock_timestamp());
  password text := p->>'password';
  auth_hash bytea;
  teacher_token text;
  expected_hash text;
  failures_limit integer;
  current_year integer := p4_division_lab.school_year();
begin
  if p_action='login' then
    insert into p4_division_lab.teacher_failures(period) values (period_start) on conflict do nothing;
    select failures into failures_limit from p4_division_lab.teacher_failures where period=period_start for update;
    if failures_limit>=10 then return '{"error":"limit"}'; end if;
    select password_hash into expected_hash from p4_division_lab.teacher_config where singleton;
    if expected_hash is null or password is null or length(password) not between 8 and 72
       or extensions.crypt(password,expected_hash) is distinct from expected_hash then
      update p4_division_lab.teacher_failures set failures=failures+1 where period=period_start;
      delete from p4_division_lab.teacher_failures where period < period_start - interval '5 minutes';
      return '{"error":"password"}';
    end if;
    teacher_token := encode(extensions.gen_random_bytes(32),'hex');
    delete from p4_division_lab.teacher_tokens where expires_at <= clock_timestamp();
    insert into p4_division_lab.teacher_tokens values (extensions.digest(teacher_token,'sha256'),clock_timestamp()+interval '8 hours');
    return jsonb_build_object('token',teacher_token);
  end if;

  if coalesce(p->>'token','') !~ '^[0-9a-f]{64}$' then return '{"error":"teacher"}'; end if;
  auth_hash := extensions.digest(p->>'token','sha256');
  if not exists (select 1 from p4_division_lab.teacher_tokens where token_hash=auth_hash and expires_at>clock_timestamp())
  then return '{"error":"teacher"}'; end if;
  if p_action='logout' then
    delete from p4_division_lab.teacher_tokens where token_hash=auth_hash;
    return '{"ok":true}';
  end if;
  if p_action <> 'report' then return '{"error":"teacher"}'; end if;

  return jsonb_build_object('year',current_year,'rows',coalesce((
    with roster as (
      select class_code, student_no from (values ('4A'),('4B'),('4C')) cl(class_code)
      cross join generate_series(1,25) student_no
    ), activity as (
      select s.class_code,s.student_no,
        sum(r.solved) filter (where r.mode <> 'speed') as practice,
        count(*) filter (where r.mode='speed' and r.finished_at is not null and r.solved>0) as rounds,
        max(r.last_correct_at) as latest
      from p4_division_lab.students s join p4_division_lab.runs r on r.student_token=s.token
      where s.school_year=current_year
      group by s.class_code,s.student_no
    )
    select jsonb_agg(jsonb_build_object('class',roster.class_code,'number',roster.student_no,
      'practice',coalesce(a.practice,0),'rounds',coalesce(a.rounds,0),'best',coalesce(b.solved,0),'ms',b.ms,'latest',a.latest)
      order by roster.class_code,roster.student_no)
    from roster left join activity a using (class_code,student_no)
    left join p4_division_lab.best_results(current_year) b using (class_code,student_no)
  ),'[]'::jsonb));
end
$$;

revoke all on all functions in schema p4_division_lab from public, anon, authenticated;
grant execute on function p4_division_lab.student_action(text,jsonb), p4_division_lab.teacher_action(text,jsonb) to anon, authenticated;

create function public.p4_division_student(p_action text, p jsonb) returns jsonb
language sql security invoker set search_path = ''
as $$ select p4_division_lab.student_action(p_action,p) $$;

create function public.p4_division_teacher(p_action text, p jsonb) returns jsonb
language sql security invoker set search_path = ''
as $$ select p4_division_lab.teacher_action(p_action,p) $$;

revoke all on function public.p4_division_student(text,jsonb), public.p4_division_teacher(text,jsonb) from public, anon, authenticated;
grant execute on function public.p4_division_student(text,jsonb), public.p4_division_teacher(text,jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
