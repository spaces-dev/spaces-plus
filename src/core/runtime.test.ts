import type { Feature } from './feature'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { toggleId } from '@/types/toggles'
import { startRuntime } from './runtime'
import { setSetting } from './settings-store'

vi.mock('@zero-dependency/dom', () => ({
  observeElement: () => () => {},
}))

vi.mock('@zero-dependency/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@zero-dependency/utils')>()
  return {
    ...actual,
    debounce: (fn: () => void) => fn,
  }
})

function toggle(id: Feature['id'], start: Feature['start']): Feature {
  return { id, start }
}

describe('startRuntime', () => {
  afterEach(() => {
    setSetting(toggleId.readers, false)
    setSetting(toggleId.comments, false)
    setSetting(toggleId.scroll, false)
  })

  it('starts a feature only while its setting is on, and stops it when the setting turns off', () => {
    const start = vi.fn(() => vi.fn())
    const feature = toggle(toggleId.readers, start)

    startRuntime([feature])
    expect(start).not.toHaveBeenCalled()

    setSetting(toggleId.readers, true)
    expect(start).toHaveBeenCalledOnce()

    setSetting(toggleId.readers, false)
    const dispose = start.mock.results[0]?.value as ReturnType<typeof vi.fn>
    expect(dispose).toHaveBeenCalledOnce()
  })

  it('keeps the next feature running when an earlier start throws', () => {
    const broken = toggle(toggleId.comments, () => {
      throw new Error('broken feature')
    })
    const start = vi.fn()
    const healthy = toggle(toggleId.scroll, start)

    setSetting(toggleId.comments, true)
    setSetting(toggleId.scroll, true)
    startRuntime([broken, healthy])

    expect(start).toHaveBeenCalledOnce()
  })
})
