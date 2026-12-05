import { afterEach, describe, expect, it } from 'vitest'
import { getSettings, setSetting, settingKey } from '@/core/settings-store'
import { seasonChoice } from '@/features/events'
import { eventPicker } from './page'

describe('eventPicker', () => {
  afterEach(() => {
    document.body.replaceChildren()
    setSetting(settingKey.seasonEvent, seasonChoice.auto)
  })

  it('uses the site popper and stores the picked event', () => {
    document.body.append(eventPicker())
    const toggle = document.querySelector<HTMLAnchorElement>('.sp-event .js-popper_open')
    const menu = document.querySelector<HTMLElement>('.sp-event .popper-dropdown')
    if (!toggle || !menu) throw new Error('Меню ивента не собралось')

    expect(toggle.textContent).toBe('Праздники')
    expect(toggle.dataset.popperId).toBe(menu.id)
    expect(toggle.dataset.popperClickedClass).toBe('')
    expect(menu.classList.contains('popper-dropdown')).toBe(true)
    expect(menu.dataset.popperFullWidth).toBe('false')
    expect(menu.dataset.popperPlacement).toBe('top-end')

    const items = [...menu.querySelectorAll<HTMLAnchorElement>('a.list-link')]
    expect(items.map(item => item.dataset.event)).toEqual([
      seasonChoice.auto,
      seasonChoice.halloween,
      seasonChoice.newYear,
      seasonChoice.off,
    ])
    expect(items[0]?.classList.contains('clicked')).toBe(true)
    expect(items[0]?.classList.contains('list-link_last')).toBe(false)
    expect(items[1]?.querySelector('.cnt')?.textContent).toBe('31 окт')
    expect(items[2]?.querySelector('.t.js-text')?.textContent).toBe('Новый год')
    expect(items[2]?.querySelector('.cnt')?.textContent).toBe('1 дек — 15 янв')
    expect(items[2]?.classList.contains('list-link_last')).toBe(false)
    expect(items[3]?.querySelector('.t.js-text')?.textContent).toBe('Выключено')
    expect(items[3]?.classList.contains('list-link_last')).toBe(true)

    items[2]?.click()
    expect(menu.querySelector('.js-popper_close')).toBeNull()
    expect(getSettings().seasonEvent).toBe(seasonChoice.newYear)
    expect(menu.parentElement).toBe(document.querySelector('.sp-event'))
  })

  it('marks the current event when the menu opens', () => {
    setSetting(settingKey.seasonEvent, seasonChoice.halloween)
    document.body.append(eventPicker())
    const menu = document.querySelector<HTMLElement>('.popper-dropdown')
    const items = [...document.querySelectorAll<HTMLAnchorElement>('a.list-link')]
    menu?.dispatchEvent(new Event('popper:beforeOpen'))

    expect(items[0]?.classList.contains('clicked')).toBe(false)
    expect(items[1]?.classList.contains('clicked')).toBe(true)
  })
})
