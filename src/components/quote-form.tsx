'use client'

import { useActionState, useEffect } from 'react'
import { useFormStatus } from 'react-dom'
import toast from 'react-hot-toast'
import { FileText, Send } from 'lucide-react'
import { BillingFields } from './billing-fields'
import { GoogleSignIn } from './google-sign-in'
import { CartItems, EmptyCart } from './cart-items'
import { useQuoteCart } from './quote-cart'
import { submitQuoteRequest } from '@/lib/actions/quote'
import type { ActionResult } from '@/lib/billing'
import type { BillingProfile } from '@/lib/types'

type Props = {
  signedIn: boolean
  billing: BillingProfile | null
  defaultEmail: string | null
  defaultName: string | null
}

export function QuoteForm({ signedIn, billing, defaultEmail, defaultName }: Props) {
  const { items, ready } = useQuoteCart()
  const [state, formAction] = useActionState<ActionResult | null, FormData>(
    submitQuoteRequest,
    null
  )

  useEffect(() => {
    if (state && !state.ok) toast.error(state.message)
  }, [state])

  if (!ready) {
    return <div className="h-40 animate-pulse rounded-2xl bg-navy-50" />
  }

  if (items.length === 0) return <EmptyCart />

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
      <CartItems />

      {/* ฟอร์มส่งคำขอ */}
      {!signedIn ? (
        <div className="rounded-2xl border border-navy-100 bg-navy-50/50 p-6 lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 font-semibold text-navy">
            <FileText className="size-4 text-gold" /> เข้าสู่ระบบเพื่อส่งคำขอ
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-navy-500">
            ระบบต้องการข้อมูลผู้เสียภาษีของหน่วยงานเพื่อออกใบเสนอราคาและใบกำกับภาษี
            เข้าสู่ระบบด้วย Google เพื่อกรอกข้อมูลครั้งเดียวและใช้ได้ตลอด
          </p>
          <div className="mt-6">
            <GoogleSignIn next="/quote" />
          </div>
          <p className="mt-4 text-xs text-navy-400">รายการสินค้าที่เลือกไว้จะไม่หายไป</p>
        </div>
      ) : (
        <form action={formAction} className="rounded-2xl border border-navy-100 bg-white p-6">
          <input type="hidden" name="items" value={JSON.stringify(items)} />

          <h2 className="font-semibold text-navy">ข้อมูลสำหรับออกใบกำกับภาษี</h2>
          <span className="rule-gold mt-2" />
          <p className="mt-3 text-sm leading-relaxed text-navy-500">
            ข้อมูลนี้จะใช้ออกใบเสนอราคาและใบกำกับภาษี
          </p>

          <div className="mt-6">
            <BillingFields
              billing={
                billing ??
                ({
                  contact_name: defaultName,
                  contact_email: defaultEmail,
                  branch: 'สำนักงานใหญ่',
                } as BillingProfile)
              }
            />
          </div>

          <label className="mt-6 block">
            <span className="text-sm font-medium text-navy-600">หมายเหตุถึงทีมงาน</span>
            <textarea
              name="note"
              rows={3}
              placeholder="เช่น ต้องการใบเสนอราคาภายในวันที่… / สอบถามส่วนลดปริมาณ"
              className="mt-2 w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-navy outline-none placeholder:text-navy-300 focus:border-gold"
            />
          </label>

          <label className="mt-5 flex items-start gap-3 text-sm text-navy-600">
            <input
              type="checkbox"
              name="save_billing"
              defaultChecked
              className="mt-0.5 size-4 rounded border-navy-300 accent-[#1a344b]"
            />
            บันทึกข้อมูลผู้เสียภาษีนี้ไว้ใช้กับคำขอครั้งถัดไป
          </label>

          <SubmitButton />
        </form>
      )}
    </div>
  )
}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3.5 font-medium text-white transition hover:bg-navy-700 disabled:opacity-60"
    >
      <Send className="size-4" />
      {pending ? 'กำลังส่งคำขอ…' : 'ส่งคำขอใบเสนอราคา'}
    </button>
  )
}
