export interface ApiEnvelope<T> {
  success: boolean
  message: string | null
  data: T
  errors: Record<string, string[]> | null
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

// ---------------------------------------------------------------------------
// Landing content
// ---------------------------------------------------------------------------

export interface Hero {
  title: string
  subtitle: string
  background_image: string | null
  cta_label: string
  cta_url: string
  is_active: boolean
  updated_at: string
}

export interface AboutSection {
  title: string
  content: string
  image: string | null
  updated_at: string
}

export interface SimpleSection {
  content: string
  updated_at: string
}

export interface ContactSection {
  email: string
  phone: string
  address: string
  map_link: string
  working_hours: string
  updated_at: string
}

export interface ServiceCard {
  id: string
  icon: string // Should be a lucide-react icon name (e.g., 'book', 'search', 'message-square', 'compass')
  title: string
  description: string
  order: number
  is_active: boolean
}

export interface DownloadableLink {
  id: string
  label: string
  description: string
  file: string | null
  external_url: string
  order: number
  is_active: boolean
}

export interface SubOrganization {
  id: number
  name: string
  logo: string | null
  url: string
  facebook_url: string
  can_receive_feedback: boolean
}

export interface AdminSubOrganization {
  id: number
  name: string
  logo: string | null
  logo_url: string
  email: string
  url: string
  facebook_url: string
  order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LandingContent {
  hero: Hero
  about: AboutSection
  mission: SimpleSection
  vision: SimpleSection
  contact: ContactSection
  service_cards: ServiceCard[]
  downloadable_links: DownloadableLink[]
}

// ---------------------------------------------------------------------------
// Ebooks
// ---------------------------------------------------------------------------

export interface Book {
  id: string
  title: string
  author: string
  description: string
  cover: string | null
  file: string | null
  url: string
  category: string
  year_level: string
  course: string
  subject: string
  pages: number | null
  is_active: boolean
  order: number
  created_at: string
  updated_at: string
}

export interface BookFilters {
  category?: string
  year_level?: string
  course?: string
  subject?: string
  is_active?: boolean
  search?: string
  page?: number
}

export interface YoutubeSearchResult {
  id: string
  title: string
  author: string
  thumbnail: string
  url: string
  duration?: string
  published_at?: string
  view_count?: number | null
}

export interface BookSearchResult {
  id: string
  title: string
  author: string
  description: string
  thumbnail: string
  url: string
  publisher?: string
  published_date?: string
  page_count?: number | null
  categories?: string[]
  average_rating?: number | null
  ratings_count?: number | null
  section?: string
}

// ---------------------------------------------------------------------------
// Lost & Found
// ---------------------------------------------------------------------------

export type LostFoundType = 'lost' | 'found'

export interface LostFoundItem {
  id: string
  item_type: LostFoundType
  category: string
  title: string
  description: string
  location: string
  date: string | null
  image: string | null
  images: { image: string }[]
  contact_name: string
  contact_email: string
  status: string
  claimed_at: string | null
  founder_name: string
  founder_contact: string
  founder_location: string
  founder_course: string
  founder_year_level: string
  found_at: string | null
  turnover_requested_at: string | null
  turned_over_at: string | null
  created_at: string
}

// ---------------------------------------------------------------------------
// Student Voice
// ---------------------------------------------------------------------------

export interface VoicePost {
  id: string
  category: string
  content: string
  name: string
  status: string
  created_at: string
}

export interface VoiceWallItem {
  id: string
  category: string
  content: string
  display_name: string
  created_at: string
}

// ---------------------------------------------------------------------------
// Floor plans
// ---------------------------------------------------------------------------

export interface FloorPlan {
  id: string
  floor_label: string
  file: string
  order: number
}

export interface BuildingImage {
  id: string | null
  image: string
}

export interface Building {
  id: string
  name: string
  code: string
  description: string
  image: string | null
  images: BuildingImage[]
  order: number
  is_active: boolean
}

export interface BuildingDetail extends Building {
  floor_plans: FloorPlan[]
}

// ---------------------------------------------------------------------------
// Wayfinding
// ---------------------------------------------------------------------------

export interface LocationImage {
  id: string
  image: string
}

export interface RoomLocation {
  id: string
  building: string
  building_name: string
  name: string
  code: string
  category: string
  floor: string
  description: string
  images: LocationImage[]
  is_active: boolean
}

export interface LocationFilters {
  building?: string
  category?: string
  floor?: string
  search?: string
  page?: number
}
