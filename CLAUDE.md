# IMPONG IMPORT — เว็บไซต์บริษัท (notes for Claude)

เว็บไซต์ **บริษัท อิมผ่ง อิมพอร์ต จำกัด** (IMPONG IMPORT CO., LTD.)
ผู้นำเข้าอุปกรณ์การแพทย์แผนจีน (เข็มฝังเข็ม TAIYITCM, เครื่องกระตุ้นไฟฟ้า, ชุดครอบแก้ว)
ขายให้โรงพยาบาล/คลินิก · อีเมลบริษัท `impongimport@gmail.com` · โทร 088-499-3473 · LINE @impong

## Stack / โครงสร้าง

- Next.js 16 (App Router, `src/`, Turbopack) + Tailwind v4 + Supabase (`@supabase/ssr`) + Google OAuth
- **ภาษาไทยอย่างเดียว** (ไม่มี i18n — ถ้าจะเพิ่มอังกฤษให้ดูรูปแบบจากโปรเจค `tstcvm`)
- หน้า public อ่านผ่าน `supabasePublic` (ไม่มี cookie → ISR ได้, `revalidate = 300`)
  หน้าที่ต้องรู้ตัวตนใช้ `createClient()` จาก `src/lib/supabase/server.ts`
- หน้าที่ต้องล็อกอิน: `/me`, `/admin` (คุมที่ `src/proxy.ts` — Next 16 ใช้ `proxy.ts` ไม่ใช่ `middleware.ts`)
- dev port **3011** (`.claude/launch.json` → `impong-dev`)

## สีแบรนด์

navy `#1a344b` (ดูดมาจากไฟล์โลโก้) · ขาว · gold `#c8a862` ใช้เป็น accent เท่านั้น (เส้นคั่น `rule-gold`, ไอคอน, ปุ่มรอง)
ฟอนต์: IBM Plex Sans Thai (เนื้อหา) + Poppins (หัวข้อภาษาอังกฤษ, `font-display`)

## ฟีเจอร์หลัก

1. **แคตตาล็อก** `/products` — ไม่แสดงราคา (ตั้งใจ) แสดงแค่สถานะสต็อก `in_stock / low_stock / out_of_stock / preorder`
2. **ตะกร้าขอใบเสนอราคา** — เก็บใน `localStorage` ผ่าน external store ใน `src/components/quote-cart.tsx`
   (ใช้ `useSyncExternalStore` ไม่ใช่ context+effect เพราะ eslint `react-hooks/set-state-in-effect`)
3. **ล็อกอิน Google** → บันทึก **ข้อมูลผู้เสียภาษี** (`billing_profiles`) ครั้งเดียว ใช้ซ้ำทุกคำขอ
   ระบบ **ไม่ออกเอกสาร PDF** — เก็บข้อมูลให้แอดมินไปออกใบกำกับภาษีในระบบบัญชี
4. **คำขอใบเสนอราคา** `quote_requests` + `quote_request_items` · เลขที่ `QR-YYMM-0001` สร้างจาก trigger
5. **แอดมิน** `/admin` — คำขอ / สินค้า / ข่าว / ลูกค้า / งานออกบูธ · อัปโหลดรูปเข้า bucket `media`
6. **งานออกบูธ** `/booth/<slug>` — แบบสอบถาม + จับฉลาก **ไม่ต้องล็อกอิน** เข้าถึงผ่าน QR
   `/booth/<slug>/done` โชว์เลขสิทธิ์ `IMP-0001` · `/booth/<slug>/stats` จอสรุปฉายที่บูธ
   (ผู้โชคดีอยู่บนสุด ขอ wake lock กัน iPad ดับจอ)
   แอดมินสร้างงาน พิมพ์ QR สุ่มผู้โชคดี โหลด CSV และกดเปลี่ยนรายชื่อเป็นคำขอใบเสนอราคาได้ที่ `/admin/booth`
7. **ของรางวัลเป็นชุดหลายระดับ** `booth_prizes` — แต่ละระดับมี `quantity` ของตัวเอง กดสุ่มได้เท่าจำนวนนั้น
   `booth_draw_winner(event, prize)` นับจาก `booth_entries.prize_id` แล้วปัดถ้าเกินโควตา
