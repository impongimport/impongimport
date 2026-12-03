import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Phone } from 'lucide-react'
import { CopyButton } from '@/components/copy-button'
import { updateOrder } from '@/lib/actions/admin'
import { formatDateTime, formatPhone, orderStatusLabel } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import type { Order, OrderStatus } from '@/lib/types'

const STATUSES: OrderStatus[] = ['new', 'confirmed', 'paid', 'shipped', 'completed', 'cancelled']

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', id)
    .maybeSingle()

  if (!data) notFound()
  const order = data as unknown as Order

  // ข้อความแปะใบปะหน้าพัสดุ
  const label = [
    `${order.ship_name} ${formatPhone(order.ship_phone)}`,
    order.ship_address,
    `${order.ship_province} ${order.ship_postal_code}`,
  ].join('\n')

  return (
    <>
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-500 hover:text-gold-700"
      >
        <ArrowLeft className="size-4" /> ออเดอร์ทั้งหมด
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
        <div>
          <h2 className="font-display text-2xl font-semibold text-navy">{order.code}</h2>
          <p className="mt-1 text-sm text-navy-400">สั่งเมื่อ {formatDateTime(order.created_at)}</p>

          <section className="mt-6 overflow-hidden rounded-2xl border border-navy-100 bg-white">
            <h3 className="border-b border-navy-100 px-6 py-4 font-semibold text-navy">
              รายการสินค้า
            </h3>
            <ul className="divide-y divide-navy-100">
              {(order.order_items ?? []).map((item) => (
                <li key={item.id} className="flex items-center gap-4 px-6 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-navy">{item.product_name}</p>
                    {item.variant_name && (
                      <p className="mt-1 text-sm text-navy-400">{item.variant_name}</p>
                    )}
                  </div>
                  <span className="font-medium text-navy-600">× {item.quantity}</span>
                </li>
              ))}
            </ul>
          </section>

          {order.note && (
            <section className="mt-6 rounded-2xl border border-navy-100 bg-white p-6">
              <h3 className="font-semibold text-navy">หมายเหตุจากลูกค้า</h3>
              <p className="mt-2 leading-relaxed whitespace-pre-line text-navy-600">{order.note}</p>
            </section>
          )}

          <section className="mt-6 rounded-2xl border border-navy-100 bg-white p-6">
            <h3 className="font-semibold text-navy">ที่อยู่จัดส่ง</h3>
            <p className="mt-3 leading-relaxed whitespace-pre-line text-navy-700">{label}</p>
            {order.line_id && (
              <p className="mt-3 text-sm text-navy-500">
                LINE ID: <span className="font-medium text-navy-700">{order.line_id}</span>
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3 text-sm">
              <CopyButton text={label} label="คัดลอกที่อยู่" />
              <a
                href={`tel:${order.ship_phone}`}
                className="inline-flex items-center gap-2 rounded-lg border border-navy-200 px-4 py-2.5 font-medium text-navy hover:border-gold"
              >
                <Phone className="size-4 text-gold" /> โทร
              </a>
            </div>
          </section>
        </div>

        <form
          action={updateOrder}
          className="rounded-2xl border border-navy-100 bg-white p-6 lg:sticky lg:top-24"
        >
          <input type="hidden" name="id" value={order.id} />
          <h3 className="font-semibold text-navy">อัปเดตออเดอร์</h3>

          <label className="mt-5 block">
            <span className="text-sm font-medium text-navy-600">สถานะ</span>
            <select
              name="status"
              defaultValue={order.status}
              className="mt-2 w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-navy outline-none focus:border-gold"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {orderStatusLabel[s]}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-5 block">
            <span className="text-sm font-medium text-navy-600">เลขพัสดุ</span>
            <input
              name="tracking_no"
              defaultValue={order.tracking_no ?? ''}
              className="mt-2 w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-navy outline-none focus:border-gold"
            />
          </label>

          <label className="mt-5 block">
            <span className="text-sm font-medium text-navy-600">บันทึกภายใน</span>
            <textarea
              name="admin_note"
              rows={4}
              defaultValue={order.admin_note ?? ''}
              placeholder="เช่น ยอด 1,250 บาท รวมส่ง · โอนแล้ว 3 ธ.ค."
              className="mt-2 w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-navy outline-none placeholder:text-navy-300 focus:border-gold"
            />
          </label>

          <button
            type="submit"
            className="mt-6 w-full rounded-xl bg-navy px-6 py-3.5 font-medium text-white transition hover:bg-navy-700"
          >
            บันทึก
          </button>
        </form>
      </div>
    </>
  )
}
