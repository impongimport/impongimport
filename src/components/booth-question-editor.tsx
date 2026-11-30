'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { BOOTH_QUESTIONS, newQuestionKey, type BoothQuestion } from '@/lib/booth'

/** ตัวเลือกเก็บเป็นข้อความหลายบรรทัดระหว่างแก้ จะได้พิมพ์บรรทัดว่างได้ */
type Draft = Omit<BoothQuestion, 'options'> & { optionsText: string }

const toDraft = (q: BoothQuestion): Draft => {
  const { options, ...rest } = q
  return { ...rest, optionsText: options.join('\n') }
}

const fromDraft = ({ optionsText, ...rest }: Draft): BoothQuestion => ({
  ...rest,
  options: optionsText.split('\n').map((o) => o.trim()).filter(Boolean),
})

/**
 * แก้ชุดคำถามของงานออกบูธ — ส่งค่าไปกับฟอร์มหลักเป็น JSON ใน input ซ่อนชื่อ `questions`
 * key ของข้อเดิมไม่เปลี่ยนเมื่อแก้ข้อความ คำตอบเก่าจึงยังนับรวมในจอสรุปผล
 */
export function BoothQuestionEditor({
  initial,
  entryCount = 0,
}: {
  initial: BoothQuestion[]
  entryCount?: number
}) {
  const [drafts, setDrafts] = useState<Draft[]>(() => initial.map(toDraft))

  const update = (i: number, patch: Partial<Draft>) =>
    setDrafts((list) => list.map((d, j) => (j === i ? { ...d, ...patch } : d)))

  const move = (i: number, by: -1 | 1) =>
    setDrafts((list) => {
      const next = [...list]
      const [item] = next.splice(i, 1)
      next.splice(i + by, 0, item)
      return next
    })

  const remove = (i: number) => setDrafts((list) => list.filter((_, j) => j !== i))

  const add = () =>
    setDrafts((list) => [
      ...list,
      { key: newQuestionKey(), label: '', type: 'single', required: false, optionsText: '' },
    ])

  const reset = () => {
    if (confirm('แทนที่คำถามทั้งหมดด้วยชุดมาตรฐาน?')) setDrafts(BOOTH_QUESTIONS.map(toDraft))
  }

  return (
    <div className="sm:col-span-2">
      <input type="hidden" name="questions" value={JSON.stringify(drafts.map(fromDraft))} />

      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-navy-600">คำถามในแบบสอบถาม</span>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 text-xs text-navy-400 hover:text-gold-700"
        >
          <RotateCcw className="size-3.5" /> ใช้ชุดมาตรฐาน
        </button>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-navy-400">
        ชื่อ เบอร์โทร หน่วยงาน ตำแหน่ง อีเมล ถามทุกงานอยู่แล้ว ไม่ต้องใส่ซ้ำ
        {entryCount > 0 &&
          ` · งานนี้มีคนตอบแล้ว ${entryCount} คน ถ้าแก้ข้อความตัวเลือก คำตอบเก่าของตัวเลือกนั้นจะไม่นับในจอสรุปผล (แต่ยังอยู่ในรายชื่อและ CSV)`}
      </p>

      <ol className="mt-4 space-y-4">
        {drafts.map((d, i) => (
          <li key={d.key} className="rounded-xl border border-navy-100 bg-navy-50/40 p-4">
            <div className="flex items-start gap-3">
              <span className="mt-3 font-display text-sm font-semibold text-gold-700">{i + 1}.</span>
              <div className="min-w-0 flex-1 space-y-3">
                <input
                  value={d.label}
                  onChange={(e) => update(i, { label: e.target.value })}
                  placeholder="พิมพ์คำถาม เช่น ใช้เข็มขนาดไหนบ่อยที่สุด"
                  className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-navy outline-none placeholder:text-navy-300 focus:border-gold"
                />
                <input
                  value={d.help ?? ''}
                  onChange={(e) => update(i, { help: e.target.value })}
                  placeholder="คำอธิบายใต้คำถาม (ไม่บังคับ)"
                  className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm text-navy outline-none placeholder:text-navy-300 focus:border-gold"
                />
                <label className="block">
                  <span className="text-xs text-navy-500">ตัวเลือก — บรรทัดละ 1 ตัวเลือก</span>
                  <textarea
                    value={d.optionsText}
                    onChange={(e) => update(i, { optionsText: e.target.value })}
                    rows={Math.max(3, d.optionsText.split('\n').length + 1)}
                    className="mt-1 w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-gold"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-navy-600">
                  <select
                    value={d.type}
                    onChange={(e) => update(i, { type: e.target.value as Draft['type'] })}
                    className="rounded-lg border border-navy-200 bg-white px-3 py-2 outline-none focus:border-gold"
                  >
                    <option value="single">เลือกได้ข้อเดียว</option>
                    <option value="multi">เลือกได้หลายข้อ</option>
                  </select>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={d.required}
                      onChange={(e) => update(i, { required: e.target.checked })}
                      className="size-4 accent-[#1a344b]"
                    />
                    บังคับตอบ
                  </label>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <IconButton label="เลื่อนขึ้น" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton
                  label="เลื่อนลง"
                  disabled={i === drafts.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown className="size-4" />
                </IconButton>
                <IconButton label="ลบคำถาม" onClick={() => remove(i)} danger>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <button
        type="button"
        onClick={add}
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-dashed border-navy-300 px-4 py-2.5 text-sm font-medium text-navy transition hover:border-gold"
      >
        <Plus className="size-4 text-gold" /> เพิ่มคำถาม
      </button>
    </div>
  )
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 transition disabled:opacity-30 ${
        danger ? 'text-navy-400 hover:bg-red-50 hover:text-red-600' : 'text-navy-400 hover:bg-white hover:text-navy'
      }`}
    >
      {children}
    </button>
  )
}
