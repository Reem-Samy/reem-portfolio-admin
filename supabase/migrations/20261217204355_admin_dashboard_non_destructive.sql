alter table public.projects
  add column managed_by uuid references public.admin_profiles(id) on delete set null,
  add column updated_by uuid references public.admin_profiles(id) on delete set null;
create index projects_managed_by_idx on public.projects(managed_by);
create index projects_updated_by_idx on public.projects(updated_by);

alter table public.projects disable trigger trg_projects_updated_at;
update public.projects set managed_by = (
  select a.id from public.admin_profiles a join auth.users u on u.id = a.id
  order by u.last_sign_in_at desc nulls last limit 1);
alter table public.projects enable trigger trg_projects_updated_at;

alter table public.projects add constraint projects_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

create function public.set_project_owner() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' and new.managed_by is null then new.managed_by := auth.uid(); end if;
    new.updated_by := auth.uid();
  end if;
  return new;
end $$;
create trigger trg_projects_owner before insert or update on public.projects
for each row execute function public.set_project_owner();

create table public.admin_activity (
  id bigint generated always as identity primary key,
  admin_id uuid references public.admin_profiles(id) on delete set null,
  action text not null check (action in ('created','updated','deleted')),
  entity text not null,
  entity_id text,
  label text,
  created_at timestamptz not null default now()
);
create index admin_activity_created_idx on public.admin_activity(created_at desc);
create index admin_activity_admin_idx on public.admin_activity(admin_id);
alter table public.admin_activity enable row level security;
revoke all on public.admin_activity from anon, authenticated;
grant select on public.admin_activity to authenticated;
create policy "Admins read activity" on public.admin_activity for select to authenticated using ((select public.is_admin()));

create function public.log_admin_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare j jsonb; o jsonb; v_id text; v_label text;
begin
  if not public.is_admin() then return null; end if;
  if tg_op = 'DELETE' then j := to_jsonb(old); else j := to_jsonb(new); end if;
  if tg_op = 'UPDATE' then
    o := to_jsonb(old);
    if (j - '{sort_order,step_number,updated_at,updated_by}'::text[]) = (o - '{sort_order,step_number,updated_at,updated_by}'::text[]) then return null; end if;
  end if;
  v_id := coalesce(j->>'id', j->>'category_id', j->>'tool_id', j->>'image_id', j->>'message_id');
  if tg_table_name = 'contact_messages' then
    v_label := 'Message #' || v_id || case when tg_op = 'UPDATE' then ' marked ' || (j->>'status') else '' end;
  elsif tg_table_name = 'project_case_studies' then
    select p.title into v_label from public.projects p where p.id = (j->>'project_id')::bigint;
  else
    v_label := coalesce(j->>'title', j->>'name', j->>'question', j->>'platform', j->>'full_name', j->>'page_key', j->>'alt_text');
  end if;
  insert into public.admin_activity(admin_id, action, entity, entity_id, label)
  values (auth.uid(), case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end, tg_table_name, v_id, left(v_label, 200));
  return null;
end $$;
revoke execute on function public.log_admin_activity() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['projects','categories','tools','project_case_studies','skills','services','process_steps','timeline_entries','certifications','site_profile','social_links','site_content','faq_categories','faqs'] loop
    execute format('create trigger trg_%s_activity after insert or update or delete on public.%I for each row execute function public.log_admin_activity()', t, t);
  end loop;
end $$;
create trigger trg_contact_messages_activity after update or delete on public.contact_messages
for each row execute function public.log_admin_activity();

create policy "Admins read admin profiles" on public.admin_profiles for select to authenticated using ((select public.is_admin()));
create policy "Admins update own profile" on public.admin_profiles for update to authenticated
using (id = (select auth.uid()) and (select public.is_admin())) with check (id = (select auth.uid()));

alter table public.social_links add column is_visible boolean not null default true;
alter policy "Public read social links" on public.social_links using (is_visible);

alter table public.tools add column description text;

