import { formatPhone } from './format'
import { site } from './site'

export type OrderLine = { product_name: string; variant_name: string | null; quantity: number }

export type OrderSummary = {
  code: string
  ship_name: string
  ship_phone: string
  ship_address: string
  ship_province: string
  ship_postal_code: string
  note: string | null
  items: OrderLine[]
}

export type OrderResult =
  | { ok: true; order: OrderSummary }
  | { ok: false; message: string }

/** ข้อความที่ลูกค้าส่งเข้า LINE OA — แอดมินเห็นออเดอร์ครบในแชทโดยไม่ต้องเปิดหลังบ้าน */
export function orderLineMessage(order: OrderSummary) {
  const items = order.items
    .map((i) => `• ${i.product_name}${i.variant_name ? ` (${i.variant_name})` : ''} × ${i.quantity}`)
    .join('\n')
  return [
    `สั่งซื้อสินค้า เลขที่ ${order.code}`,
    '',
    items,
    '',
    `ผู้รับ: ${order.ship_name}`,
    `โทร: ${formatPhone(order.ship_phone)}`,
    `ที่อยู่: ${order.ship_address} ${order.ship_province} ${order.ship_postal_code}`,
    ...(order.note ? [`หมายเหตุ: ${order.note}`] : []),
    '',
    'รบกวนแจ้งยอดรวมค่าจัดส่งด้วยครับ/ค่ะ',
  ].join('\n')
}

/**
 * ลิงก์เปิดแชท LINE OA พร้อมพิมพ์ข้อความไว้ให้ ลูกค้ากดส่งเอง
 * รูปแบบ https://line.me/R/oaMessage/{LINE ID}/?{ข้อความ} — @ ของ LINE ID ต้อง encode เป็น %40
 */
export function lineOaMessageUrl(text: string) {
  return `https://line.me/R/oaMessage/${encodeURIComponent(site.lineId)}/?${encodeURIComponent(text)}`
}
