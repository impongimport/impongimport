import Link from 'next/link'
import { formatDateTime, formatPhone, orderStatusLabel, orderStatusTone } from '@/lib/format'
import { createClient } from '@/lib/supabase/server'
import type { Order, OrderStatus } from '@/lib/types'

const STATUSES: OrderStatus[] = ['new', 'confirmed', 'paid', 'shipped', 'completed', 'cancelled']

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status } = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from('orders')
    .select('id, code, status, created_at, ship_name, ship_phone, ship_province, order_items(quantity)')
    .order('created_at', { ascending: false })
    .limit(200)
  if (status && STATUSES.includes(status as OrderStatus)) query = query.eq('status', status)

  const { data } = await query
  const orders = (data as unknown as Order[]) ?? []

  return (
    <>
      <nav className="flex flex-wrap gap-2">
        <Chip href="/admin/orders" label="ทั้งหมด" active={!status} />
        {STATUSES.map((s) => (
          <Chip
            key={s}
            href={`/admin/orders?status=${s}`}
            label={orderStatusLabel[s]}
            active={status === s}
          />
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-navy-200 px-6 py-16 text-center text-navy-400">
          ไม่มีออเดอร์ในสถานะนี้
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-navy-100 overflow-hidden rounded-2xl border border-navy-100 bg-white">
          {orders.map((o) => {
            const pieces = (o.order_items ?? []).reduce((n, i) => n + i.quantity, 0)
            return (
              <li key={o.id}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="block px-6 py-4 transition hover:bg-navy-50/60"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-display font-medium text-navy">{o.code}</span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${orderStatusTone[o.status]}`}
                    >
                      {orderStatusLabel[o.status]}
                    </span>
                    <span className="ml-auto text-sm text-navy-400">
                      {formatDateTime(o.created_at)}
                    </span>
                  </div>
                  <p className="mt-1.5 font-medium text-navy-700">
                    {o.ship_name} · {formatPhone(o.ship_phone)}
                  </p>
                  <p className="mt-0.5 text-sm text-navy-400">
                    {o.order_items?.length ?? 0} รายการ ({pieces} ชิ้น) · {o.ship_province}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

function Chip({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
        active
          ? 'border-navy bg-navy text-white'
          : 'border-navy-200 text-navy-600 hover:border-gold hover:text-gold-700'
      }`}
    >
      {label}
    </Link>
  )
}
