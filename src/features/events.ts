import type { SeasonChoice, SeasonEventId } from '@/types/settings'
import { getSettings } from '@/core/settings-store'

export const seasonChoice = {
  auto: 'auto',
  off: 'off',
  halloween: 'halloween',
  newYear: 'new-year',
} as const satisfies Record<string, SeasonChoice>

interface SeasonDate {
  month: number
  day: number
}

interface SeasonSpec {
  id: SeasonEventId
  title: string
  span: string
  from: SeasonDate
  to: SeasonDate
}

const seasons: readonly SeasonSpec[] = [
  {
    id: seasonChoice.halloween,
    title: 'Хеллоуин',
    span: '31 окт',
    from: { month: 10, day: 31 },
    to: { month: 10, day: 31 },
  },
  {
    id: seasonChoice.newYear,
    title: 'Новый год',
    span: '1 дек — 15 янв',
    from: { month: 12, day: 1 },
    to: { month: 1, day: 15 },
  },
]

export interface SeasonEvent {
  id: SeasonEventId
  title: string
  span: string
  inSeason: (now: Date) => boolean
}

function covers(now: Date, from: SeasonDate, to: SeasonDate) {
  const month = now.getMonth() + 1
  const day = now.getDate()
  const afterStart = month > from.month || (month === from.month && day >= from.day)
  const beforeEnd = month < to.month || (month === to.month && day <= to.day)
  const wraps = from.month > to.month || (from.month === to.month && from.day > to.day)
  return wraps ? afterStart || beforeEnd : afterStart && beforeEnd
}

export const seasonEvents: readonly SeasonEvent[] = seasons.map(season => ({
  id: season.id,
  title: season.title,
  span: season.span,
  inSeason: now => covers(now, season.from, season.to),
}))

const knownChoices = new Set<string>(Object.values(seasonChoice))

export function chosenEvent(): SeasonChoice {
  const value = getSettings().seasonEvent
  if (knownChoices.has(value)) return value
  return seasonChoice.auto
}

export function runningEvent(now = new Date()): SeasonEventId | null {
  const picked = chosenEvent()
  if (picked === seasonChoice.off) return null
  if (picked !== seasonChoice.auto) return picked
  return seasonEvents.find(event => event.inSeason(now))?.id ?? null
}
