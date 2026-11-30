'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { parseQuestions, questionsOf, readAnswers, summarizeAnswers } from '@/lib/booth'
import { getSession, isAdmin } from '@/lib/auth'
import type { ActionResult } from '@/lib/billing'
import { createClient } from '@/lib/supabase/server'
import { supabasePublic } from '@/lib/supabase/public'
import type { BoothEntry, BoothEvent } from '@/lib/types'

const SUBMIT_ERRORS: Record<string, string> = {
  event_not_found: 'ยังไม่เปิดรับลงทะเบียนสำหรับงานนี้',
  missing_name: 'กรุณากรอกชื่อและหน่วยงาน',
  invalid_phone: 'เบอร์โทรไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
}

/**
 * ส่งแบบสอบถามจากหน้าบูธ — ไม่ต้องล็อกอิน
 *
 * เขียนผ่าน RPC `submit_booth_entry` (security definer) เพราะ RLS ของ
 * `booth_entries` ปิดไม่ให้คนทั่วไปอ่าน/เขียนตรง ๆ ฟังก์ชันนั้นออกเลขสิทธิ์
 * กันกรอกซ้ำด้วยเบอร์โทร และผูกบัญชีให้ถ้าอีเมลตรงกับผู้ใช้ที่มีอยู่
 */
export async function submitBoothEntry(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const slug = String(formData.get('slug') ?? '')
  if (!slug) return { ok: false, message: 'ไม่พบงานที่ต้องการลงทะเบียน' }

  if (formData.get('consent') !== 'on') {
    return { ok: false, message: 'กรุณายินยอมให้เก็บข้อมูลเพื่อติดต่อกลับ' }
  }

  // ตรวจกับชุดคำถามของงานนี้ ไม่เชื่อรายการตัวเลือกที่มาจากฟอร์ม
  const { data: eventRow } = await supabasePublic
    .from('booth_events')
    .select('questions')
    .eq('slug', slug)
    .maybeSingle()
  const { answers, error } = readAnswers(formData, questionsOf(eventRow as Pick<BoothEvent, 'questions'> | null))
  if (error) return { ok: false, message: error }

  const text = (key: string) => (formData.get(key) as string | null)?.trim() || ''

  const { data, error: rpcError } = await supabasePublic.rpc('submit_booth_entry', {
    p_slug: slug,
    p_full_name: text('full_name'),
    p_org_name: text('org_name'),
    p_role: text('role'),
    p_phone: text('phone'),
    p_email: text('email'),
    p_answers: answers,
  })

  if (rpcError) return { ok: false, message: 'ส่งข้อมูลไม่สำเร็จ: ' + rpcError.message }

  const result = data as { ok: boolean; error?: string; duplicate?: boolean; ticket_code?: string }
  if (!result?.ok) {
    return { ok: false, message: SUBMIT_ERRORS[result?.error ?? ''] ?? 'ส่งข้อมูลไม่สำเร็จ' }
  }

  redirect(
    `/booth/${slug}/done?t=${encodeURIComponent(result.ticket_code!)}${result.duplicate ? '&again=1' : ''}`
  )
}

// ───────────────────────── แอดมิน ─────────────────────────

async function requireAdminClient() {
  const session = await getSession()
  if (!session || !isAdmin(session.profile)) return null
  return { session, supabase: await createClient() }
}

export async function saveBoothEvent(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireAdminClient()
  if (!ctx) return { ok: false, message: 'ไม่มีสิทธิ์' }

  const str = (key: string) => (formData.get(key) as string | null)?.trim() || null
  const id = str('id')
  const name = str('name')
  const slug = str('slug')
  if (!name || !slug) return { ok: false, message: 'กรุณากรอกชื่องานและ slug' }

  const parsed = parseQuestions(String(formData.get('questions') ?? '[]'))
  if (parsed.error) return { ok: false, message: parsed.error }

  const payload = {
    name,
    slug,
    venue: str('venue'),
    starts_on: str('starts_on'),
    ends_on: str('ends_on'),
    intro: str('intro'),
    is_active: formData.get('is_active') === 'on',
    questions: parsed.questions,
  }

  const { error } = id
    ? await ctx.supabase.from('booth_events').update(payload).eq('id', id)
    : await ctx.supabase.from('booth_events').insert(payload)

  if (error) return { ok: false, message: 'บันทึกไม่สำเร็จ: ' + error.message }

  revalidatePath('/admin/booth')
  if (id) revalidatePath(`/admin/booth/${id}`)
  return { ok: true, message: 'บันทึกงานเรียบร้อยแล้ว' }
}

export async function drawBoothWinner(formData: FormData): Promise<void> {
  const ctx = await requireAdminClient()
  if (!ctx) return

  const eventId = formData.get('event_id') as string
  await ctx.supabase.rpc('booth_draw_winner', {
    p_event: eventId,
    p_prize: (formData.get('prize_id') as string) || null,
  })

  revalidatePath(`/admin/booth/${eventId}`)
}

export async function savePrize(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireAdminClient()
  if (!ctx) return { ok: false, message: 'ไม่มีสิทธิ์' }

  const str = (key: string) => (formData.get(key) as string | null)?.trim() || null
  const id = str('id')
  const name = str('name')
  if (!name) return { ok: false, message: 'กรุณากรอกชื่อรางวัล' }

  const quantity = Math.max(1, Number(str('quantity') ?? 1) || 1)
  const payload = {
    event_id: formData.get('event_id') as string,
    name,
    quantity,
    image_url: str('image_url'),
    sort_order: Number(str('sort_order') ?? 0) || 0,
  }

  const { error } = id
    ? await ctx.supabase.from('booth_prizes').update(payload).eq('id', id)
    : await ctx.supabase.from('booth_prizes').insert(payload)

  if (error) return { ok: false, message: 'บันทึกไม่สำเร็จ: ' + error.message }

  revalidatePath(`/admin/booth/${payload.event_id}`)
  return { ok: true, message: 'บันทึกของรางวัลแล้ว' }
}

