-- ออเดอร์ขายปลีกผ่านเว็บ — ไม่ต้องล็อกอิน · ไม่มีราคาในระบบ (ยืนยันราคา/ค่าส่งทาง LINE OA)
-- รันซ้ำได้

create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique,
  user_id          uuid references public.profiles on delete set null,  -- มีค่าเมื่อลูกค้าล็อกอินอยู่ตอนสั่ง
  status           text not null default 'new'
                   check (status in ('new','confirmed','paid','shipped','completed','cancelled')),
  ship_name        text not null,
  ship_phone       text not null,
  ship_address     text not null,
  ship_province    text not null,
  ship_postal_code text not null,
  line_id          text,
  note             text,
  tracking_no      text,
  admin_note       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders(created_at desc);

create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders on delete cascade,
  product_id   uuid references public.products on delete set null,
  variant_id   uuid references public.product_variants on delete set null,
  product_name text not null,
  variant_name text,
  quantity     int not null check (quantity > 0)
);
create index if not exists order_items_order_idx on public.order_items(order_id);

do $$ begin
  create trigger orders_touch before update on public.orders
    for each row execute function public.touch_updated_at();
exception when duplicate_object then null; end $$;

-- ───── RLS: อ่าน/แก้ได้เฉพาะแอดมิน · คนทั่วไปสั่งผ่าน submit_order() เท่านั้น ─────
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

drop policy if exists orders_admin on public.orders;
create policy orders_admin on public.orders for all
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
drop policy if exists order_items_admin on public.order_items;
create policy order_items_admin on public.order_items for all
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- ───── สร้างออเดอร์ ─────
-- ชื่อสินค้า/ขนาดดึงจากฐานข้อมูลเอง ไม่เชื่อชื่อที่ส่งมาจากเบราว์เซอร์
-- p_items = [{ "productId": uuid, "variantId": uuid|null, "quantity": int }, ...]
create or replace function public.submit_order(
  p_name text, p_phone text, p_address text, p_province text, p_postal_code text,
  p_line_id text, p_note text, p_items jsonb
) returns table (id uuid, code text)
language plpgsql security definer set search_path = public as $$
declare
  v_phone  text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_postal text := regexp_replace(coalesce(p_postal_code, ''), '\D', '', 'g');
  v_prefix text := 'OD-' || to_char(now() at time zone 'Asia/Bangkok', 'YYMM') || '-';
  v_code   text;
  v_id     uuid;
  v_count  int;
begin
  if length(trim(coalesce(p_name, ''))) = 0 or length(p_name) > 200 then
    raise exception 'กรุณากรอกชื่อผู้รับ';
  end if;
  if length(v_phone) not between 9 and 10 then
    raise exception 'เบอร์โทรไม่ถูกต้อง';
  end if;
  if length(trim(coalesce(p_address, ''))) < 5 or length(p_address) > 1000 then
    raise exception 'กรุณากรอกที่อยู่จัดส่ง';
  end if;
  if length(trim(coalesce(p_province, ''))) = 0 or length(p_province) > 100 then
    raise exception 'กรุณากรอกจังหวัด';
  end if;
  if length(v_postal) <> 5 then
    raise exception 'รหัสไปรษณีย์ต้องมี 5 หลัก';
  end if;
  if length(coalesce(p_line_id, '')) > 100 or length(coalesce(p_note, '')) > 1000 then
    raise exception 'ข้อความยาวเกินไป';
  end if;
  if jsonb_typeof(p_items) <> 'array' then
    raise exception 'รายการสินค้าไม่ถูกต้อง';
  end if;
  v_count := jsonb_array_length(p_items);
  if v_count = 0 then raise exception 'กรุณาเลือกสินค้าอย่างน้อย 1 รายการ'; end if;
  if v_count > 50 then raise exception 'สินค้าในรายการมากเกินไป'; end if;

  -- กันเลขชนกันเมื่อสั่งพร้อมกัน
  perform pg_advisory_xact_lock(hashtext('impong.order_code'));
  select coalesce(max(substring(o.code from '\d+$')::int), 0) + 1 into v_count
    from public.orders o where o.code like v_prefix || '%';
  v_code := v_prefix || lpad(v_count::text, 4, '0');

  insert into public.orders (code, user_id, ship_name, ship_phone, ship_address, ship_province,
                             ship_postal_code, line_id, note)
  values (v_code,
          (select p.id from public.profiles p where p.id = auth.uid()),
          trim(p_name), v_phone, trim(p_address), trim(p_province), v_postal,
          nullif(trim(coalesce(p_line_id, '')), ''), nullif(trim(coalesce(p_note, '')), ''))
  returning orders.id into v_id;

  insert into public.order_items (order_id, product_id, variant_id, product_name, variant_name, quantity)
  select v_id, pr.id, v.id, pr.name, v.name,
         least(greatest(coalesce((it->>'quantity')::int, 1), 1), 9999)
    from jsonb_array_elements(p_items) it
    join public.products pr
      on pr.id = (it->>'productId')::uuid and pr.is_active
    left join public.product_variants v
      on v.id = nullif(it->>'variantId', '')::uuid and v.product_id = pr.id and v.is_active;

  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'ไม่พบสินค้าที่เลือก กรุณาเลือกสินค้าใหม่อีกครั้ง';
  end if;

  return query select v_id, v_code;
end $$;

revoke all on function public.submit_order(text, text, text, text, text, text, text, jsonb) from public;
grant execute on function public.submit_order(text, text, text, text, text, text, text, jsonb) to anon, authenticated;