alter table public.skills
  add column section text not null default 'core' check (section in ('core','soft')),
  add column page_title text,
  add column summary text,
  add column art_key text,
  add column page_items jsonb,
  add column show_on_about boolean not null default true,
  add column show_on_page boolean not null default false,
  add column page_order integer not null default 0;
alter table public.skill_tools add column is_primary boolean not null default true;

alter table public.timeline_entries
  add column show_on_about boolean not null default true,
  add column show_on_resume boolean not null default false,
  add column period_label text,
  add column marker text,
  add column resume_title text,
  add column resume_organization text,
  add column resume_period_label text;

alter table public.certifications add column logo_key text;

alter table public.process_steps
  add column section text not null default 'overview' check (section in ('overview','services')),
  add column tags jsonb not null default '[]'::jsonb,
  add column icon_path text;

alter table public.project_case_studies add column edited_fields text[] not null default '{}';
create function public.track_case_study_edits() returns trigger
language plpgsql set search_path = '' as $$
declare f text; n jsonb := to_jsonb(new); o jsonb;
begin
  if tg_op = 'UPDATE' then o := to_jsonb(old); new.edited_fields := old.edited_fields; else o := '{}'::jsonb; new.edited_fields := '{}'; end if;
  foreach f in array array['problem','research','goals','personas','user_flow','wireframes','visual_identity','final_design','learnings'] loop
    if (n->>f) is distinct from (o->>f) and not (f = any(new.edited_fields)) then
      new.edited_fields := array_append(new.edited_fields, f);
    end if;
  end loop;
  return new;
end $$;
create trigger trg_case_study_edits before insert or update on public.project_case_studies
for each row execute function public.track_case_study_edits();

create function public.assert_admin() returns void
language plpgsql set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only administrators can do this.' using errcode = '42501'; end if;
end $$;

create function public.save_project(p_id bigint, p_project jsonb, p_tool_ids bigint[], p_images jsonb, p_remove_image_ids bigint[])
returns bigint language plpgsql security invoker set search_path = '' as $$
declare r public.projects; v_id bigint; item jsonb; pos bigint;
begin
  perform public.assert_admin();
  r := jsonb_populate_record(null::public.projects, p_project);
  if p_id is null then
    insert into public.projects (title, slug, category_id, short_description, description, project_type, objectives, target_audience, project_role, contributions, outcomes, deliverables, project_date, duration, thumbnail_url, image, live_url, behance_url, github_url, status, is_featured, sort_order)
    values (r.title, r.slug, r.category_id, r.short_description, r.description, r.project_type, r.objectives, r.target_audience, r.project_role, r.contributions, r.outcomes, r.deliverables, r.project_date, r.duration, r.thumbnail_url, r.image, r.live_url, r.behance_url, r.github_url, coalesce(r.status,'Draft'), coalesce(r.is_featured,false), coalesce(r.sort_order,0))
    returning id into v_id;
  else
    update public.projects set title=r.title, slug=r.slug, category_id=r.category_id, short_description=r.short_description, description=r.description, project_type=r.project_type, objectives=r.objectives, target_audience=r.target_audience, project_role=r.project_role, contributions=r.contributions, outcomes=r.outcomes, deliverables=r.deliverables, project_date=r.project_date, duration=r.duration, thumbnail_url=r.thumbnail_url, image=r.image, live_url=r.live_url, behance_url=r.behance_url, github_url=r.github_url, status=r.status, is_featured=r.is_featured, sort_order=r.sort_order
    where id = p_id returning id into v_id;
    if v_id is null then raise exception 'This project no longer exists.' using errcode = 'P0002'; end if;
  end if;

  delete from public.project_tools where project_id = v_id and not (tool_id = any(coalesce(p_tool_ids,'{}')));
  insert into public.project_tools (project_id, tool_id)
  select v_id, t from unnest(coalesce(p_tool_ids,'{}')) t group by t
  on conflict do nothing;

  delete from public.project_images where project_id = v_id and image_id = any(coalesce(p_remove_image_ids,'{}'));
  for item, pos in select value, ordinality from jsonb_array_elements(coalesce(p_images,'[]')) with ordinality loop
    if item->>'image_id' is not null then
      update public.project_images set image_url = item->>'image_url', alt_text = item->>'alt_text', sort_order = pos
      where image_id = (item->>'image_id')::bigint and project_id = v_id;
    else
      insert into public.project_images (project_id, image_url, alt_text, sort_order)
      values (v_id, item->>'image_url', item->>'alt_text', pos);
    end if;
  end loop;
  return v_id;
