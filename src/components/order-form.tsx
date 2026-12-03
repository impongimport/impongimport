'use client'

import { useActionState, useEffect } from 'react'
import Link from 'next/link'
import { useFormStatus } from 'react-dom'
import toast from 'react-hot-toast'
import { CheckCircle2, MessageCircle, Send } from 'lucide-react'
import { CartItems, EmptyCart } from './cart-items'
import { CopyButton } from './copy-button'
import { useQuoteCart } from './quote-cart'
import { submitOrder } from '@/lib/actions/order'
import { formatPhone } from '@/lib/format'
import { lineOaMessageUrl, orderLineMessage, type OrderResult, type OrderSummary } from '@/lib/order'
import { site } from '@/lib/site'

const input =
  'mt-2 w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-navy outline-none placeholder:text-navy-300 focus:border-gold'

export function OrderForm() {
  const { items, ready, clear } = useQuoteCart()
  const [state, formAction] = useActionState<OrderResult | null, FormData>(submitOrder, null)

  useEffect(() => {
    if (!state) return
    if (state.ok) {
      clear()
      window.scrollTo({ top: 0 })
    } else toast.error(state.message)
  }, [state, clear])

  if (state?.ok) return <OrderDone order={state.order} />

  if (!ready) return <div className="h-40 animate-pulse rounded-2xl bg-navy-50" />
  if (items.length === 0) return <EmptyCart />

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
      <CartItems />

      <form action={formAction} className="rounded-2xl border border-navy-100 bg-white p-6">
        <input
          type="hidden"
          name="items"
          value={JSON.stringify(
            items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity }))
          )}
        />

        <h2 className="font-semibold text-navy">ที่อยู่จัดส่ง</h2>
        <span className="rule-gold mt-2" />

        <label className="mt-6 block">
          <span className="text-sm font-medium text-navy-600">ชื่อผู้รับ *</span>
          <input name="ship_name" required maxLength={200} autoComplete="name" className={input} />
        </label>

        <label className="mt-4 block">
          <span className="text-sm font-medium text-navy-600">เบอร์โทร *</span>
          <input
            name="ship_phone"
            required
            inputMode="tel"
            autoComplete="tel"
            pattern="[0-9\-\s]{9,13}"
            placeholder="08x-xxx-xxxx"
            className={input}
          />
        </label>

        <label className="mt-4 block">
          <span className="text-sm font-medium text-navy-600">ที่อยู่ *</span>
          <textarea
            name="ship_address"
            required
            rows={3}
            maxLength={1000}
            autoComplete="street-address"
            placeholder="บ้านเลขที่ หมู่บ้าน ซอย ถนน ตำบล/แขวง อำเภอ/เขต"
            className={input}
          />
        </label>

        <div className="mt-4 grid grid-cols-[1fr_120px] gap-3">
          <label className="block">
            <span className="text-sm font-medium text-navy-600">จังหวัด *</span>
            <input
              name="ship_province"
              required
              maxLength={100}
              autoComplete="address-level1"
              className={input}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-navy-600">รหัสไปรษณีย์ *</span>
            <input
              name="ship_postal_code"
              required
              inputMode="numeric"
              autoComplete="postal-code"
              pattern="[0-9]{5}"
              maxLength={5}
              className={input}
            />
          </label>
        </div>

        <label className="mt-4 block">
          <span className="text-sm font-medium text-navy-600">LINE ID (ถ้ามี)</span>
          <input name="line_id" maxLength={100} className={input} />
        </label>

        <label className="mt-4 block">
          <span className="text-sm font-medium text-navy-600">หมายเหตุ</span>
          <textarea
            name="note"
            rows={2}
            maxLength={1000}
            placeholder="เช่น ต้องการใบกำกับภาษี / ฝากไว้ที่ป้อมยาม"
            className={input}
          />
        </label>

        <p className="mt-5 rounded-xl bg-navy-50 px-4 py-3 text-sm leading-relaxed text-navy-600">
          หลังกดส่ง ระบบจะเปิด LINE {site.lineId} พร้อมรายการสั่งซื้อ
          ทีมงานจะแจ้งยอดรวมค่าจัดส่งและช่องทางชำระเงินในแชท
        </p>

        <SubmitButton />
      </form>
    </div>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3.5 font-medium text-white transition hover:bg-navy-700 disabled:opacity-60"
    >
      <Send className="size-4" />
      {pending ? 'กำลังส่งออเดอร์…' : 'ส่งออเดอร์'}
    </button>
  )
}

function OrderDone({ order }: { order: OrderSummary }) {
  const message = orderLineMessage(order)
  // ลิงก์นี้ใช้ได้เฉพาะแอป LINE บนมือถือ — LINE บน PC ไม่รองรับ จึงมีปุ่มคัดลอกข้อความไว้ให้
  const lineUrl = lineOaMessageUrl(message)

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-navy-100 bg-white p-8 text-center">
      <CheckCircle2 className="mx-auto size-12 text-emerald-600" strokeWidth={1.5} />
      <h2 className="mt-4 text-xl font-semibold text-navy">รับออเดอร์แล้ว</h2>
      <p className="mt-1 text-navy-500">
        เลขที่ <span className="font-display font-semibold text-navy">{order.code}</span>
      </p>

      <a
        href={lineUrl}
        target="_blank"
        rel="noopener"
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#06C755] px-6 py-4 text-lg font-semibold text-white transition hover:bg-[#05b34c]"
      >
        <MessageCircle className="size-5" /> ส่งออเดอร์ทาง LINE
      </a>
      <p className="mt-3 text-sm leading-relaxed text-navy-500">
        กดปุ่มแล้วกด “ส่ง” ในแชท เพื่อให้ทีมงานแจ้งยอดรวมค่าจัดส่ง
        <br />
        ถ้าเปิดไม่ขึ้น{' '}
        <a href={site.lineUrl} target="_blank" rel="noopener" className="font-medium text-navy underline">
          แอดไลน์ {site.lineId}
        </a>{' '}
        แล้วแจ้งเลขที่ {order.code}
      </p>
      <div className="mt-4 text-sm">
        <CopyButton text={message} label="คัดลอกข้อความออเดอร์ (สำหรับ LINE บนคอม)" />
      </div>

      <div className="mt-8 rounded-2xl bg-navy-50/70 p-5 text-left text-sm">
        <ul className="space-y-1.5 text-navy-700">
          {order.items.map((i, n) => (
            <li key={n} className="flex gap-3">
              <span className="min-w-0 flex-1">
                {i.product_name}
                {i.variant_name && <span className="text-navy-400"> · {i.variant_name}</span>}
              </span>
              <span className="font-medium">× {i.quantity}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-navy-100 pt-4 leading-relaxed text-navy-600">
          <p className="font-medium text-navy-700">
            {order.ship_name} · {formatPhone(order.ship_phone)}
          </p>
          <p>
            {order.ship_address} {order.ship_province} {order.ship_postal_code}
          </p>
        </div>
      </div>

      <Link href="/products" className="mt-6 inline-block text-sm font-medium text-navy-500 hover:text-gold-700">
        กลับไปดูสินค้า
      </Link>
    </div>
  )
}
