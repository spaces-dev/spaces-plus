import { afterEach, describe, expect, it, vi } from 'vitest'
import { siteCheckbox } from '@/core/checkbox'
import { setSetting, settingEnabled } from '@/core/settings-store'
import { toggleId } from '@/types/toggles'
import { hiddenRightbar } from './hidden-rightbar'
import { watchSettings } from './settings/page'
import { weatherWidget } from './weather'

vi.mock('@/core/modals', () => ({
  modalMessage: vi.fn(),
  notice: { close: true, timer: 5 },
}))

describe('hidden rightbar', () => {
  let stop = () => {}

  afterEach(() => {
    stop()
    stop = () => {}
    document.body.innerHTML = ''
    setSetting(toggleId.weather, false)
    setSetting(toggleId.rightbar, false)
  })

  it('turns weather off in settings and on the open settings controls', () => {
    setSetting(toggleId.weather, true)
    const { input, label } = siteCheckbox(toggleId.weather, true)
    const options = document.createElement('div')
    options.id = weatherWidget.optionsId ?? ''
    document.body.append(label, options)
    stop = watchSettings([weatherWidget])

    hiddenRightbar.onToggle?.(true)

    expect(settingEnabled(toggleId.weather)).toBe(false)
    expect(input.checked).toBe(false)
    expect(label.classList.contains('form-checkbox_checked')).toBe(false)
    expect(options.isConnected).toBe(false)
  })
})
