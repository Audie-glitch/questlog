export type Status = 'recruiting' | 'progress' | 'done'

export type Quest = {
  id: string
  title: string
  status: Status
  seatsWant: number
  party: string[]
  milestone: string
  milestoneDone: boolean
  note: string
  createdAt: number
}

export type AppState = {
  quests: Quest[]
}

export const STATUSES: Status[] = ['recruiting', 'progress', 'done']

export const STATUS_LABEL: Record<Status, string> = {
  recruiting: 'recruiting',
  progress: 'in progress',
  done: 'done',
}

export function uid(): string {
  return crypto.randomUUID()
}

export function emptyState(): AppState {
  return { quests: [] }
}

export function isNonempty(state: AppState): boolean {
  return state.quests.length > 0
}

export function isStatus(value: unknown): value is Status {
  return value === 'recruiting' || value === 'progress' || value === 'done'
}
