import type { BoothQuestion } from './booth'

export type Role = 'user' | 'admin' | 'superadmin'
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock' | 'preorder'
export type QuoteStatus = 'new' | 'in_progress' | 'quoted' | 'won' | 'lost' | 'cancelled'
export type OrderStatus = 'new' | 'confirmed' | 'paid' | 'shipped' | 'completed' | 'cancelled'

export type Profile = {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  phone: string | null
  role: Role
  created_at: string
}

export type BillingProfile = {
  id: string
  user_id: string
  org_name: string
  tax_id: string
  branch: string
  address: string
  subdistrict: string | null
  district: string | null
  province: string | null
  postal_code: string | null
  contact_name: string | null
  contact_phone: string | null
  contact_email: string | null
  updated_at: string
}

export type Category = {
  id: string
  slug: string
  name: string
  description: string | null
  sort_order: number
}

export type Spec = { label: string; value: string }

export type ProductVariant = {
  id: string
  product_id: string
  name: string
  sku: string | null
  stock_status: StockStatus
  sort_order: number
  is_active: boolean
}

export type Product = {
  id: string
  slug: string
  name: string
  brand: string | null
  category_id: string | null
  summary: string | null
  description: string | null
  specs: Spec[]
  image_url: string | null
  images: string[]
  stock_status: StockStatus
  is_featured: boolean
  is_active: boolean
  sort_order: number
  created_at: string
  categories?: Pick<Category, 'id' | 'slug' | 'name'> | null
  product_variants?: ProductVariant[]
}

export type NewsPost = {
  id: string
  slug: string
  title: string
  excerpt: string | null
  content: string | null
  cover_url: string | null
  is_published: boolean
  published_at: string | null
  created_at: string
}

export type QuoteItem = {
  id: string
  request_id: string
  product_id: string | null
  variant_id: string | null
  product_name: string
  variant_name: string | null
  quantity: number
  note: string | null
}

export type QuoteRequest = {
  id: string
  code: string
  user_id: string
  status: QuoteStatus
  note: string | null
  contact_name: string | null
  contact_phone: string | null
  contact_email: string | null
  billing: Record<string, string> | null
  admin_note: string | null
  created_at: string
  updated_at: string
  quote_request_items?: QuoteItem[]
  profiles?: Pick<Profile, 'id' | 'email' | 'full_name'> | null
}

export type OrderItem = {
  id: string
  order_id: string
  product_id: string | null
  variant_id: string | null
  product_name: string
  variant_name: string | null
  quantity: number
}

export type Order = {
  id: string
  code: string
  user_id: string | null
  status: OrderStatus
  ship_name: string
  ship_phone: string
  ship_address: string
  ship_province: string
  ship_postal_code: string
  line_id: string | null
  note: string | null
  tracking_no: string | null
  admin_note: string | null
  created_at: string
  updated_at: string
  order_items?: OrderItem[]
}

export type BoothEvent = {
  id: string
  slug: string
  name: string
  venue: string | null
  starts_on: string | null
  ends_on: string | null
  intro: string | null
  is_active: boolean
  questions: BoothQuestion[] | null
  created_at: string
}

export type BoothEntry = {
  id: string
  event_id: string
  ticket_code: string
  full_name: string
  org_name: string
  role: string | null
  phone: string
  email: string | null
  answers: Record<string, string | string[]>
  user_id: string | null
  quote_request_id: string | null
  prize_id: string | null
  confirmed_at: string | null
  is_winner: boolean
  won_at: string | null
  admin_note: string | null
  created_at: string
}

/** ของรางวัลหนึ่งระดับ เช่น "รางวัลที่ 1" จำนวน 4 ชิ้น */
export type BoothPrize = {
  id: string
  event_id: string
  name: string
  quantity: number
  image_url: string | null
  sort_order: number
}

/** ผลรวมจาก RPC booth_stats() — ไม่มีข้อมูลส่วนบุคคล ใช้ฉายขึ้นจอได้ */
export type BoothStats = {
  name: string
  venue: string | null
  total: number
  confirmed: number
  orgs: number
  questions: BoothQuestion[] | null
  /** { key ของคำถาม: { ตัวเลือก: จำนวน } } */
  answers: Record<string, Record<string, number>>
  prizes: {
    id: string
    name: string
    quantity: number
    image_url: string | null
    awarded: number
  }[]
  winners: { ticket: string; org: string; prize: string | null; prize_image_url: string | null }[]
}
