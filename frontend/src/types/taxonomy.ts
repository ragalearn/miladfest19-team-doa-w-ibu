import type { OpaqueId } from './api'

export type PublicationStatus = 'Draft' | 'Review' | 'Published' | 'Archived'

export interface CategoryDto {
  id: OpaqueId
  code: string
  slug?: string
  name: string
  description: string | null
  child_count?: number
  publication_status?: PublicationStatus
}

export interface SubcategoryDto {
  id: OpaqueId
  parent_id: OpaqueId
  category_id?: OpaqueId
  code: string
  slug?: string
  name: string
  description: string | null
  publication_status?: PublicationStatus
}

export interface OccupationGroupDto {
  id: OpaqueId
  subcategory_id: OpaqueId
  code: string
  slug?: string
  name: string
  description: string | null
  publication_status?: PublicationStatus
}

export interface AdminCategoryPayload {
  code: string
  name: string
  description?: string | null
  publication_status?: PublicationStatus
}

export interface AdminSubcategoryPayload {
  category_id: OpaqueId
  code: string
  name: string
  description?: string | null
  publication_status?: PublicationStatus
}

export interface AdminOccupationGroupPayload {
  subcategory_id: OpaqueId
  code: string
  name: string
  description?: string | null
  publication_status?: PublicationStatus
}
