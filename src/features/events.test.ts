import { afterEach, describe, expect, it } from 'vitest'
import { setSetting, settingKey } from '@/core/settings-store'
import { runningEvent, seasonChoice } from './events'

describe('runningEvent', () => {
  afterEach(() => {
    setSetting(settingKey.seasonEvent, seasonChoice.auto)
  })

  it('follows the calendar when the choice is auto', () => {
    expect(runningEvent(new Date(2026, 9, 30))).toBeNull()
    expect(runningEvent(new Date(2026, 9, 31))).toBe(seasonChoice.halloween)
    expect(runningEvent(new Date(2026, 10, 1))).toBeNull()
    expect(runningEvent(new Date(2026, 11, 1))).toBe(seasonChoice.newYear)
    expect(runningEvent(new Date(2026, 11, 31))).toBe(seasonChoice.newYear)
    expect(runningEvent(new Date(2027, 0, 1))).toBe(seasonChoice.newYear)
    expect(runningEvent(new Date(2027, 0, 15))).toBe(seasonChoice.newYear)
    expect(runningEvent(new Date(2027, 0, 16))).toBeNull()
  })

  it('keeps a picked event outside its season', () => {
    setSetting(settingKey.seasonEvent, seasonChoice.halloween)
    expect(runningEvent(new Date(2026, 11, 5))).toBe(seasonChoice.halloween)

    setSetting(settingKey.seasonEvent, seasonChoice.newYear)
    expect(runningEvent(new Date(2026, 9, 31))).toBe(seasonChoice.newYear)
  })

  it('stays off inside a season when holidays are disabled', () => {
    setSetting(settingKey.seasonEvent, seasonChoice.off)
    expect(runningEvent(new Date(2026, 9, 31))).toBeNull()
    expect(runningEvent(new Date(2026, 11, 5))).toBeNull()
  })
})