end $$;

create function public.delete_category(p_id bigint, p_reassign_to bigint default null)
returns void language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  perform public.assert_admin();
  select count(*) into n from public.projects where category_id = p_id;
  if n > 0 then
    if p_reassign_to is null or p_reassign_to = p_id then
      raise exception 'This category still has % project(s). Move them to another category first.', n using errcode = '23503';
    end if;
    update public.projects set category_id = p_reassign_to where category_id = p_id;
  end if;
  delete from public.categories where category_id = p_id;
end $$;

create function public.delete_tool(p_id bigint, p_unlink boolean default false)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform public.assert_admin();
  if p_unlink then delete from public.project_tools where tool_id = p_id; end if;
  delete from public.tools where tool_id = p_id;
end $$;

create function public.set_tool_projects(p_tool_id bigint, p_project_ids bigint[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform public.assert_admin();
  delete from public.project_tools where tool_id = p_tool_id and not (project_id = any(coalesce(p_project_ids,'{}')));
  insert into public.project_tools (project_id, tool_id)
  select p, p_tool_id from unnest(coalesce(p_project_ids,'{}')) p group by p
  on conflict do nothing;
end $$;

create function public.save_skill(p_id bigint, p_skill jsonb, p_primary bigint[], p_secondary bigint[])
returns bigint language plpgsql security invoker set search_path = '' as $$
declare r public.skills; v_id bigint;
begin
  perform public.assert_admin();
  r := jsonb_populate_record(null::public.skills, p_skill);
  if p_id is null then
    insert into public.skills (name, description, section, page_title, summary, art_key, page_items, show_on_about, show_on_page, sort_order, page_order)
    values (r.name, r.description, coalesce(r.section,'core'), r.page_title, r.summary, r.art_key, r.page_items, coalesce(r.show_on_about,true), coalesce(r.show_on_page,false), coalesce(r.sort_order,0), coalesce(r.page_order,0))
    returning id into v_id;
  else
    update public.skills set name=r.name, description=r.description, section=r.section, page_title=r.page_title, summary=r.summary, art_key=r.art_key, page_items=r.page_items, show_on_about=r.show_on_about, show_on_page=r.show_on_page, sort_order=r.sort_order, page_order=r.page_order
    where id = p_id returning id into v_id;
    if v_id is null then raise exception 'This skill no longer exists.' using errcode = 'P0002'; end if;
  end if;
  delete from public.skill_tools where skill_id = v_id and not (tool_id = any(coalesce(p_primary,'{}') || coalesce(p_secondary,'{}')));
  insert into public.skill_tools (skill_id, tool_id, is_primary)
  select v_id, t, t = any(coalesce(p_primary,'{}'))
  from unnest(coalesce(p_primary,'{}') || coalesce(p_secondary,'{}')) t group by t
  on conflict (skill_id, tool_id) do update set is_primary = excluded.is_primary;
  return v_id;
end $$;

create function public.reorder_rows(p_table text, p_ids bigint[])
returns void language plpgsql security invoker set search_path = '' as $$
declare key_col text; base integer;
begin
  perform public.assert_admin();
  if p_table not in ('projects','categories','tools','skills','services','process_steps','timeline_entries','certifications','social_links','faq_categories','faqs') then
    raise exception 'This list cannot be reordered.';
  end if;
  if p_table = 'process_steps' then
    select min(step_number) into base from public.process_steps where id = any(p_ids);
    update public.process_steps set step_number = step_number + 10000 where id = any(p_ids);
    update public.process_steps t set step_number = base + o.n - 1 from unnest(p_ids) with ordinality as o(id, n) where t.id = o.id;
    return;
  end if;
  key_col := case p_table when 'categories' then 'category_id' when 'tools' then 'tool_id' else 'id' end;
  execute format('update public.%I t set sort_order = o.n from unnest($1) with ordinality as o(id, n) where t.%I = o.id', p_table, key_col) using p_ids;
end $$;

do $$
declare f text;
begin
  foreach f in array array['assert_admin()','save_project(bigint,jsonb,bigint[],jsonb,bigint[])','delete_category(bigint,bigint)','delete_tool(bigint,boolean)','set_tool_projects(bigint,bigint[])','save_skill(bigint,jsonb,bigint[],bigint[])','reorder_rows(text,bigint[])'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

update public.tools set description = v.d from (values
 ('figma','Interface design, wireframes and interactive prototypes'),
 ('illustrator','Logos, vector graphics and brand assets'),
 ('photoshop','Image editing, mockups and marketing visuals'),
 ('blender','3D modeling, materials and renders'),
 ('wordpress','Building and managing websites'),
 ('vscode','Writing and organising code'),
 ('html5','Page structure and semantic markup'),
 ('css3','Layout, responsive styles and animation'),
 ('javascript','Interaction and logic'),
 ('react','Component-based interfaces')) v(c,d) where tools.icon_code = v.c;

update public.skills s set page_title = v.pt, summary = v.su, art_key = v.art, page_items = v.items::jsonb, show_on_page = true, page_order = v.po
from (values
 ('UI/UX Design','UI/UX Design','Interfaces that start with the people who use them: research and structure first, then the visual layer.','ui-ux',null,1),
 ('Prototyping','Prototyping & Interaction','Clickable flows that let an idea be tried and tested before a line of code is written.','prototyping',null,2),
 ('Branding','Branding & Visual Identity','Logos and identity systems built on clear construction and one consistent visual voice.','branding',null,3),
 ('Digital Design','Graphic & Digital Design','Posters, social media and marketing pieces that carry a brand out into the world.','graphic',null,4),
 ('Frontend Development','Frontend Development','Approved designs turned into responsive, modern websites with clean code and smooth interactions.','frontend','["HTML","CSS","JavaScript","React.js","Git & GitHub"]',6),
 ('3D Design','3D Design & Motion','3D models, renders and animated visuals, from game assets to models you can explore on the web.','3d','["3D Modeling","3D Animation","3D Visuals","Game Asset Design","Motion Graphics"]',7)
) v(n,pt,su,art,items,po) where s.name = v.n;

insert into public.skills (name, description, section, page_title, summary, art_key, show_on_about, show_on_page, sort_order, page_order)
values ('Web Design','Responsive Layouts, Accessibility, Usability Testing, WordPress Sites','core','Web Design','Responsive layouts designed for every screen size, and tested for usability and accessibility.','web',false,true,8,5);
insert into public.skill_tools (skill_id, tool_id, is_primary)
select s.id, t.tool_id, t.icon_code in ('figma','wordpress') from public.skills s, public.tools t
where s.name = 'Web Design' and t.icon_code in ('figma','wordpress','html5','css3');

insert into public.skills (name, section, summary, art_key, show_on_about, show_on_page, sort_order, page_order) values
 ('Problem Solving','soft','Understanding the problem before designing the answer.','problem-solving',true,true,9,1),
 ('Communication','soft','Clear conversations from the intro call to the handover.','communication',true,true,10,2),
 ('Time Management','soft','Scope, schedule and deliverables agreed before work begins.','time-management',true,true,11,3),
 ('Continuous Learning','soft','New styles, tools and ideas explored with every project.','continuous-learning',true,true,12,4);

update public.timeline_entries t set period_label = v.p, marker = v.m
from (values
 ('Digital Arts & Design Student','2022 - Present','2022'),
 ('Personal Projects','2023 - Present','2023'),
 ('Continuous Learning','Ongoing','Now')
) v(n,p,m) where t.title = v.n;

update public.timeline_entries set show_on_resume = true, resume_title = 'Digital Arts and Design College', resume_organization = 'Egypt University of Informatics (EUI)', resume_period_label = '2023 – Present'
where title = 'Digital Arts & Design Student';

insert into public.timeline_entries (entry_type, title, organization, description, resume_period_label, show_on_about, show_on_resume, is_current, sort_order) values
 ('Experience','UI/UX','Freelance','Designing user-centered interfaces for web and mobile applications.','Aug 2025 – Present',false,true,true,4),
 ('Experience','User Interface Internship','CyShield','1-Month internship focused on interface design, usability, and visual consistency.','Jul 2026 – Aug 2026',false,true,false,5),
 ('Experience','User Experience Internship','CyShield','1-Month internship focused on user needs, behaviors, and research.','Jul 2025 – Aug 2025',false,true,false,6);

update public.certifications set logo_key = case when issuer ilike '%coursera%' then 'coursera' when issuer ilike '%cyshield%' then 'cyshield' end;

insert into public.process_steps (section, step_number, title, description, tags, icon_path) values
 ('services',101,'Intro Call','Discuss the project requirements, target audience, objectives, budget, and timeline.','["Requirements","Goals","Timeline"]','M4 5h16v10.5h-8.5L7 19.5v-4H4Z'),
 ('services',102,'Scope & Quote','Define the project scope, deliverables, schedule, and estimated cost before development begins.','["Scope","Deliverables","Estimate"]','M5.5 3h13v18h-13Z M8.8 9.6l2 2 4.4-4.4 M8.8 14.8h6.4 M8.8 17.6h4'),
 ('services',103,'Design','Create user flows, wireframes, interactive prototypes, and final visual designs in Figma, incorporating feedback.','["Wireframes","Prototypes","Figma"]','M3.5 4h7.5v8h-7.5Z M3.5 14.5h7.5v5.5h-7.5Z M13.5 4h7v16h-7Z'),
 ('services',104,'Build','Translate the approved design into a functional, responsive website, followed by usability, accessibility, and technical testing.','["Responsive","Accessibility","Testing"]','M8.6 7.2 3.8 12l4.8 4.8 M15.4 7.2l4.8 4.8-4.8 4.8'),
 ('services',105,'Launch & Support','Prepare the final deployment, deliver the completed project, and provide appropriate post-launch assistance.','["Deployment","Handover","Support"]','M12 2.5c3 2.4 4.6 5.6 4.6 9.6L14.4 16h-4.8l-2.2-3.9c0-4 1.6-7.2 4.6-9.6Z M10.4 9.4a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0 M9.6 16l-2.4 3.5 M14.4 16l2.4 3.5 M12 17.6v3.9');

insert into public.site_content (page_key, section_key, title, body, sort_order) values
 ('services','intro','Services introduction','From user-centered interfaces to creative branding, web development, and 3D design, I offer a range of digital services that combine creativity and functionality to bring ideas to life.',20),
 ('faq','intro','FAQ introduction','Everything people usually ask before we work together: what I do, how a project runs, and how to get started.',21),
 ('resume','objective','Career objective','A Digital Arts & Design student passionate about UI/UX design, branding, and creating meaningful digital experiences that blend creativity with user needs.',22),
 ('resume','skills','Resume skills (one per line)',E'UI/UX Design\nGraphic Design\nBranding\nMotion Graphics\nUser Research\nPrototyping',23),
 ('resume','marquee','Resume scrolling strip (one per line)',E'UI/UX Design\nWeb Design\nFrontend Development\nBranding\nGraphic Design\nPrototyping\nUser Research\nDigital Design',24);
