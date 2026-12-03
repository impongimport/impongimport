'use client'

import toast from 'react-hot-toast'
import { Copy } from 'lucide-react'

/** ปุ่มคัดลอกข้อความ — ใช้คัดลอกที่อยู่ไปแปะใบปะหน้าพัสดุ */
export function CopyButton({ text, label }: { text: string; label: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('คัดลอกแล้ว')
    } catch {
      toast.error('คัดลอกไม่สำเร็จ')
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-2 rounded-lg border border-navy-200 px-4 py-2.5 font-medium text-navy hover:border-gold"
    >
      <Copy className="size-4 text-gold" /> {label}
    </button>
  )
}
