import { emptyState, uid, type AppState, type Quest, type Status } from './types'

export type Counts = { quests: number; recruiting: number }

const STATUS_RANK: Record<Status, number> = { recruiting: 0, progress: 1, done: 2 }

export function countsOf(state: AppState): Counts {
  let recruiting = 0
  for (const quest of state.quests) {
    if (quest.status === 'recruiting') recruiting += 1
  }
  return { quests: state.quests.length, recruiting }
}

export function headerTotals(counts: Counts): string {
  const q = counts.quests === 1 ? '1 quest' : `${counts.quests} quests`
  const r = counts.recruiting === 1 ? '1 recruiting' : `${counts.recruiting} recruiting`
  return `${q} · ${r}`
}

export function makeQuest(
  title: string,
  seatsWant = 2,
  milestone = '',
  note = '',
  status: Status = 'recruiting',
): Quest | null {
  const trimmed = title.trim()
  if (!trimmed) return null
  const want = Number.isFinite(seatsWant) && seatsWant >= 1 ? Math.floor(seatsWant) : 1
  return {
    id: uid(),
    title: trimmed,
    status,
    seatsWant: want,
    party: [],
    milestone: milestone.trim(),
    milestoneDone: false,
    note: note.trim(),
    createdAt: Date.now(),
  }
}

export function addQuest(state: AppState, quest: Quest): AppState {
  return { quests: [quest, ...state.quests] }
}

export function dropQuest(state: AppState, id: string): AppState {
  return { quests: state.quests.filter((quest) => quest.id !== id) }
}

export function setStatus(state: AppState, id: string, status: Status): AppState {
  return {
    quests: state.quests.map((quest) => (quest.id === id ? { ...quest, status } : quest)),
  }
}

export function seatMember(state: AppState, id: string, name: string): AppState {
  const trimmed = name.trim()
  if (!trimmed) return state
  return {
    quests: state.quests.map((quest) => {
      if (quest.id !== id) return quest
      if (quest.party.some((row) => row.toLowerCase() === trimmed.toLowerCase())) return quest
      return { ...quest, party: [...quest.party, trimmed] }
    }),
  }
}

export function unseatMember(state: AppState, id: string, name: string): AppState {
  return {
    quests: state.quests.map((quest) =>
      quest.id === id ? { ...quest, party: quest.party.filter((row) => row !== name) } : quest,
    ),
  }
}

export function checkMilestone(state: AppState, id: string): AppState {
  return {
    quests: state.quests.map((quest) =>
      quest.id === id ? { ...quest, milestoneDone: !quest.milestoneDone } : quest,
    ),
  }
}

export function advanceMilestone(state: AppState, id: string, next: string): AppState {
  const trimmed = next.trim()
  if (!trimmed) return state
  return {
    quests: state.quests.map((quest) =>
      quest.id === id ? { ...quest, milestone: trimmed, milestoneDone: false } : quest,
    ),
  }
}

export function sortQuests(quests: Quest[]): Quest[] {
  return [...quests].sort((a, b) => {
    const rank = STATUS_RANK[a.status] - STATUS_RANK[b.status]
    if (rank !== 0) return rank
    return a.createdAt - b.createdAt
  })
}

export { emptyState }
