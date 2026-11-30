-- Which books do people want guides for? Run in Supabase: SQL Editor -> New query -> Run.
select title, author, count(*) as requests, min(created_at)::date as first_requested
from public.book_requests
group by title_key, title, author
order by requests desc, first_requested;
