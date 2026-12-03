'use client'

import Link from 'next/link'
import { Minus, Package, Plus, Trash2 } from 'lucide-react'
import { itemKey, useQuoteCart } from './quote-cart'

/** รายการสินค้าในตะกร้า — ใช้ร่วมกันระหว่างหน้าสั่งซื้อ (/order) และขอใบเสนอราคา (/quote) */
export function CartItems() {
  const { items, setQuantity, remove, clear } = useQuoteCart()

  return (
    <div className="rounded-2xl border border-navy-100 bg-white">
      <div className="flex items-center justify-between border-b border-navy-100 px-6 py-4">
        <h2 className="font-semibold text-navy">
          รายการสินค้า <span className="text-navy-400">({items.length})</span>
        </h2>
        <button
          type="button"
          onClick={clear}
          className="text-sm text-navy-400 transition hover:text-red-600"
        >
          ล้างรายการ
        </button>
      </div>

      <ul className="divide-y divide-navy-100">
        {items.map((item) => {
          const key = itemKey(item)
          return (
            <li key={key} className="flex flex-wrap items-center gap-4 px-6 py-5">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/products/${item.slug}`}
                  className="font-medium text-navy hover:text-gold-700"
                >
                  {item.name}
                </Link>
                {item.variantName && (
                  <p className="mt-1 text-sm text-navy-400">{item.variantName}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="ลดจำนวน"
                  onClick={() => setQuantity(key, item.quantity - 1)}
                  className="grid size-9 place-items-center rounded-lg border border-navy-200 text-navy transition hover:border-gold"
                >
                  <Minus className="size-3.5" />
                </button>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) => setQuantity(key, Number(e.target.value) || 1)}
                  className="h-9 w-16 rounded-lg border border-navy-200 text-center text-sm text-navy outline-none focus:border-gold"
                />
                <button
                  type="button"
                  aria-label="เพิ่มจำนวน"
                  onClick={() => setQuantity(key, item.quantity + 1)}
                  className="grid size-9 place-items-center rounded-lg border border-navy-200 text-navy transition hover:border-gold"
                >
                  <Plus className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="ลบรายการ"
                  onClick={() => remove(key)}
                  className="ml-1 grid size-9 place-items-center rounded-lg text-navy-300 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** ตะกร้าว่าง */
export function EmptyCart() {
  return (
    <div className="rounded-3xl border border-dashed border-navy-200 px-6 py-20 text-center">
      <Package className="mx-auto size-12 text-navy-200" strokeWidth={1.25} />
      <h2 className="mt-5 font-semibold text-navy">ยังไม่มีสินค้าในรายการ</h2>
      <p className="mt-2 text-sm text-navy-500">
        เลือกสินค้าจากแคตตาล็อกแล้วกด “เพิ่มลงรายการ”
      </p>
      <Link
        href="/products"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-navy px-6 py-3.5 font-medium text-white transition hover:bg-navy-700"
      >
        ไปที่แคตตาล็อก
      </Link>
    </div>
  )
}