8. **ออเดอร์ขายปลีก** `/order` (เพิ่ม 2026-12-03) — **ไม่ต้องล็อกอิน ไม่มีราคา ไม่มีระบบจ่ายเงิน**
   ใช้ตะกร้าเดียวกับใบเสนอราคา (`CartTabs` สลับ /order ↔ /quote) · ลูกค้ากรอกที่อยู่จัดส่ง → RPC
   `submit_order()` ออกเลข `OD-YYMM-0001` → หน้าสำเร็จมีปุ่มเปิด LINE OA พร้อมข้อความออเดอร์
   (`line.me/R/oaMessage/%40impong/?<text>` — **ใช้ได้เฉพาะ LINE มือถือ** LINE PC ไม่รองรับ
   จึงมีปุ่มคัดลอกข้อความด้วย) · แอดมินแจ้งยอด/ค่าส่ง/รับโอนในแชท แล้วอัปเดตสถานะ+เลขพัสดุที่ `/admin/orders`

## กฎที่ต้องรักษาไว้

1. **ห้ามใส่ราคาในหน้า public** — โมเดลธุรกิจคือขอใบเสนอราคา ราคาต่อรายโรงพยาบาลไม่เท่ากัน
2. **ข้อมูลผู้เสียภาษีถูก snapshot ลง `quote_requests.billing` ตอนส่งคำขอ** — ลูกค้าแก้โปรไฟล์ทีหลัง
   คำขอเก่าต้องไม่เปลี่ยน
3. **ลูกค้าแก้ `status` / `admin_note` / `code` ของคำขอเองไม่ได้** — trigger `guard_quote_request_changes`
   เขียนค่าเดิมทับให้ (ยกเลิกเองได้อย่างเดียว)
4. `handle_new_user()` ตั้ง `impongimport@gmail.com` เป็น superadmin อัตโนมัติตอนล็อกอินครั้งแรก
5. ไฟล์ `'use server'` export ได้แต่ฟังก์ชัน async — helper ที่ไม่ async อยู่ที่ `src/lib/billing.ts`
6. **รายชื่อจากบูธห้ามเปิดให้คนทั่วไปอ่าน** — RLS ของ `booth_entries` ให้เฉพาะแอดมิน
   คนทั่วไปเขียนผ่าน RPC `submit_booth_entry()` (security definer) เท่านั้น ซึ่งออกเลขสิทธิ์
   กันกรอกซ้ำด้วยเบอร์โทร และผูก `user_id` ให้ถ้าอีเมลตรงกับผู้ใช้ที่มีอยู่
   จอสรุปผลอ่านผ่าน `booth_stats()` ที่คืนเฉพาะตัวเลขรวม ไม่มีข้อมูลส่วนบุคคล
7. **`quote_requests.user_id` เป็น null ได้** — คำขอที่แอดมินสร้างจากรายชื่อบูธยังไม่มีเจ้าของ
   และต้องมี FK ไป `public.profiles` ด้วย (migration 004) ไม่งั้น PostgREST resolve embed
   `profiles(...)` ในหน้า `/admin/quotes/[id]` ไม่ได้ แล้วหน้านั้นจะขึ้น 404 ทุกใบ
8. **ข้อความไทยตัวใหญ่ให้ห่อด้วย `keepWords()`** (`src/lib/text.ts`) — เบราว์เซอร์ตัดบรรทัดไทย
   ตามพจนานุกรม เลยแยก "สถานพยาบาล" เป็น "สถาน"/"พยาบาล" คนละบรรทัด `keepWords` ใส่ U+2060
   คั่นในคำประสม (เพิ่มคำใหม่ได้ใน `COMPOUNDS`) และต้องใส่ `break-words` คู่กันเสมอ ไม่งั้นจอแคบจะล้น
   **คั่นระหว่าง grapheme cluster เท่านั้น** (ใช้ `Intl.Segmenter`) ห้ามคั่นทุก code point —
   สระ/วรรณยุกต์ไทยจะหลุดจากพยัญชนะ แล้ว Safari วาดวงกลมประจุด ◌ แทน (เคยพังมาแล้ว 2026-10-20)
9. **ตาราง `orders` / `order_items` อ่าน-เขียนได้เฉพาะแอดมิน** — คนทั่วไปสร้างผ่าน `submit_order()` เท่านั้น
   ซึ่งดึงชื่อสินค้า/ขนาดจากฐานข้อมูลเอง (ไม่เชื่อชื่อจากเบราว์เซอร์) และตัดสินค้าที่ปิดขายทิ้ง
   ลูกค้าดูออเดอร์ย้อนหลังบนเว็บไม่ได้ (ตั้งใจ — ไม่มีล็อกอิน เปิดให้ค้นด้วยเลขที่จะรั่วที่อยู่)

