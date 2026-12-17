create schema if not exists backup_20261217;
revoke all on schema backup_20261217 from public, anon, authenticated;
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('create table backup_20261217.%I as table public.%I', t.tablename, t.tablename);
  end loop;
end $$;
