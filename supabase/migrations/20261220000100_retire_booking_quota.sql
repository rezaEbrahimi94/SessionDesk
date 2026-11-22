create or replace function private.reserve_booking_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.booking_requests values (new.student_id, new.request_id);
  return new;
end;
$$;
drop table private.booking_quota;
