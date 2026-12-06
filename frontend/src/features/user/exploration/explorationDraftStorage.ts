import type { OpaqueId } from '@/types'

const STORAGE_KEY = 'careerpath_fe02_exploration_draft_v1'

export interface ExplorationDraftState {
  activity_preferences: string[]
  has_edited_preferences: boolean
  category_id: OpaqueId | null
  subcategory_id: OpaqueId | null
  group_id: OpaqueId | null
  last_session_id: OpaqueId | null
}

export const EMPTY_EXPLORATION_DRAFT: ExplorationDraftState = {
  activity_preferences: [],
  has_edited_preferences: false,
  category_id: null,
  subcategory_id: null,
  group_id: null,
  last_session_id: null,
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function loadExplorationDraft(): ExplorationDraftState {
  const storage = getStorage()
  if (!storage) {
    return { ...EMPTY_EXPLORATION_DRAFT }
  }
  const raw = storage.getItem(STORAGE_KEY)
  if (!raw) {
    return { ...EMPTY_EXPLORATION_DRAFT }
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ExplorationDraftState>
    return {
      activity_preferences: Array.isArray(parsed.activity_preferences)
        ? parsed.activity_preferences.filter(
            (item): item is string => typeof item === 'string' && item.trim().length > 0,
          )
        : [],
      has_edited_preferences: Boolean(parsed.has_edited_preferences),
      category_id: parsed.category_id ?? null,
      subcategory_id: parsed.subcategory_id ?? null,
      group_id: parsed.group_id ?? null,
      last_session_id: parsed.last_session_id ?? null,
    }
  } catch {
    return { ...EMPTY_EXPLORATION_DRAFT }
  }
}

export function saveExplorationDraft(
  patch: Partial<ExplorationDraftState>,
): ExplorationDraftState {
  const current = loadExplorationDraft()
  const next: ExplorationDraftState = {
    ...current,
    ...patch,
  }
  const storage = getStorage()
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return next
}

export function clearExplorationDraft(): void {
  const storage = getStorage()
  if (!storage) {
    return
  }
  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore
  }
}
