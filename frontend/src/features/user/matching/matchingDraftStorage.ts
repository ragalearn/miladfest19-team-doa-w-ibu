import type {
  MatchingInputSnapshot,
  MatchingRunResponse,
  OpaqueId,
} from '@/types'

const MATCHING_DRAFT_KEY = 'careerpath_fe02_matching_draft_v1'
const MATCHING_RUN_KEY_PREFIX = 'careerpath_fe02_matching_run_v1_'

export interface MatchingDraftState {
  snapshot: MatchingInputSnapshot
  has_edited: boolean
  active_step: number
}

export const EMPTY_MATCHING_SNAPSHOT: MatchingInputSnapshot = {
  education: [],
  skills: [],
  experiences: [],
  interests: [],
  work_preferences: [],
  location: null,
}

export const EMPTY_MATCHING_DRAFT: MatchingDraftState = {
  snapshot: EMPTY_MATCHING_SNAPSHOT,
  has_edited: false,
  active_step: 0,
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

export function loadMatchingDraft(): MatchingDraftState {
  const storage = getStorage()
  if (!storage) {
    return {
      snapshot: { ...EMPTY_MATCHING_SNAPSHOT },
      has_edited: false,
      active_step: 0,
    }
  }
  const raw = storage.getItem(MATCHING_DRAFT_KEY)
  if (!raw) {
    return {
      snapshot: { ...EMPTY_MATCHING_SNAPSHOT },
      has_edited: false,
      active_step: 0,
    }
  }
  try {
    const parsed = JSON.parse(raw) as Partial<MatchingDraftState>
    const snap = parsed.snapshot
    return {
      snapshot: {
        education: Array.isArray(snap?.education) ? snap.education : [],
        skills: Array.isArray(snap?.skills) ? snap.skills : [],
        experiences: Array.isArray(snap?.experiences) ? snap.experiences : [],
        interests: Array.isArray(snap?.interests) ? snap.interests : [],
        work_preferences: Array.isArray(snap?.work_preferences)
          ? snap.work_preferences
          : [],
        location: snap?.location ?? null,
      },
      has_edited: Boolean(parsed.has_edited),
      active_step:
        typeof parsed.active_step === 'number' &&
        parsed.active_step >= 0 &&
        parsed.active_step <= 5
          ? parsed.active_step
          : 0,
    }
  } catch {
    return {
      snapshot: { ...EMPTY_MATCHING_SNAPSHOT },
      has_edited: false,
      active_step: 0,
    }
  }
}

export function saveMatchingDraft(
  patch: Partial<MatchingDraftState>,
): MatchingDraftState {
  const current = loadMatchingDraft()
  const next: MatchingDraftState = {
    snapshot: patch.snapshot ?? current.snapshot,
    has_edited: patch.has_edited ?? current.has_edited,
    active_step: patch.active_step ?? current.active_step,
  }
  const storage = getStorage()
  if (storage) {
    try {
      storage.setItem(MATCHING_DRAFT_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage quota issues
    }
  }
  return next
}

export function clearMatchingDraft(): void {
  const storage = getStorage()
  if (!storage) {
    return
  }
  try {
    storage.removeItem(MATCHING_DRAFT_KEY)
  } catch {
    // Ignore
  }
}

export function cacheMatchingRun(run: MatchingRunResponse): void {
  const storage = getStorage()
  if (!storage) {
    return
  }
  try {
    storage.setItem(
      `${MATCHING_RUN_KEY_PREFIX}${String(run.run_id)}`,
      JSON.stringify(run),
    )
  } catch {
    // Ignore
  }
}

export function loadCachedMatchingRun(
  runId: OpaqueId,
): MatchingRunResponse | null {
  const storage = getStorage()
  if (!storage) {
    return null
  }
  const raw = storage.getItem(`${MATCHING_RUN_KEY_PREFIX}${String(runId)}`)
  if (!raw) {
    return null
  }
  try {
    return JSON.parse(raw) as MatchingRunResponse
  } catch {
    return null
  }
}
