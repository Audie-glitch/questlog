import { useEffect, useMemo, useRef, useState } from 'react'
import {
  addQuest,
  advanceMilestone,
  checkMilestone,
  countsOf,
  dropQuest,
  headerTotals,
  makeQuest,
  seatMember,
  setStatus,
  sortQuests,
  unseatMember,
} from './engine'
import { sampleState } from './sample'
import { STORAGE_KEY, loadState, saveState } from './storage'
import { STATUSES, STATUS_LABEL, emptyState, isNonempty, type Status } from './types'
import './App.css'

type Pending = { kind: 'none' } | { kind: 'clear' } | { kind: 'remove'; id: string }

type Notice = { text: string; tone: 'warn' | 'ok' } | null

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#101820" />
      <path d="M6.4 6.2h19.2l-2.15 3.85H8.55z" fill="#e0b060" />
      <path d="M16 10.05v1.55" stroke="#e0b060" strokeWidth="1.15" strokeLinecap="round" />
      <circle cx="16" cy="18.15" r="9.05" fill="#243632" stroke="#c9a45c" strokeWidth="1.2" />
      <circle cx="16" cy="18.15" r="7.15" fill="#1a2c2a" stroke="#8a7040" strokeWidth="0.55" />
      <path d="M9.2 23.4 20.35 11.85" stroke="#d08858" strokeWidth="1.75" strokeLinecap="round" />
      <rect
        x="19.05"
        y="9.35"
        width="4.35"
        height="2.85"
        rx="0.45"
        transform="rotate(-46 21.22 10.77)"
        fill="#e0b060"
      />
      <path d="M10.85 11.55 21.9 23.15" stroke="#8aa8a4" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="10.15" cy="10.75" r="1.75" fill="none" stroke="#8aa8a4" strokeWidth="1.25" />
      <path d="M16 14.35 18.35 17.35 16 21.55 13.65 17.35Z" fill="#3ec8a8" stroke="#b8fff0" strokeWidth="0.7" />
      <circle cx="16" cy="17.2" r="0.55" fill="#e8fff8" />
    </svg>
  )
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [pending, setPending] = useState<Pending>({ kind: 'none' })
  const [notice, setNotice] = useState<Notice>(null)
  const [title, setTitle] = useState('')
  const [seats, setSeats] = useState('2')
  const [milestone, setMilestone] = useState('')
  const [note, setNote] = useState('')
  const [status, setComposerStatus] = useState<Status>('recruiting')
  const [drafts, setDrafts] = useState<Record<string, { name: string; next: string }>>({})
  const pendingRef = useRef<Pending>({ kind: 'none' })
  const counts = useMemo(() => countsOf(state), [state])
  const visible = useMemo(() => sortQuests(state.quests), [state.quests])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    if (pending.kind === 'none') return
    const timer = window.setTimeout(() => {
      pendingRef.current = { kind: 'none' }
      setPending({ kind: 'none' })
    }, 20000)
    return () => window.clearTimeout(timer)
  }, [pending])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  function flash(text: string, tone: 'warn' | 'ok' = 'warn') {
    setNotice({ text, tone })
  }

  function resetPending() {
    pendingRef.current = { kind: 'none' }
    setPending({ kind: 'none' })
  }

  function draftOf(id: string) {
    return drafts[id] ?? { name: '', next: '' }
  }

  function patchDraft(id: string, patch: Partial<{ name: string; next: string }>) {
    setDrafts((prev) => ({ ...prev, [id]: { ...draftOf(id), ...patch } }))
  }

  function loadSample() {
    setState(sampleState())
    setTitle('')
    setSeats('2')
    setMilestone('')
    setNote('')
    setComposerStatus('recruiting')
    setDrafts({})
    resetPending()
    flash('Sample board loaded. 3 quests · 1 recruiting.', 'ok')
  }

  function requestClear() {
    if (!isNonempty(state)) return
    pendingRef.current = { kind: 'clear' }
    setPending({ kind: 'clear' })
    flash('Click Empty board to clear.')
  }

  function confirmClear(event?: { preventDefault?: () => void }) {
    event?.preventDefault?.()
    setState(emptyState())
    setTitle('')
    setSeats('2')
    setMilestone('')
    setNote('')
    setComposerStatus('recruiting')
    setDrafts({})
    pendingRef.current = { kind: 'none' }
    setPending({ kind: 'none' })
    flash('Board emptied.', 'ok')
  }

  function requestRemove(id: string) {
    if (pendingRef.current.kind === 'remove' && pendingRef.current.id === id) {
      setState((prev) => dropQuest(prev, id))
      resetPending()
      return
    }
    pendingRef.current = { kind: 'remove', id }
    setPending({ kind: 'remove', id })
  }

  function submitQuest() {
    const want = Number.parseInt(seats, 10)
    const quest = makeQuest(title, Number.isFinite(want) ? want : 2, milestone, note, status)
    if (!quest) {
      flash('Name the quest first.')
      return
    }
    setState((prev) => addQuest(prev, quest))
    setTitle('')
    setMilestone('')
    setNote('')
    flash(`${quest.title} is on the board.`, 'ok')
  }

  function seatOn(id: string) {
    const name = draftOf(id).name
    if (!name.trim()) {
      flash('Type a party name first.')
      return
    }
    setState((prev) => seatMember(prev, id, name))
    patchDraft(id, { name: '' })
  }

  function unseatOn(id: string, name: string) {
    setState((prev) => unseatMember(prev, id, name))
  }

  function checkOn(id: string) {
    setState((prev) => checkMilestone(prev, id))
  }

  function advanceOn(id: string) {
    const next = draftOf(id).next
    if (!next.trim()) {
      flash('Type the next milestone first.')
      return
    }
    setState((prev) => advanceMilestone(prev, id, next))
    patchDraft(id, { next: '' })
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <Mark />
          <div>
            <h1>QuestLog</h1>
            <p className="tag">Find a party.</p>
          </div>
        </div>
        <div className="tools">
          <button type="button" className="ghost" data-testid="sample" onClick={loadSample}>
            Sample
          </button>
          <button
            type="button"
            className="ghost danger"
            data-testid="clear"
            disabled={!isNonempty(state)}
            onClick={requestClear}
          >
            Clear
          </button>
        </div>
      </header>

      <p className="blurb">
        Post a real-life project, name the current milestone, and seat the party you need. Not a
        casual promise log. Not a prereq tree. Stays on this machine under {STORAGE_KEY}.
      </p>

      {pending.kind === 'clear' ? (
        <button
          type="button"
          className="empty-bar"
          data-testid="empty-board"
          onMouseDown={confirmClear}
          onPointerDown={confirmClear}
          onClick={confirmClear}
        >
          Empty board
        </button>
      ) : notice ? (
        <div className={`notice ${notice.tone}`}>{notice.text}</div>
      ) : null}

      {pending.kind === 'clear' && notice ? (
        <button
          type="button"
          className={`notice ${notice.tone}`}
          data-testid="empty-board-hint"
          onMouseDown={confirmClear}
          onPointerDown={confirmClear}
          onClick={confirmClear}
        >
          {notice.text}
        </button>
      ) : null}

      <ul className="counts" aria-label={headerTotals(counts)} data-testid="counts">
        <li className="quests">
          <strong data-testid="count-quests">{counts.quests}</strong>{' '}
          {counts.quests === 1 ? 'quest' : 'quests'}
        </li>
        <li className="recruiting">
          <strong data-testid="count-recruiting">{counts.recruiting}</strong> recruiting
        </li>
      </ul>

      <section className="composer">
        <p className="kicker">Post a quest</p>
        <p className="hint tight">
          Title, seats wanted, one current milestone, optional note. Seat names on the card.
        </p>
        <form
          className="gate-form"
          onSubmit={(event) => {
            event.preventDefault()
            submitQuest()
          }}
        >
          <label>
            Title
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Build the shed"
              data-testid="title"
            />
          </label>
          <label>
            Seats wanted
            <input
              type="number"
              min={1}
              step={1}
              value={seats}
              onChange={(event) => setSeats(event.target.value)}
              data-testid="seats"
            />
          </label>
          <label>
            Current milestone
            <input
              type="text"
              value={milestone}
              onChange={(event) => setMilestone(event.target.value)}
              placeholder="raise the frame"
              data-testid="milestone"
            />
          </label>
          <label>
            Note
            <input
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Saturdays only"
              data-testid="note"
            />
          </label>
          <div>
            <p className="kicker">Status</p>
            <div className="chips" role="group" aria-label="Status">
              {STATUSES.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`chip ${option}${status === option ? ' on' : ''}`}
                  data-testid={`status-${option}`}
                  onClick={() => setComposerStatus(option)}
                >
                  {STATUS_LABEL[option]}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="solid wide" data-testid="post" disabled={!title.trim()}>
            Post quest
          </button>
        </form>
      </section>

      <section className="section">
        <div className="section-head">
          <p className="kicker">The board</p>
          <p className="hint">Seat a name. Check or advance the milestone. Two-click remove.</p>
        </div>
        {visible.length === 0 ? (
          <p className="empty">Nothing on the board yet. Load the sample or post a quest above.</p>
        ) : (
          <ul className="list" data-testid="list">
            {visible.map((quest) => {
              const armed = pending.kind === 'remove' && pending.id === quest.id
              const draft = draftOf(quest.id)
              return (
                <li key={quest.id}>
                  <div
                    className={`card ${quest.status}`}
                    data-testid={`item-${quest.id}`}
                    data-status={quest.status}
                    data-seats={`${quest.party.length}/${quest.seatsWant}`}
                  >
                    <div className="card-head">
                      <div>
                        <h2>{quest.title}</h2>
                        <div className="meta">
                          <p className={`badge ${quest.status}`}>{STATUS_LABEL[quest.status]}</p>
                          <p className="seats" data-testid={`seats-${quest.id}`}>
                            {quest.party.length}/{quest.seatsWant}
                          </p>
                        </div>
                        {quest.milestone ? (
                          <p
                            className={`milestone${quest.milestoneDone ? ' checked' : ''}`}
                            data-testid={`milestone-${quest.id}`}
                          >
                            {quest.milestone}
                          </p>
                        ) : (
                          <p className="milestone">No milestone yet.</p>
                        )}
                        {quest.note ? <p className="note">{quest.note}</p> : null}
                      </div>
                      <div className="row-actions">
                        <button
                          type="button"
                          className={`tiny danger${armed ? ' warn' : ''}`}
                          data-testid={`remove-${quest.id}`}
                          onClick={() => requestRemove(quest.id)}
                        >
                          {armed ? 'Sure?' : 'Remove'}
                        </button>
                      </div>
                    </div>
                    <div className="chips" role="group" aria-label={`${quest.title} status`}>
                      {STATUSES.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={`chip ${option}${quest.status === option ? ' on' : ''}`}
                          data-testid={`status-${quest.id}-${option}`}
                          onClick={() => setState((prev) => setStatus(prev, quest.id, option))}
                        >
                          {STATUS_LABEL[option]}
                        </button>
                      ))}
                    </div>
                    <div className="party" data-testid={`party-${quest.id}`}>
                      {quest.party.length === 0 ? (
                        <p className="hint">No one seated yet.</p>
                      ) : (
                        quest.party.map((name) => (
                          <button
                            key={name}
                            type="button"
                            className="member"
                            data-testid={`unseat-${quest.id}-${name}`}
                            onClick={() => unseatOn(quest.id, name)}
                          >
                            {name} ×
                          </button>
                        ))
                      )}
                    </div>
                    <div className="card-tools">
                      <form
                        className="inline-form"
                        onSubmit={(event) => {
                          event.preventDefault()
                          seatOn(quest.id)
                        }}
                      >
                        <input
                          type="text"
                          value={draft.name}
                          onChange={(event) => patchDraft(quest.id, { name: event.target.value })}
                          placeholder="party name"
                          data-testid={`seat-name-${quest.id}`}
                        />
                        <button type="submit" className="tiny seat" data-testid={`seat-${quest.id}`}>
                          Seat
                        </button>
                      </form>
                      <form
                        className="inline-form"
                        onSubmit={(event) => {
                          event.preventDefault()
                          advanceOn(quest.id)
                        }}
                      >
                        <input
                          type="text"
                          value={draft.next}
                          onChange={(event) => patchDraft(quest.id, { next: event.target.value })}
                          placeholder="next milestone"
                          data-testid={`next-milestone-${quest.id}`}
                        />
                        <button
                          type="submit"
                          className="tiny advance"
                          data-testid={`advance-${quest.id}`}
                        >
                          Advance
                        </button>
                      </form>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="tiny check"
                          data-testid={`check-${quest.id}`}
                          onClick={() => checkOn(quest.id)}
                        >
                          {quest.milestoneDone ? 'Uncheck' : 'Check'}
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="foot">Local only. No login, no cloud, no maps, no chat. Find a party.</p>
    </div>
  )
}
