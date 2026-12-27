-- A lost race that answers, instead of one that never comes back.
--
-- `append_events` told the caller "somebody wrote first" with errcode 40001.
-- That is Postgres' own code for a serialization failure, and PostgREST acts on
-- it: it runs the whole call again, at once and without limit, because for a
-- real serialization failure that is the right thing to do. Here it never is.
-- The expected version travels *in the request*, so every retry carries the same
-- stale number and loses the same way.
--
-- So a conflict was never reported. The caller waited sixty seconds for the
-- gateway to give up ("The upstream server is timing out"), `executeCommand`
-- never got to reload and decide again, and the retry kept going after the
-- caller had left - around a thousand failed transactions a second, holding one
-- pooled connection each, until PostgREST was restarted. Two were found running
-- on production on 2026-12-21, from two block edits that had collided.
--
-- 23505 is what the unique constraint on (stream_id, version) raises when two
-- writers pass the check at the same moment. It says the same thing - that
-- version is taken - PostgREST answers it with a 409, and the application
-- already treats it as a lost race. So this can be applied before or after the
-- application is deployed.
--
-- Applying it also ends the calls that are already looping: their next retry
-- runs this version of the function.
--
-- Nothing but the errcode differs from 20260725150000.

create or replace function public.append_events(
  p_tenant_id        uuid,
  p_stream_id        uuid,
  p_stream_type      text,
  p_expected_version integer,
  p_events           jsonb
)
returns setof public.events
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_actual_version integer;
  v_stream_tenant  uuid;
  v_event          jsonb;
  v_version        integer;
begin
  if (select auth.uid()) is null and (select auth.role()) <> 'service_role' then
    raise exception 'append_events: not authenticated'
      using errcode = '42501';
  end if;

  if jsonb_typeof(p_events) <> 'array' then
    raise exception 'append_events: p_events must be a JSON array, got %',
      coalesce(jsonb_typeof(p_events), 'null')
      using errcode = '22023';
  end if;

  if jsonb_array_length(p_events) = 0 then
    return;
  end if;

  v_stream_tenant := public.stream_tenant(p_stream_id);

  if v_stream_tenant is not null and v_stream_tenant <> p_tenant_id then
    raise exception
      'append_events: stream % belongs to another tenant', p_stream_id
      using errcode = '42501';
  end if;

  select coalesce(max(version), 0)
    into v_actual_version
    from public.events
   where stream_id = p_stream_id;

  if v_actual_version <> p_expected_version then
    raise exception
      'append_events: concurrency conflict on stream % (expected version %, actual %)',
      p_stream_id, p_expected_version, v_actual_version
      using errcode = '23505';
  end if;

  v_version := v_actual_version;

  for v_event in select * from jsonb_array_elements(p_events)
  loop
    v_version := v_version + 1;

    return query
      insert into public.events (
        tenant_id, stream_id, stream_type, version, type, data, metadata, actor_id
      )
      values (
        p_tenant_id,
        p_stream_id,
        p_stream_type,
        v_version,
        v_event ->> 'type',
        coalesce(v_event -> 'data', '{}'::jsonb),
        coalesce(v_event -> 'metadata', '{}'::jsonb),
        (select auth.uid())
      )
      returning *;
  end loop;
end;
$$;
