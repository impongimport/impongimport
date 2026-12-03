'use client'

import { useActionState, useEffect, useRef, useState, startTransition, type FormEvent } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { CheckCircle2, MessageCircle, Send } from 'lucide-react'
import { CartItems, EmptyCart } from './cart-items'
import { CopyButton } from './copy-button'
import { useQuoteCart, type CartItem } from './quote-cart'
import { submitOrder } from '@/lib/actions/order'
import { formatPhone } from '@/lib/format'
import { lineOaMessageUrl, orderLineMessage, type OrderResult, type OrderSummary } from '@/lib/order'
import { site } from '@/lib/site'

const input =
  'mt-2 w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-navy outline-none placeholder:text-navy-300 focus:border-gold'

// ───── ที่อยู่ล่าสุดจำไว้ในเครื่อง (ไม่มีล็อกอิน) — บันทึกเฉพาะตอนสั่งสำเร็จและลูกค้าติ๊กให้จำ ─────
const ADDRESS_KEY = 'impong.ship-address.v1'
const ADDRESS_FIELDS = [
  'ship_name',
  'ship_phone',
  'ship_address',
  'ship_province',
  'ship_postal_code',
  'line_id',
] as const
type SavedAddress = Partial<Record<(typeof ADDRESS_FIELDS)[number], string>>

function loadAddress(): SavedAddress | null {
  try {
    const raw = localStorage.getItem(ADDRESS_KEY)
    return raw ? (JSON.parse(raw) as SavedAddress) : null
  } catch {
    return null
  }
}

function saveAddress(address: SavedAddress | null) {
  try {
    if (address) localStorage.setItem(ADDRESS_KEY, JSON.stringify(address))
    else localStorage.removeItem(ADDRESS_KEY)
  } catch {
    // localStorage ใช้ไม่ได้ (โหมดส่วนตัว) — ไม่จำก็ไม่เป็นไร
  }
}

export function OrderForm() {
  const { items, ready, clear } = useQuoteCart()
  const [state, formAction, pending] = useActionState<OrderResult | null, FormData>(
    submitOrder,
    null
  )
  // ที่อยู่ที่จะจำไว้ถ้าออเดอร์นี้สำเร็จ (null = ลูกค้าไม่ให้จำ → ลบของเดิมทิ้ง)
  const toRemember = useRef<SavedAddress | null>(null)

  useEffect(() => {
    if (!state) return
    if (state.ok) {
      saveAddress(toRemember.current)
      clear()
      window.scrollTo({ top: 0 })
    } else toast.error(state.message)
  }, [state, clear])

  if (state?.ok) return <OrderDone order={state.order} />

  if (!ready) return <div className="h-40 animate-pulse rounded-2xl bg-navy-50" />
  if (items.length === 0) return <EmptyCart />

  // ส่งเองผ่าน onSubmit แทน <form action> — form action ของ React ล้างช่องทุกครั้งหลังส่ง
  // ทำให้ส่งไม่ผ่านแล้วลูกค้าต้องกรอกใหม่หมด
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    toRemember.current =
      data.get('remember') === 'on'
        ? Object.fromEntries(ADDRESS_FIELDS.map((f) => [f, String(data.get(f) ?? '').trim()]))
        : null
    startTransition(() => formAction(data))
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
      <CartItems />
      <CheckoutForm items={items} pending={pending} onSubmit={handleSubmit} />
    </div>
  )
}

/** อ่าน localStorage ตอน mount — คอมโพเนนต์นี้ render เฉพาะฝั่ง client หลังตะกร้าโหลดแล้ว */
function CheckoutForm({
  items,
  pending,
  onSubmit,
}: {
  items: CartItem[]
  pending: boolean
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
}) {
  const [saved, setSaved] = useState<SavedAddress | null>(loadAddress)
  // เปลี่ยน key เพื่อล้างช่องที่กรอกจากที่อยู่เดิม
  const [fieldsKey, setFieldsKey] = useState(0)

  function forget() {
    saveAddress(null)
    setSaved(null)
    setFieldsKey((k) => k + 1)
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-navy-100 bg-white p-6">
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(
          items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity }))
        )}
      />

      <h2 className="font-semibold text-navy">ที่อยู่จัดส่ง</h2>
      <span className="rule-gold mt-2" />

      {saved && (
        <p className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-navy-50 px-4 py-2.5 text-sm text-navy-600">
          ใช้ที่อยู่จากการสั่งครั้งก่อน แก้ไขได้
          <button
            type="button"
            onClick={forget}
            className="font-medium text-navy-400 underline hover:text-red-600"
          >
            ล้างที่อยู่
          </button>
        </p>
      )}

      <div key={fieldsKey}>
        <label className="mt-6 block">
          <span className="text-sm font-medium text-navy-600">ชื่อผู้รับ *</span>
          <input
            name="ship_name"
            required
            maxLength={200}
            autoComplete="name"
            defaultValue={saved?.ship_name}
            className={input}
          />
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
            defaultValue={saved?.ship_phone}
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
            defaultValue={saved?.ship_address}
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
              defaultValue={saved?.ship_province}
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
              defaultValue={saved?.ship_postal_code}
              className={input}
            />
          </label>
        </div>

        <label className="mt-4 block">
          <span className="text-sm font-medium text-navy-600">LINE ID (ถ้ามี)</span>
          <input name="line_id" maxLength={100} defaultValue={saved?.line_id} className={input} />
        </label>
      </div>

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

      <label className="mt-4 flex items-start gap-3 text-sm text-navy-600">
        <input
          type="checkbox"
          name="remember"
          defaultChecked
          className="mt-0.5 size-4 rounded border-navy-300 accent-[#1a344b]"
        />
        จำที่อยู่นี้ไว้ในเครื่องนี้ สำหรับสั่งครั้งถัดไป
      </label>

      <p className="mt-5 rounded-xl bg-navy-50 px-4 py-3 text-sm leading-relaxed text-navy-600">
        หลังกดส่ง ระบบจะเปิด LINE {site.lineId} พร้อมรายการสั่งซื้อ
        ทีมงานจะแจ้งยอดรวมค่าจัดส่งและช่องทางชำระเงินในแชท
      </p>

      <button
        type="submit"
        disabled={pending}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3.5 font-medium text-white transition hover:bg-navy-700 disabled:opacity-60"
      >
        <Send className="size-4" />
        {pending ? 'กำลังส่งออเดอร์…' : 'ส่งออเดอร์'}
      </button>
    </form>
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
