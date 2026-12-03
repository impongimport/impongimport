'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { OrderResult } from '@/lib/order'

type SubmittedItem = { productId: string; variantId?: string | null; quantity: number }

/**
 * ออเดอร์ขายปลีก — ไม่ต้องล็อกอิน เขียนผ่าน RPC `submit_order()` เท่านั้น
 * (RLS ของ orders เปิดให้แอดมินอย่างเดียว คนสั่งอ่านออเดอร์ย้อนหลังไม่ได้)
 * ชื่อสินค้าที่คืนกลับมาอ่านจากฐานข้อมูล ไม่ใช่จากตะกร้าในเบราว์เซอร์
 */
export async function submitOrder(
  _prev: OrderResult | null,
  formData: FormData
): Promise<OrderResult> {
  let items: SubmittedItem[]
  try {
    items = JSON.parse((formData.get('items') as string) || '[]')
  } catch {
    return { ok: false, message: 'รายการสินค้าไม่ถูกต้อง' }
  }
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, message: 'กรุณาเลือกสินค้าอย่างน้อย 1 รายการ' }
  }

  const text = (name: string) => ((formData.get(name) as string | null) ?? '').trim()

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('submit_order', {
    p_name: text('ship_name'),
    p_phone: text('ship_phone'),
    p_address: text('ship_address'),
    p_province: text('ship_province'),
    p_postal_code: text('ship_postal_code'),
    p_line_id: text('line_id'),
    p_note: text('note'),
    p_items: items.map((i) => ({
      productId: i.productId,
      variantId: i.variantId || null,
      quantity: Math.max(1, Math.trunc(Number(i.quantity) || 1)),
    })),
  })

  const created = (data as { id: string; code: string }[] | null)?.[0]
  if (error || !created) {
    // ข้อความจาก raise exception ใน RPC เป็นภาษาไทยที่อ่านรู้เรื่องอยู่แล้ว
    return { ok: false, message: error?.message ?? 'ส่งออเดอร์ไม่สำเร็จ กรุณาลองใหม่' }
  }

  // ลูกค้าอ่านตาราง orders ไม่ได้ (RLS) — สรุปออเดอร์จึงอ่านชื่อสินค้าจากตาราง products
  // ซึ่ง RPC ก็ใช้ชื่อชุดเดียวกันนี้บันทึกลง order_items
  const productIds = [...new Set(items.map((i) => i.productId))]
  const { data: products } = await supabase
    .from('products')
    .select('id, name, product_variants(id, name)')
    .in('id', productIds)

  const lines = items.flatMap((i) => {
    const p = products?.find((x) => x.id === i.productId)
    if (!p) return []
    const v = (p.product_variants as { id: string; name: string }[] | null)?.find(
      (x) => x.id === i.variantId
    )
    return [
      {
        product_name: p.name as string,
        variant_name: v?.name ?? null,
        quantity: Math.min(9999, Math.max(1, Math.trunc(Number(i.quantity) || 1))),
      },
    ]
  })

  revalidatePath('/admin/orders')
  revalidatePath('/admin')

  return {
    ok: true,
    order: {
      code: created.code,
      ship_name: text('ship_name'),
      ship_phone: text('ship_phone').replace(/\D/g, ''),
      ship_address: text('ship_address'),
      ship_province: text('ship_province'),
      ship_postal_code: text('ship_postal_code').replace(/\D/g, ''),
      note: text('note') || null,
      items: lines,
    },
  }
}
