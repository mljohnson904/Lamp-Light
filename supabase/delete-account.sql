-- Lets a signed-in person permanently delete their own account.
-- Paste into Supabase: SQL Editor -> New query -> Run (once).
-- Deleting the account also deletes its backup (user_data) and guide requests (they cascade),
-- and removes the person's link from any guide reports.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
