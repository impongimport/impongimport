import Link from 'next/link'
import { FileText, ShoppingBag } from 'lucide-react'

const TABS = [
  {
    href: '/order',
    label: 'สั่งซื้อ',
    hint: 'บุคคลทั่วไป · จัดส่งถึงบ้าน · คุยยอดทาง LINE',
    icon: ShoppingBag,
  },
  {
    href: '/quote',
    label: 'ขอใบเสนอราคา',
    hint: 'โรงพยาบาล / คลินิก · ออกใบกำกับภาษี',
    icon: FileText,
  },
] as const

/** สลับระหว่างสั่งซื้อปลีกกับขอใบเสนอราคา — ตะกร้าเดียวกัน */
export function CartTabs({ active }: { active: '/order' | '/quote' }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {TABS.map(({ href, label, hint, icon: Icon }) => {
        const on = href === active
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? 'page' : undefined}
            className={`flex items-start gap-3 rounded-2xl border px-5 py-4 transition ${
              on
                ? 'border-navy bg-navy text-white'
                : 'border-navy-200 bg-white text-navy hover:border-gold'
            }`}
          >
            <Icon className={`mt-0.5 size-5 shrink-0 ${on ? 'text-gold' : 'text-navy-400'}`} />
            <span>
              <span className="block font-semibold">{label}</span>
              <span className={`mt-0.5 block text-sm ${on ? 'text-navy-100' : 'text-navy-400'}`}>
                {hint}
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}