/** แอดมินกดยืนยันว่าผู้ร่วมงานส่งรูปเลขสิทธิ์เข้า LINE แล้ว — เงื่อนไขของการจับฉลาก */
export async function toggleEntryConfirmed(formData: FormData): Promise<void> {
  const ctx = await requireAdminClient()
  if (!ctx) return

  const id = formData.get('id') as string
  const eventId = formData.get('event_id') as string
  const confirmed = formData.get('confirmed') === '1'

  await ctx.supabase
    .from('booth_entries')
    .update({ confirmed_at: confirmed ? null : new Date().toISOString() })
    .eq('id', id)

  revalidatePath(`/admin/booth/${eventId}`)
}

/** กดรวดเดียวตอนเคลียร์รอบสุดท้าย — ยืนยันเฉพาะคนที่ยังไม่ถูกยืนยัน */
export async function confirmAllEntries(formData: FormData): Promise<void> {
  const ctx = await requireAdminClient()
  if (!ctx) return

  const eventId = formData.get('event_id') as string
  await ctx.supabase
    .from('booth_entries')
    .update({ confirmed_at: new Date().toISOString() })
    .eq('event_id', eventId)
    .is('confirmed_at', null)

  revalidatePath(`/admin/booth/${eventId}`)
}

/**
 * ลบงานออกบูธ — ลบรายชื่อผู้ลงทะเบียนและของรางวัลทั้งหมดไปด้วย (cascade)
 * จึงบังคับให้พิมพ์ slug ยืนยัน และตรวจซ้ำฝั่งเซิร์ฟเวอร์ ไม่เชื่อค่าจากฟอร์มอย่างเดียว
 */
export async function deleteBoothEvent(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await requireAdminClient()
  if (!ctx) return { ok: false, message: 'ไม่มีสิทธิ์' }

  const id = formData.get('id') as string
  const typed = ((formData.get('confirm_slug') as string) ?? '').trim()

  const { data } = await ctx.supabase.from('booth_events').select('slug').eq('id', id).maybeSingle()
  if (!data) return { ok: false, message: 'ไม่พบงานนี้' }

  if (typed !== data.slug) {
    return { ok: false, message: `พิมพ์ "${data.slug}" ให้ตรงเพื่อยืนยันการลบ` }
  }

  const { error } = await ctx.supabase.from('booth_events').delete().eq('id', id)
  if (error) return { ok: false, message: 'ลบไม่สำเร็จ: ' + error.message }

  revalidatePath('/admin/booth')
  redirect('/admin/booth')
}

export async function deletePrize(formData: FormData): Promise<void> {
  const ctx = await requireAdminClient()
  if (!ctx) return

  const eventId = formData.get('event_id') as string
  await ctx.supabase.from('booth_prizes').delete().eq('id', formData.get('id') as string)

  revalidatePath(`/admin/booth/${eventId}`)
}

export async function undoBoothWinner(formData: FormData): Promise<void> {
  const ctx = await requireAdminClient()
  if (!ctx) return

  const id = formData.get('id') as string
  const eventId = formData.get('event_id') as string
  await ctx.supabase
    .from('booth_entries')
    .update({ is_winner: false, won_at: null, prize_id: null })
    .eq('id', id)

  revalidatePath(`/admin/booth/${eventId}`)
}

/**
 * เปลี่ยนรายชื่อจากบูธเป็นคำขอใบเสนอราคา
 *
 * คำขอที่ได้ยังไม่มีรายการสินค้า — ตั้งใจให้แอดมินคุยกับลูกค้าก่อนแล้วค่อยเติม
 * คำตอบจากแบบสอบถามถูกสรุปใส่ `note` ไว้ให้ฝ่ายขายอ่านได้ทันที
 */
export async function createQuoteFromEntry(formData: FormData): Promise<void> {
  const ctx = await requireAdminClient()
  if (!ctx) return

  const id = formData.get('id') as string
  const eventId = formData.get('event_id') as string

  const { data } = await ctx.supabase.from('booth_entries').select('*').eq('id', id).maybeSingle()
  if (!data) return

  const entry = data as BoothEntry
  if (entry.quote_request_id) return

  const { data: eventRow } = await ctx.supabase
    .from('booth_events')
    .select('questions')
    .eq('id', entry.event_id)
    .maybeSingle()
  const summary = summarizeAnswers(
    entry.answers,
    questionsOf(eventRow as Pick<BoothEvent, 'questions'> | null)
  )
  const { data: request } = await ctx.supabase
    .from('quote_requests')
    .insert({
      user_id: entry.user_id,
      status: 'new',
      note: [`รายชื่อจากงานออกบูธ (สิทธิ์ ${entry.ticket_code})`, ...summary].join('\n'),
      contact_name: entry.full_name,
      contact_phone: entry.phone,
      contact_email: entry.email,
      billing: {
        org_name: entry.org_name,
        contact_name: entry.full_name,
        contact_phone: entry.phone,
        contact_email: entry.email ?? '',
      },
      admin_note: 'สร้างจากรายชื่อบูธ — ยังไม่ได้ระบุรายการสินค้าและข้อมูลผู้เสียภาษี',
    })
    .select('id')
    .single()

  if (!request) return

  await ctx.supabase
    .from('booth_entries')
    .update({ quote_request_id: request.id })
    .eq('id', entry.id)

  revalidatePath(`/admin/booth/${eventId}`)
  revalidatePath('/admin/quotes')
  redirect(`/admin/quotes/${request.id}`)
}
