/**
 * แบบสอบถามที่ใช้ในงานออกบูธ
 *
 * แต่ละงานเก็บชุดคำถามของตัวเองใน `booth_events.questions` แอดมินแก้ได้ในหน้า
 * `/admin/booth/<id>` — ถ้าเป็น null (งานเก่า) ใช้ `BOOTH_QUESTIONS` ข้างล่างแทน
 * `key` ของแต่ละข้อถูกใช้เป็นคีย์ใน `booth_entries.answers` ตอนแก้ข้อความคำถาม
 * key ต้องคงเดิม ไม่งั้นคำตอบที่เก็บไว้แล้วจะไม่ถูกนับในจอสรุปผล
 */

export type BoothQuestion = {
  key: string
  label: string
  help?: string
  type: 'single' | 'multi'
  required: boolean
  options: string[]
}

export const BOOTH_QUESTIONS: BoothQuestion[] = [
  {
    key: 'needle_type',
    label: 'เข็มที่ถนัดใช้เป็นแบบไหน',
    type: 'single',
    required: true,
    options: ['เข็มแผง (ไม่มีปลอกนำ)', 'เข็มปลอก (มีปลอกนำ)', 'ใช้ทั้งสองแบบ'],
  },
  {
    key: 'handle',
    label: 'ด้ามเข็มที่ใช้ประจำ',
    type: 'single',
    required: true,
    options: ['ด้ามสแตนเลส', 'ด้ามทองแดง', 'ใช้ทั้งสองแบบ'],
  },
  {
    key: 'sizes',
    label: 'ขนาดที่ใช้บ่อย',
    help: 'เลือกได้มากกว่า 1 ข้อ',
    type: 'multi',
    required: true,
    options: ['0.16 x 13 mm', '0.25 x 25 mm', '0.25 x 40 mm', '0.30 x 75 mm', 'ขนาดอื่น'],
  },
  {
    key: 'interests',
    label: 'สนใจให้ทีมงานติดต่อกลับเรื่อง',
    help: 'ไม่บังคับ เลือกได้มากกว่า 1 ข้อ',
    type: 'multi',
    required: false,
    options: ['ขอใบเสนอราคา', 'ขอตัวอย่างสินค้า', 'ข้อมูลสินค้าเพิ่มเติม'],
  },
]

export type BoothAnswers = Record<string, string | string[]>

/** ชุดคำถามของงาน — งานที่ยังไม่เคยตั้งคำถามเองใช้ชุดมาตรฐาน */
export function questionsOf(event: { questions?: BoothQuestion[] | null } | null | undefined) {
  return event?.questions && event.questions.length > 0 ? event.questions : BOOTH_QUESTIONS
}

/** คีย์ใหม่สำหรับคำถามที่แอดมินเพิ่ม — ไม่ใช้ข้อความคำถามเป็นคีย์ เพราะแก้ข้อความได้ */
export function newQuestionKey() {
  return 'q_' + Math.random().toString(36).slice(2, 8)
}

/**
 * ทำความสะอาดชุดคำถามที่ส่งมาจากฟอร์มแอดมิน (JSON) — ตัดข้อว่าง ตัวเลือกซ้ำ
 * คีย์ซ้ำ คืน error ข้อความไทยถ้าใช้ไม่ได้
 */
export function parseQuestions(raw: string): { questions: BoothQuestion[]; error: string | null } {
  let input: unknown
  try {
    input = JSON.parse(raw)
  } catch {
    return { questions: [], error: 'อ่านชุดคำถามไม่ได้' }
  }
  if (!Array.isArray(input)) return { questions: [], error: 'อ่านชุดคำถามไม่ได้' }

  const seen = new Set<string>()
  const questions: BoothQuestion[] = []

  for (const item of input as Partial<BoothQuestion>[]) {
    const label = String(item?.label ?? '').trim()
    const options = Array.from(
      new Set((Array.isArray(item?.options) ? item.options : []).map((o) => String(o).trim()))
    ).filter(Boolean)
    if (!label && options.length === 0) continue
    if (!label) return { questions: [], error: 'มีคำถามที่ยังไม่ได้พิมพ์ข้อความ' }
    if (options.length < 2) {
      return { questions: [], error: `“${label}” ต้องมีตัวเลือกอย่างน้อย 2 ข้อ` }
    }

    let key = String(item?.key ?? '').trim().replace(/[^\w]/g, '')
    if (!key || seen.has(key)) key = newQuestionKey()
    seen.add(key)

    const help = String(item?.help ?? '').trim()
    questions.push({
      key,
      label,
      ...(help ? { help } : {}),
      type: item?.type === 'multi' ? 'multi' : 'single',
      required: Boolean(item?.required),
      options,
    })
  }

  if (questions.length === 0) return { questions: [], error: 'ต้องมีคำถามอย่างน้อย 1 ข้อ' }
  return { questions, error: null }
}

/** อ่านคำตอบจากฟอร์ม + ตรวจข้อบังคับ คืน error ข้อความไทยถ้ายังไม่ครบ */
export function readAnswers(
  formData: FormData,
  questions: BoothQuestion[]
): { answers: BoothAnswers; error: string | null } {
  const answers: BoothAnswers = {}

  for (const q of questions) {
    if (q.type === 'multi') {
      const picked = formData
        .getAll(q.key)
        .map((v) => String(v))
        .filter((v) => q.options.includes(v))
      if (q.required && picked.length === 0) {
        return { answers, error: `กรุณาเลือก “${q.label}” อย่างน้อย 1 ข้อ` }
      }
      if (picked.length > 0) answers[q.key] = picked
    } else {
      const picked = String(formData.get(q.key) ?? '')
      if (!q.options.includes(picked)) {
        if (q.required) return { answers, error: `กรุณาเลือก “${q.label}”` }
        continue
      }
      answers[q.key] = picked
    }
  }

  return { answers, error: null }
}

/**
 * สรุปคำตอบเป็นข้อความบรรทัดเดียวต่อข้อ ใช้ในตารางแอดมินและโน้ตใบเสนอราคา
 * คำตอบของข้อที่ถูกลบออกจากชุดคำถามไปแล้วยังแสดงอยู่ (ใช้ป้ายจากชุดมาตรฐานถ้ามี)
 */
export function summarizeAnswers(
  answers: BoothAnswers | null | undefined,
  questions: BoothQuestion[] = BOOTH_QUESTIONS
): string[] {
  if (!answers) return []
  const known = new Map([...BOOTH_QUESTIONS, ...questions].map((q) => [q.key, q.label]))
  const order = [
    ...questions.map((q) => q.key),
    ...Object.keys(answers).filter((k) => !questions.some((q) => q.key === k)),
  ]
  return order.flatMap((key) => {
    const value = answers[key]
    if (!value || (Array.isArray(value) && value.length === 0)) return []
    return [`${known.get(key) ?? key}: ${Array.isArray(value) ? value.join(', ') : value}`]
  })
}

/** 0884993473 → 088-499-3473 */
export function formatPhone(raw?: string | null) {
  if (!raw) return '—'
  const d = raw.replace(/\D/g, '')
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`
  if (d.length === 9) return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`
  return raw
}
