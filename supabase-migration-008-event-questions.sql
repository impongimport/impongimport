-- แบบสอบถามแยกต่อแต่ละงาน — แอดมินแก้คำถามเองได้ในหน้า /admin/booth
-- questions = null แปลว่าใช้ชุดมาตรฐานใน src/lib/booth.ts (งานเก่าทำงานเหมือนเดิม)
-- รูปแบบ: [{ key, label, help?, type: 'single'|'multi', required, options: [text] }]

alter table public.booth_events add column if not exists questions jsonb;

-- นับคำตอบทุกข้อแบบทั่วไป { key: { ตัวเลือก: จำนวน } } ไม่ผูกกับชื่อคีย์ตายตัวอีกต่อไป
create or replace function public.booth_count_answers(p_event uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(k, counts), '{}'::jsonb)
  from (
    select k, jsonb_object_agg(val, n) as counts
    from (
      select kv.key as k, v.val, count(*) as n
      from public.booth_entries be
      cross join lateral jsonb_each(be.answers) as kv
      cross join lateral jsonb_array_elements_text(
        case when jsonb_typeof(kv.value) = 'array' then kv.value
             else jsonb_build_array(kv.value) end
      ) as v(val)
      where be.event_id = p_event and coalesce(v.val, '') <> ''
      group by 1, 2
    ) t
    group by k
  ) t2;
$$;

create or replace function public.booth_stats(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_event public.booth_events;
begin
  select * into v_event from public.booth_events where slug = p_slug;
  if not found then return null; end if;

  return jsonb_build_object(
    'name',  v_event.name,
    'venue', v_event.venue,
    'questions', v_event.questions,
    'answers',   public.booth_count_answers(v_event.id),
    'total', (select count(*) from public.booth_entries where event_id = v_event.id),
    'confirmed', (select count(*) from public.booth_entries
                  where event_id = v_event.id and confirmed_at is not null),
    'orgs',  (select count(distinct org_name) from public.booth_entries where event_id = v_event.id),
    'prizes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'quantity', p.quantity, 'image_url', p.image_url,
        'awarded', (select count(*) from public.booth_entries e where e.prize_id = p.id)
      ) order by p.sort_order, p.created_at), '[]'::jsonb)
      from public.booth_prizes p where p.event_id = v_event.id
    ),
    'winners', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'ticket', e.ticket_code, 'org', e.org_name,
        'prize', p.name, 'prize_image_url', p.image_url
      ) order by e.won_at desc), '[]'::jsonb)
      from public.booth_entries e
      left join public.booth_prizes p on p.id = e.prize_id
      where e.event_id = v_event.id and e.is_winner
    )
  );
end $$;

grant execute on function public.booth_stats(text) to anon, authenticated;