## ไฟล์สำคัญ

- `supabase-schema.sql` — ตาราง + RLS + trigger + bucket (รันซ้ำได้)
- `supabase-seed.sql` — หมวดหมู่/สินค้า/ขนาดเข็มตามเอกสารบริษัท + ข่าวแรก (รันซ้ำได้)
- `supabase-migration-003-booth.sql` — ตาราง/RPC/RLS ของงานออกบูธ (รันแล้ว 2026-10-19)
- `supabase-migration-004-quote-profile-fk.sql` — FK ที่หน้า `/admin/quotes/[id]` ต้องใช้ (รันแล้ว)
- `supabase-migration-005-prize-image.sql` / `006-prize-tiers.sql` — ของรางวัล (รันแล้ว 2026-10-20)
  006 ย้ายของรางวัลชิ้นเดียวใน `booth_events.prize` / `prize_image_url` ไปเป็นแถวใน `booth_prizes`
  แล้ว **drop สองคอลัมน์นั้นทิ้ง** — ของรางวัลอยู่ที่ `booth_prizes` ที่เดียว
- `supabase-migration-008-event-questions.sql` — คำถามแยกต่องาน `booth_events.questions` (jsonb)
  + `booth_stats()` คืน `answers` แบบทั่วไป `{ key: { ตัวเลือก: จำนวน } }` (รันแล้ว 2026-11-30)
- `supabase-migration-009-orders.sql` — ตาราง/RLS/RPC ออเดอร์ขายปลีก (รันแล้ว 2026-12-03)
- `src/lib/booth.ts` — **แต่ละงานมีชุดคำถามของตัวเอง** แอดมินแก้ในฟอร์มแก้ไขงาน
  (`booth-question-editor.tsx`) · `questions = null` = ใช้ `BOOTH_QUESTIONS` ชุดมาตรฐาน
  ใช้ `questionsOf(event)` ทุกที่ที่ต้องรู้คำถาม · งานใหม่เริ่มจากคำถามของงานล่าสุด
  `key` ของข้อเดิมห้ามเปลี่ยนตอนแก้ข้อความ — คำตอบใน `booth_entries.answers` ผูกกับ key
- `src/lib/site.ts` — ข้อมูลติดต่อและรายชื่อลูกค้าอ้างอิง
- `src/lib/actions/*` — server action (quote / order / profile / admin)
- `src/lib/order.ts` — ข้อความ LINE ของออเดอร์ + ลิงก์ oaMessage
- `src/lib/queries.ts` — query หน้า public (มี guard `hasSupabase` ให้ build ผ่านตอนไม่มี env)

## บัญชีและค่าที่เกี่ยวข้อง

- ทุกอย่างอยู่ในบัญชี `impongimport@gmail.com`
- Supabase project ref `orumtzbcpqlfrqfuplbv` (org `impongimport's Org`, region ap-northeast-2)
  Management API token อยู่ใน keychain ชื่อ service `supabase-mgmt-impong` (scope เฉพาะโปรเจคนี้, ไม่หมดอายุ)
  รัน migration: `python3 run_sql.py <file.sql>` — ไฟล์ทั้งไฟล์รันใน transaction เดียว
- GitHub `impongimport/impongimport` — repo ตั้ง `credential.useHttpPath=true` และมี classic PAT
  ของบัญชี impongimport เก็บใน keychain ของ git (`git push origin main` ทำงานได้เลย)
  การสร้าง PAT ใหม่ต้องยืนยันตัวตนทางอีเมล (รหัส 8 หลักส่งเข้า impongimport@gmail.com)
- Vercel team `impong` project `impongimport` → **https://impongimport.vercel.app**
  env ตั้งไว้ครบทั้ง Production/Preview/Development
- Google Cloud project `sincere-octane-510801-p1` ("IMPONG IMPORT Web") ในบัญชี impongimport
  (authuser=6 ใน Chrome) · OAuth client "IMPONG IMPORT Web" · consent screen **In production** แล้ว
  redirect URI = `https://orumtzbcpqlfrqfuplbv.supabase.co/auth/v1/callback`
