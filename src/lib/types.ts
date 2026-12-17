export type ProjectStatus = 'Draft' | 'Published' | 'Archived'
export type MessageStatus = 'Unread' | 'Read' | 'Archived'

export interface Project {
  id: number
  created_at: string
  updated_at: string
  title: string
  slug: string
  category_id: number | null
  short_description: string | null
  description: string | null
  project_type: string | null
  objectives: string | null
  target_audience: string | null
  project_role: string | null
  contributions: string | null
  outcomes: string | null
  deliverables: string | null
  project_date: string | null
  duration: string | null
  thumbnail_url: string | null
  image: string | null
  live_url: string | null
  behance_url: string | null
  github_url: string | null
  status: ProjectStatus
  is_featured: boolean
  sort_order: number
  managed_by: string | null
  updated_by: string | null
}

export interface Category {
  category_id: number
  name: string
  slug: string
  description: string | null
  image_url: string | null
  icon_code: string | null
  is_visible: boolean
  sort_order: number
  created_at: string
}

export interface ProjectImage {
  image_id: number
  project_id: number
  image_url: string
  alt_text: string | null
  sort_order: number
}

export interface Tool {
  tool_id: number
  name: string
  tool_type: string
  icon_code: string | null
  icon_url: string | null
  description: string | null
  sort_order: number
}

export interface ProjectTool {
  project_id: number
  tool_id: number
}

export interface Persona {
  name: string
  role: string
  quote?: string
  goal?: string
  goals?: string[]
  frustrations?: string[]
  needs?: string
}

export interface CaseStudy {
  id: number
  project_id: number
  problem: string | null
  research: string | null
  goals: string | null
  personas: Persona[] | null
  user_flow: string | null
  wireframes: string | null
  visual_identity: string | null
  final_design: string | null
  learnings: string | null
  updated_at: string
  edited_fields: string[]
}

export interface ContactMessage {
  message_id: number
  sender_name: string
  sender_email: string
  project_type: string
  message: string
  status: MessageStatus
  service_id: number | null
  created_at: string
}

export interface AdminProfile {
  id: string
  full_name: string
  role: string
  created_at: string
}

export interface Activity {
  id: number
  admin_id: string | null
  action: 'created' | 'updated' | 'deleted'
  entity: string
  entity_id: string | null
  label: string | null
  created_at: string
}

export interface SiteProfile {
  id: number
  full_name: string
  professional_title: string | null
  short_bio: string | null
  bio: string | null
  profile_image_url: string | null
  logo_url: string | null
  cv_url: string | null
  email: string | null
  phone: string | null
  location: string | null
  years_experience: number | null
  projects_completed: number | null
  happy_clients: number | null
}

export type Row = Record<string, unknown>
