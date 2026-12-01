import { describe, expect, it } from 'vitest'
import { toggleId } from '@/types/toggles'
import { defaultSettings, mergeSettings } from './settings-store'

describe('mergeSettings', () => {
  it('merges a nested group and drops unknown keys', () => {
    const merged = mergeSettings({
      weatherSet: { city: 'Kazan', interval: 10 },
      readersd: true,
      unknown: true,
    })

    expect(merged.weatherSet.city).toBe('Kazan')
    expect(merged.weatherSet.interval).toBe(10)
    expect(merged.weatherSet.language).toBe(defaultSettings.weatherSet.language)
    expect(merged.weatherSet.key).toBe(defaultSettings.weatherSet.key)
    expect(merged[toggleId.readers]).toBe(true)
    expect(merged).not.toHaveProperty('unknown')
  })

  it('turns the background back on and clears its checks', () => {
    const merged = mergeSettings({
      [toggleId.background]: false,
      bodystyleSet: {
        url: 'https://example.test/bg.png',
        color: '#000000',
        urlchecked: true,
        colorchecked: true,
      },
    })

    expect(merged[toggleId.background]).toBe(true)
    expect(merged.bodystyleSet.url).toBe('https://example.test/bg.png')
    expect(merged.bodystyleSet.color).toBe('#000000')
    expect(merged.bodystyleSet.urlchecked).toBe(false)
    expect(merged.bodystyleSet.colorchecked).toBe(false)
  })

  it('returns defaults when the saved value is not a record', () => {
    expect(mergeSettings(null)).toEqual(defaultSettings)
    expect(mergeSettings('nope')).toEqual(defaultSettings)
  })
})
