import { afterEach, describe, expect, it, vi } from 'vitest'
import { setSetting, settingKey } from '@/core/settings-store'
import { seasonChoice } from '@/features/events'
import { newYear } from './new-year'

describe('new year logo', () => {
  afterEach(() => {
    document.body.replaceChildren()
    document.head.replaceChildren()
    document.documentElement.className = ''
    document.documentElement.removeAttribute('style')
    setSetting(settingKey.seasonEvent, seasonChoice.auto)
    vi.useRealTimers()
  })

  it('switches the site logo to the new year frames and puts it back', () => {
    vi.useFakeTimers()
    setSetting(settingKey.seasonEvent, seasonChoice.newYear)
    const logo = document.createElement('span')
    logo.className = 'ico_logo_default ico_logo_default_0'
    document.body.append(logo)

    const stop = newYear.start({
      onDom: (apply) => {
        apply()
        return () => {}
      },
    })

    expect(logo.className).toBe('ico_logo_newyear ico_logo_newyear_0')
    vi.advanceTimersByTime(10_000)
    expect(logo.classList.contains('ico_logo_newyear_1')).toBe(true)
    expect(logo.classList.contains('ico_logo_newyear_0')).toBe(false)

    setSetting(settingKey.seasonEvent, seasonChoice.off)
    expect(logo.className).toBe('ico_logo_default ico_logo_default_0')
    stop?.()
  })
})
