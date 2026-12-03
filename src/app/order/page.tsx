import type { Metadata } from 'next'
import { CartTabs } from '@/components/cart-tabs'
import { OrderForm } from '@/components/order-form'

export const metadata: Metadata = {
  title: 'สั่งซื้อสินค้า',
  description: 'สั่งซื้ออุปกรณ์การแพทย์แผนจีน จัดส่งถึงบ้าน ยืนยันยอดทาง LINE',
}

export default function OrderPage() {
  return (
    <>
      <section className="border-b border-navy-100 bg-navy-50/50">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <h1 className="font-display text-3xl font-semibold text-navy">สั่งซื้อสินค้า</h1>
          <span className="rule-gold mt-3" />
          <p className="mt-4 max-w-2xl leading-relaxed text-navy-500">
            ไม่ต้องสมัครสมาชิก กรอกที่อยู่จัดส่งแล้วส่งออเดอร์ทาง LINE
            ทีมงานจะแจ้งยอดรวมค่าจัดส่งและช่องทางชำระเงินในแชท
          </p>
          <div className="mt-8">
            <CartTabs active="/order" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <OrderForm />
      </section>
    </>
  )
}
