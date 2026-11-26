-- 44: "Allow multiple entries" for a terminal form node.
-- Run AFTER 36 (registration_slots) and 37. Idempotent and non-destructive; safe to re-run.
--
-- Background: registration_slots has unique indexes that make "one person, one
-- registration per terminal node" (and "one segment per group") race-free. That is
-- right for events, but wrong for open-ended submissions such as a magazine's
-- "send us your articles / poems / photos", where one person legitimately finishes
-- the SAME terminal form many times.
--
-- An admin ticks "Allow multiple entries" on the terminal node (stored as
-- form_nodes.behavior.allow_multiple_entries). The submit route then calls
-- complete_registration(..., p_allow_multiple => true), which stores that
-- registration's slots with allow_multiple = true. Those rows are EXEMPT from both
-- unique indexes (the indexes become partial: WHERE NOT allow_multiple) but are still
-- written, so identity look-ups (claimRegistrations, dashboards) keep working.
--
-- Existing rows get allow_multiple = false, so nothing about current events changes.

alter table registration_slots
  add column if not exists allow_multiple boolean not null default false;

-- Rebuild the two unique indexes as partial indexes that ignore multi-entry slots.
drop index if exists registration_slots_one_per_terminal;
create unique index registration_slots_one_per_terminal
  on registration_slots (activity_session_id, terminal_node_id, identity_kind, identity_value)
  where not allow_multiple;

drop index if exists registration_slots_one_per_group;
create unique index registration_slots_one_per_group
  on registration_slots (activity_session_id, group_key, identity_kind, identity_value)
  where group_key is not null and not allow_multiple;

-- Replace complete_registration with a version that takes p_allow_multiple.
-- The old 5-argument signature is dropped first: leaving both would make PostgREST
-- RPC calls ambiguous (PGRST203). The new parameter has a default, so callers that
-- still send 5 arguments (older deploys, the CSV import route) keep working.
drop function if exists complete_registration(uuid, uuid, uuid, text, jsonb);

create or replace function complete_registration(
  p_registration_id uuid,
  p_session_id      uuid,
  p_terminal_id     uuid,
  p_group_key       text,
  p_identities      jsonb,
  p_allow_multiple  boolean default false
) returns jsonb
language plpgsql
as $$
declare
  ident jsonb;
  c record;
begin
  begin
    delete from registration_slots where registration_id = p_registration_id;
    for ident in select * from jsonb_array_elements(coalesce(p_identities, '[]'::jsonb)) loop
      insert into registration_slots
        (registration_id, activity_session_id, terminal_node_id, group_key,
         identity_kind, identity_value, role, allow_multiple)
      values
        (p_registration_id, p_session_id, p_terminal_id, p_group_key,
         ident->>'kind', ident->>'value', coalesce(ident->>'role', 'team_member'),
         coalesce(p_allow_multiple, false));
    end loop;
  exception when unique_violation then
    select s.* into c
      from registration_slots s
     where s.activity_session_id = p_session_id
       and s.registration_id <> p_registration_id
       and not s.allow_multiple
       and (s.terminal_node_id = p_terminal_id
            or (p_group_key is not null and s.group_key = p_group_key))
       and exists (select 1 from jsonb_array_elements(coalesce(p_identities, '[]'::jsonb)) i
                    where i->>'kind' = s.identity_kind and i->>'value' = s.identity_value)
     limit 1;
    if c.id is null then
      return jsonb_build_object('ok', false, 'conflict', jsonb_build_object('self', true));
    end if;
    return jsonb_build_object('ok', false, 'conflict', jsonb_build_object(
      'registration_id', c.registration_id,
      'terminal_node_id', c.terminal_node_id,
      'group_key', c.group_key,
      'kind', c.identity_kind,
      'value', c.identity_value,
      'role', c.role,
      'same_terminal', c.terminal_node_id = p_terminal_id));
  end;

  update activity_registrations
     set completed_at = coalesce(completed_at, now()),
         terminal_node_id = p_terminal_id
   where id = p_registration_id;
  return jsonb_build_object('ok', true);
end;
$$;
