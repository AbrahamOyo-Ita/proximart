-- Qualify the invitation uniqueness target; the table-return column has the same name.
create or replace function public.match_professionals(p_request_id uuid)
returns table(professional_id uuid, score numeric, distance_km numeric, is_new_provider boolean)
language plpgsql security definer set search_path='' as $$
declare v_request public.service_requests%rowtype; v_point extensions.geography(Point,4326);
  v_weights jsonb; v_match record; v_invitation uuid; v_selected integer:=0;
begin
  select * into v_request from public.service_requests where id=p_request_id for update;
  if not found then raise exception 'request not found' using errcode='P0002'; end if;
  if auth.uid()<>v_request.customer_id and auth.role()<>'service_role' and session_user<>'postgres' then
    raise exception 'request owner or service role required' using errcode='42501'; end if;
  if v_request.status not in ('open','quoted') or v_request.expires_at<=now() then
    raise exception 'request not open' using errcode='22023'; end if;
  select rp.point into v_point from public.request_private rp where rp.request_id=p_request_id;
  if v_point is null then raise exception 'request location missing' using errcode='22023'; end if;
  select c.value into v_weights from public.app_config c where c.key='service_match_weights';
  if v_weights is null or jsonb_typeof(v_weights)<>'object' or
    jsonb_typeof(v_weights->'relevance') is distinct from 'number' or
    jsonb_typeof(v_weights->'integrity') is distinct from 'number' or
    jsonb_typeof(v_weights->'distance') is distinct from 'number' or
    jsonb_typeof(v_weights->'availability') is distinct from 'number' or
    jsonb_typeof(v_weights->'price') is distinct from 'number' or
    jsonb_typeof(v_weights->'response') is distinct from 'number' then
    v_weights:='{"relevance":30,"integrity":20,"distance":20,"availability":10,"price":10,"response":10}'::jsonb;
  end if;
  if (v_weights->>'relevance')::numeric+(v_weights->>'integrity')::numeric+
     (v_weights->>'distance')::numeric+(v_weights->>'availability')::numeric+
     (v_weights->>'price')::numeric+(v_weights->>'response')::numeric<>100 or
     (v_weights->>'relevance')::numeric<0 or (v_weights->>'integrity')::numeric<0 or
     (v_weights->>'distance')::numeric<0 or (v_weights->>'availability')::numeric<0 or
     (v_weights->>'price')::numeric<0 or (v_weights->>'response')::numeric<0 then
    raise exception 'invalid service match weights' using errcode='22023'; end if;
  for v_match in
    with candidates as (
      select p.id, p.owner_id, p.created_at,
        (p.completed_jobs<5 and p.created_at>now()-interval '60 days') as is_new,
        d.rounded_distance_km,
        round((
          (v_weights->>'relevance')::numeric *
            (0.75+least(0.25,pg_catalog.ts_rank_cd(p.search_vector,
              pg_catalog.plainto_tsquery('english',v_request.description))::numeric)) +
          (v_weights->>'integrity')::numeric * p.integrity_score/100.0 +
          (v_weights->>'distance')::numeric *
            greatest(0,1-d.rounded_distance_km/p.service_radius_km) +
          (v_weights->>'availability')::numeric *
            case when exists(select 1 from public.availability_rules ar where ar.professional_id=p.id and
              (v_request.time_window is null or
               (ar.weekday=extract(dow from (lower(v_request.time_window) at time zone ar.timezone))::smallint
                and ar.start_local<=((lower(v_request.time_window) at time zone ar.timezone)::time)
                and ar.end_local>=((upper(v_request.time_window) at time zone ar.timezone)::time))))
              then 1 else 0 end +
          (v_weights->>'price')::numeric *
            case when v_request.budget_max_kobo=0 or p.starting_price_kobo<=v_request.budget_max_kobo
              then 1 else 0 end +
          (v_weights->>'response')::numeric *
            case when p.median_response_minutes is null then 0.5
              else greatest(0,1-least(p.median_response_minutes,1440)/1440.0) end
        )::numeric,2) as rank_score
      from public.professional_profiles p
      join public.professional_private priv on priv.professional_id=p.id and priv.base_point is not null
      join public.professional_categories pc on pc.professional_id=p.id and pc.category_id=v_request.category_id
      cross join lateral (select (round(extensions.st_distance(priv.base_point,v_point)/500.0)*0.5)::numeric
        as rounded_distance_km) d
      where p.status='active' and p.deleted_at is null and p.owner_id<>v_request.customer_id
        and d.rounded_distance_km<=p.service_radius_km
        and not app_private.is_blocked(p.owner_id,v_request.customer_id)
        and not exists(select 1 from public.availability_exceptions ae
          where ae.professional_id=p.id and not ae.available and v_request.time_window is not null
            and ae.slot && v_request.time_window)
    ),
    new_slots as (
      select * from candidates where is_new order by rank_score desc,id limit 2
    ),
    remaining as (
      select * from candidates c where not exists(select 1 from new_slots n where n.id=c.id)
      order by rank_score desc,id limit greatest(0,10-(select count(*) from new_slots))
    ),
    selected as (select * from new_slots union all select * from remaining)
    select id,owner_id,is_new,rounded_distance_km,rank_score from selected
    order by rank_score desc,id
  loop
    v_invitation:=null;
    insert into public.request_invitations(request_id,professional_id,notified_at)
    values(p_request_id,v_match.id,now()) on conflict on constraint request_invitations_request_id_professional_id_key do nothing
    returning id into v_invitation;
    if v_invitation is not null then
      perform app_private.enqueue_service_notice(v_match.owner_id,'request.invited',p_request_id);
    end if;
    professional_id:=v_match.id;
    score:=v_match.rank_score;
    distance_km:=v_match.rounded_distance_km;
    is_new_provider:=v_match.is_new;
    return next;
    v_selected:=v_selected+1;
  end loop;
end;
$$;
