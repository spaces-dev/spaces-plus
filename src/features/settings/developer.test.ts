import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ajaxContent,
  betaEnabled,
  clearTesterStatus,
  consoleEnabled,
  developerCardId,
  mountDeveloperTools,
  testerMembership,
  toggleBeta,
  toggleConsole,
} from './developer'
import { settingsDom } from './ids'

const memberHtml = '<a href="https://spaces.im/comm/leave/?Comm=248795&amp;Link_id=1">Покинуть</a>'
const outsiderHtml = '<a href="https://spaces.im/comm/join/testersofficial/?CK=1">Вступить</a>'

function placeMisc() {
  document.body.innerHTML = `<div id="${settingsDom.misc}"></div>`
}

function developerCard() {
  return document.getElementById(developerCardId)
}

function clearCookie(name: string) {
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`
}

function resetCookies() {
  clearCookie('sandbox')
  if (consoleEnabled()) toggleConsole()
}

function fakeResponse(status: number, type = 'basic') {
  return {
    status,
    ok: status >= 200 && status < 300,
    type,
    body: null,
  } as Response
}

async function flush() {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

describe('testerMembership', () => {
  it('reads a member from the leave link', () => {
    expect(testerMembership(memberHtml)).toBe('member')
  })

  it('reads an outsider from the join link', () => {
    expect(testerMembership(outsiderHtml)).toBe('outsider')
  })

  it('ignores a page without either link', () => {
    expect(testerMembership('<div>Тестеры</div>')).toBe('unknown')
  })

  it('keeps a member when the join link is also present', () => {
    expect(testerMembership(`${memberHtml}${outsiderHtml}`)).toBe('member')
  })

  it('reads the group html from the ajax page', () => {
    expect(ajaxContent({ content: outsiderHtml })).toBe(outsiderHtml)
    expect(ajaxContent({})).toBeNull()
    expect(ajaxContent(null)).toBeNull()
  })
})

describe('developer cookies', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    resetCookies()
  })

  it('reads beta from sandbox=beta', () => {
    expect(betaEnabled()).toBe(false)
    document.cookie = 'sandbox=beta; path=/'
    expect(betaEnabled()).toBe(true)
    document.cookie = 'sandbox=; path=/'
    expect(betaEnabled()).toBe(false)
  })

  it('asks the site to enter beta', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(fakeResponse(418))
    await toggleBeta()
    expect(fetchMock).toHaveBeenCalledWith('/sbox/beta/', {
      credentials: 'same-origin',
      redirect: 'manual',
    })
  })

  it('asks the site to leave beta', async () => {
    document.cookie = 'sandbox=beta; path=/'
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(fakeResponse(0, 'opaqueredirect'))
    await toggleBeta()
    expect(fetchMock).toHaveBeenCalledWith('/sbox/beta/exit/', {
      credentials: 'same-origin',
      redirect: 'manual',
    })
  })

  it('rejects a failed beta response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(fakeResponse(500))
    await expect(toggleBeta()).rejects.toThrow('beta toggle failed')
  })

  it('turns the console on and off through spaces_js_console=1', () => {
    expect(consoleEnabled()).toBe(false)
    toggleConsole()
    expect(consoleEnabled()).toBe(true)
    toggleConsole()
    expect(consoleEnabled()).toBe(false)
  })
})

describe('mountDeveloperTools', () => {
  afterEach(() => {
    clearTesterStatus()
    document.body.innerHTML = ''
    window.history.pushState({}, '', '/')
    resetCookies()
  })

  it('does not fetch when the sidebar already lists the group', async () => {
    document.body.innerHTML = `
      <div class="sidebar-item"><a href="/soo/testersofficial/">Тестеры</a></div>
      <div id="${settingsDom.misc}"></div>
    `
    const readGroup = vi.fn(async () => outsiderHtml)
    await mountDeveloperTools(readGroup)
    expect(readGroup).not.toHaveBeenCalled()
    expect(developerCard()).toBeNull()
  })

  it('does not treat a content link as membership', async () => {
    document.body.innerHTML = `
      <a href="/soo/testersofficial/">Тестеры</a>
      <div id="${settingsDom.misc}"></div>
    `
    await mountDeveloperTools(async () => outsiderHtml)
    expect(developerCard()).not.toBeNull()
  })

  it('renders the card for an outsider before the misc block', async () => {
    placeMisc()
    document.cookie = 'sandbox=beta; path=/'
    await mountDeveloperTools(async () => outsiderHtml)
    const card = developerCard()
    expect(card?.nextElementSibling).toBe(document.getElementById(settingsDom.misc))
    expect(card?.classList.contains('sp-plus-extra')).toBe(true)
    expect(card?.textContent).toContain('Режим разработчика')
    expect(card?.textContent).toContain('Бета песочница: Да')
    expect(card?.textContent).toContain('JS консоль: Нет')
  })

  it('skips members and unknown pages', async () => {
    placeMisc()
    await mountDeveloperTools(async () => memberHtml)
    expect(developerCard()).toBeNull()
    clearTesterStatus()
    await mountDeveloperTools(async () => '<div></div>')
    expect(developerCard()).toBeNull()
  })

  it('hides the card when the group page fails', async () => {
    placeMisc()
    await mountDeveloperTools(async () => {
      throw new Error('offline')
    })
    expect(developerCard()).toBeNull()
  })

  it('fetches the group once', async () => {
    placeMisc()
    const readGroup = vi.fn(async () => outsiderHtml)
    await mountDeveloperTools(readGroup)
    await mountDeveloperTools(readGroup)
    expect(readGroup).toHaveBeenCalledTimes(1)
    expect(document.querySelectorAll(`#${developerCardId}`)).toHaveLength(1)
  })

  it('does not insert the card on a settings subview', async () => {
    placeMisc()
    window.history.pushState({}, '', '/settings/?sp_plus_settings=1&sp_backup=1')
    await mountDeveloperTools(async () => outsiderHtml)
    expect(developerCard()).toBeNull()
    clearTesterStatus()
    window.history.pushState({}, '', '/settings/?sp_plus_settings=1&sp_changelog=1')
    await mountDeveloperTools(async () => outsiderHtml)
    expect(developerCard()).toBeNull()
  })

  it('reloads after the site accepts a beta switch', async () => {
    placeMisc()
    const reload = vi.spyOn(location, 'reload').mockImplementation(() => {})
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(fakeResponse(418))
    await mountDeveloperTools(async () => outsiderHtml)
    const link = developerCard()?.querySelector('a')
    link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await flush()
    expect(fetchMock).toHaveBeenCalledWith('/sbox/beta/', expect.anything())
    expect(reload).toHaveBeenCalledOnce()
    reload.mockRestore()
    fetchMock.mockRestore()
  })

  it('stays on the page when beta toggle fails', async () => {
    placeMisc()
    const reload = vi.spyOn(location, 'reload').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(fakeResponse(500))
    await mountDeveloperTools(async () => outsiderHtml)
    const link = developerCard()?.querySelector('a')
    link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await flush()
    expect(reload).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })
})
