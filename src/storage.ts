import { sampleState } from './sample'
import { emptyState, isStatus, type AppState, type Quest } from './types'

export const STORAGE_KEY = 'questlog-v1'

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function asQuest(value: unknown): Quest | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Quest>
  if (!isString(row.id) || !isString(row.title)) return null
  const title = row.title.trim()
  if (!title) return null
  const status = isStatus(row.status) ? row.status : 'recruiting'
  const seatsWant = isNumber(row.seatsWant) && row.seatsWant >= 1 ? Math.floor(row.seatsWant) : 1
  const party = Array.isArray(row.party)
    ? row.party.filter((name): name is string => isString(name) && name.trim().length > 0).map((name) => name.trim())
    : []
  const milestone = isString(row.milestone) ? row.milestone.trim() : ''
  const milestoneDone = row.milestoneDone === true
  const note = isString(row.note) ? row.note.trim() : ''
  const createdAt = isNumber(row.createdAt) ? row.createdAt : Date.now()
  return { id: row.id, title, status, seatsWant, party, milestone, milestoneDone, note, createdAt }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return sampleState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (!parsed || typeof parsed !== 'object') return sampleState()
    const quests = Array.isArray(parsed.quests)
      ? parsed.quests.map(asQuest).filter((row): row is Quest => row !== null)
      : []
    return { quests }
  } catch {
    return emptyState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ quests: state.quests }))
}
