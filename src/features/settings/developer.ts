import { el } from '@zero-dependency/dom'
import { byId } from '@/core/dom'
import { log } from '@/core/log'
import { backupFlag, baseUrl, changelogFlag, queryFlag } from '@/core/site'
import { textCookie } from '@/core/site-cookie'
import { settingsDom } from './ids'

const testersPath = '/ajax/soo/testersofficial/'
const joinMark = '/comm/join/testersofficial'
const leaveMark = '/comm/leave/?Comm=248795'
const sidebarLink = 'a[href*="/soo/testersofficial"]'
const linkClass = 'list-link list-link-darkblue c-darkblue no_ajax'

const sandboxCookie = 'sandbox'
const sandboxBeta = 'beta'

const betaOnPath = '/sbox/beta/'
const betaOffPath = '/sbox/beta/exit/'

const consoleCookie = 'spaces_js_console'
const consoleOn = '1'

export const developerCardId = 'SP_PLUS_DEV'

export type TesterMembership = 'member' | 'outsider' | 'unknown'

type SiteCookieName = typeof sandboxCookie | typeof consoleCookie

const siteCookies = textCookie<Record<SiteCookieName, string>>()

let membership: Promise<TesterMembership> | null = null

export function testerMembership(html: string): TesterMembership {
  if (html.includes(leaveMark)) return 'member'
  if (html.includes(joinMark)) return 'outsider'
  return 'unknown'
}

export function ajaxContent(page: unknown) {
  if (!page || typeof page !== 'object') return null
  const content = (page as { content?: unknown }).content
  if (typeof content !== 'string' || !content) return null
  return content
}

export function clearTesterStatus() {
  membership = null
}

export function betaEnabled() {
  return siteCookies.get(sandboxCookie) === sandboxBeta
}

export function consoleEnabled() {
  return siteCookies.get(consoleCookie) === consoleOn
}

function flip(name: SiteCookieName, on: string, enabled: boolean) {
  if (enabled) {
    siteCookies.remove(name)
    return
  }
  siteCookies.set(name, on)
}

function betaPath(enabled: boolean) {
  if (enabled) return betaOffPath
  return betaOnPath
}

function acceptedBetaResponse(response: Response) {
  if (response.type === 'opaqueredirect') return true
  if (response.status === 418) return true
  return response.ok
}

// Куку sandbox пишет сервер. /sbox/beta/ включает её, /sbox/beta/exit/ очищает.
// Стирание document.cookie не держится: следующая загрузка ставит beta снова.
export function toggleBeta() {
  return fetch(betaPath(betaEnabled()), {
    credentials: 'same-origin',
    redirect: 'manual',
  }).then(async (response) => {
    await response.body?.cancel()
    if (acceptedBetaResponse(response)) return
    throw new Error('beta toggle failed')
  })
}

export function toggleConsole() {
  flip(consoleCookie, consoleOn, consoleEnabled())
}

function listedInSidebar(root: ParentNode = document) {
  const links = root.querySelectorAll<HTMLAnchorElement>(sidebarLink)
  return [...links].some(link => link.closest('.sidebar-item'))
}

async function fetchGroupPage() {
  const response = await fetch(`${baseUrl}${testersPath}`)
  if (!response.ok) throw new Error('tester group request failed')
  const html = ajaxContent(await response.json())
  if (!html) throw new Error('tester group request failed')
  return html
}

function readTesterStatus(readGroup: () => Promise<string>) {
  if (listedInSidebar()) return Promise.resolve<TesterMembership>('member')
  membership ??= readGroup()
    .then(testerMembership)
    .catch((error: unknown) => {
      membership = null
      log.error('developer', error)
      return 'unknown' as const
    })
  return membership
}

function onDeveloperScreen() {
  if (queryFlag(backupFlag) === '1') return false
  if (queryFlag(changelogFlag) === '1') return false
  return Boolean(byId(settingsDom.misc))
}

function choiceLabel(name: string, enabled: boolean) {
  const state = enabled ? 'Да' : 'Нет'
  return `${name}: ${state}`
}

function developerLink(name: string, enabled: boolean, toggle: () => void | Promise<void>) {
  const link = el('a', {
    href: '#',
    className: linkClass,
    textContent: choiceLabel(name, enabled),
  })
  link.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    Promise.resolve(toggle()).then(() => {
      location.reload()
    }).catch((error: unknown) => {
      log.error('developer', error)
    })
  })
  return link
}

function developerCard() {
  const title = el('div', {
    className: 'b-title__item',
    textContent: 'Режим разработчика',
  })
  const heading = el('div', {
    className: 'b-title cl b-title_center b-title_first oh',
  }, title)
  const list = el('div', { className: 'list f-c_fll' })
  list.append(
    developerLink('Бета песочница', betaEnabled(), toggleBeta),
    developerLink('JS консоль', consoleEnabled(), toggleConsole),
  )
  const content = el('div', { className: 'content' }, list)
  return el('div', {
    id: developerCardId,
    className: 'widgets-group widgets-group_top js-container__block sp-plus-extra',
  }, [heading, content])
}

export async function mountDeveloperTools(readGroup: () => Promise<string> = fetchGroupPage) {
  try {
    const status = await readTesterStatus(readGroup)
    if (listedInSidebar()) return
    if (status !== 'outsider') return
    if (!onDeveloperScreen()) return
    const misc = byId(settingsDom.misc)
    if (!misc || byId(developerCardId)) return
    misc.before(developerCard())
  } catch (error) {
    log.error('developer', error)
  }
}
