import { afterEach, describe, expect, it, vi } from 'vitest'
import { pageWindow, readPage } from './site'

describe('page window', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete (window as Window & { spProbe?: string }).spProbe
  })

  it('uses window when unsafeWindow is closed', () => {
    vi.stubGlobal('unsafeWindow', undefined)
    Object.defineProperty(globalThis, 'unsafeWindow', {
      configurable: true,
      get() {
        throw new Error('closed')
      },
    })

    expect(pageWindow()).toBe(window)
  })

  it('prefers the page window and still reads a sandbox value first', () => {
    const page = { spProbe: 'page' } as Window & { spProbe?: string }
    vi.stubGlobal('unsafeWindow', page)
    ;(window as Window & { spProbe?: string }).spProbe = 'sandbox'

    expect(pageWindow()).toBe(page)
    expect(readPage(win => (win as Window & { spProbe?: string }).spProbe)).toBe('sandbox')

    delete (window as Window & { spProbe?: string }).spProbe
    expect(readPage(win => (win as Window & { spProbe?: string }).spProbe)).toBe('page')
  })
})
