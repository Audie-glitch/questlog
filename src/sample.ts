import type { AppState, Quest } from './types'

function quest(
  id: string,
  title: string,
  status: Quest['status'],
  seatsWant: number,
  party: string[],
  milestone: string,
  note: string,
  createdAt: number,
): Quest {
  return {
    id,
    title,
    status,
    seatsWant,
    party,
    milestone,
    milestoneDone: status === 'done',
    note,
    createdAt,
  }
}

export function sampleState(now = Date.now()): AppState {
  const hour = 60 * 60 * 1000
  return {
    quests: [
      quest(
        'ql-shed',
        'Build the shed',
        'recruiting',
        4,
        ['Rin', 'Jules'],
        'raise the frame',
        'Saturdays only',
        now - 3 * hour,
      ),
      quest(
        'ql-stall',
        'Night market stall',
        'progress',
        3,
        ['Mina', 'Cole', 'Paz'],
        'first weekend',
        'permits printed',
        now - 2 * hour,
      ),
      quest(
        'ql-tiles',
        'Open map tiles',
        'done',
        1,
        ['Ash'],
        'first PR merged',
        'solo',
        now - hour,
      ),
    ],
  }
}
