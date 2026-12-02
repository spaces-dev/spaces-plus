import { el } from '@zero-dependency/dom'
import { classes } from './dom'

interface MessageOptions {
  close?: boolean
  timer?: number
  onShow?: (container: HTMLElement) => void
}

export interface ConfirmOptions {
  accept: string
  warn?: boolean
}

export interface ProgressDialog {
  update: (text: string) => void
  close: () => void
}

const msPerSecond = 1000
const fadeMs = 400
const noticeSeconds = { brief: 3, normal: 5 } as const
const titleDomId = 'SP_PLUS_DIALOG_TITLE'

export const dialogId = {
  alert: 'SP_PLUS_ALERT',
  confirm: 'SP_PLUS_CONFIRM',
} as const

const dialogSelector = `#${dialogId.alert}, #${dialogId.confirm}`
const dialogBodyClass = 'content-item3 wbg oh'
const fadeInClass = 'fadeIn'
const fadeOutClass = 'fadeOut'

export const alertContentSelector = `#${dialogId.alert} > .content-item3`
export const quietButtonClass = 'btn btn_white btn_input right sp-dialog__btn'
export const attentionTitle = 'Внимание!'
export const closable = { close: true } as const
export const notice = { close: true, timer: noticeSeconds.normal } as const
export const briefNotice = { close: true, timer: noticeSeconds.brief } as const

const queue: Array<() => void> = []
let active = false
let returnFocus: HTMLElement | null = null
let hideTimer = 0

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const currentDialog = () => document.querySelector<HTMLDialogElement>(dialogSelector)

function rememberFocus() {
  if (returnFocus) return
  const activeNode = document.activeElement
  if (activeNode instanceof HTMLElement && !activeNode.closest(dialogSelector)) returnFocus = activeNode
}

function restoreFocus() {
  const target = returnFocus
  returnFocus = null
  target?.focus()
}

function clearHideTimer() {
  if (!hideTimer) return
  window.clearTimeout(hideTimer)
  hideTimer = 0
}

function flush() {
  if (active) return
  const render = queue.shift()
  if (!render) {
    restoreFocus()
    return
  }
  rememberFocus()
  active = true
  render()
}

function enqueue(render: () => void) {
  queue.push(render)
  flush()
}

function focusInside(dialog: HTMLElement) {
  const target = dialog.querySelector<HTMLElement>('[data-sp-focus]')
  if (target) {
    target.focus()
    return
  }
  dialog.tabIndex = -1
  dialog.focus()
}

function mount(dialog: HTMLDialogElement) {
  document.body.append(dialog)
  try {
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
  } catch {
    dialog.setAttribute('open', '')
  }
  focusInside(dialog)
}

function fadeWillRun(modal: HTMLElement) {
  if (prefersStill()) return false
  const name = getComputedStyle(modal).animationName
  return name !== '' && name !== 'none'
}

function closeModal() {
  const modal = currentDialog()
  if (!modal) {
    active = false
    flush()
    return
  }
  if (modal.dataset.closing === '1') return
  modal.dataset.closing = '1'
  clearHideTimer()

  let settled = false
  const finish = () => {
    if (settled) return
    settled = true
    if (modal.open && typeof modal.close === 'function') modal.close()
    modal.remove()
    active = false
    flush()
  }

  if (!fadeWillRun(modal)) {
    finish()
    return
  }

  modal.classList.remove(fadeInClass)
  modal.classList.add(fadeOutClass)
  const timer = window.setTimeout(finish, fadeMs)
  modal.addEventListener('animationend', () => {
    window.clearTimeout(timer)
    finish()
  }, { once: true })
}

export function removeAlert() {
  if (document.getElementById(dialogId.alert)) closeModal()
}

function createDialog(id: string, extra: string | undefined, dismiss: () => void) {
  const container = el('dialog', {
    id,
    className: classes('widgets-group', 'sp-dialog', extra, prefersStill() ? undefined : fadeInClass),
  })
  container.setAttribute('aria-labelledby', titleDomId)
  container.addEventListener('cancel', (event) => {
    event.preventDefault()
    dismiss()
  })
  container.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    dismiss()
  })
  container.addEventListener('click', (event) => {
    if (event.target !== container) return
    dismiss()
  })
  return container
}

const actions = (...buttons: HTMLElement[]) => el('div', { className: 'pad_t_a sp-dialog__actions' }, buttons)

export function modalMessage(title: string, content: string, options: MessageOptions = {}) {
  const { close = true, timer, onShow } = options
  enqueue(() => {
    const container = createDialog(dialogId.alert, 'w400', closeModal)
    const body = el('div', { className: dialogBodyClass })
    body.append(
      el('div', { id: titleDomId, className: 'sp-dialog__title', textContent: title }),
      el('div', {
        className: 'sp-dialog__text grey',
        innerHTML: content,
      }),
    )
    container.append(body)
    if (close) container.append(closeButton())
    mount(container)
    onShow?.(container)
    if (timer === undefined) return
    hideTimer = window.setTimeout(() => {
      hideTimer = 0
      closeModal()
    }, timer * msPerSecond)
  })
}

export function modalConfirm(text: string, options: ConfirmOptions, callback: () => void) {
  const { accept, warn = false } = options
  enqueue(() => {
    const container = createDialog(dialogId.confirm, undefined, closeModal)
    const body = el('div', { className: dialogBodyClass })
    body.append(el('div', { id: titleDomId, className: 'sp-dialog__title', innerHTML: text }))
    if (warn) {
      body.append(el('div', {
        className: 'sp-dialog__text grey',
        textContent: 'Это действие нельзя будет отменить.',
      }))
    }
    const acceptBtn = el('button', {
      type: 'button',
      className: 'btn btn_red btn_input',
      textContent: accept,
    })
    const cancelBtn = el('button', {
      type: 'button',
      className: quietButtonClass,
      textContent: 'Отмена',
    })
    cancelBtn.dataset.spFocus = '1'
    acceptBtn.addEventListener('click', () => {
      closeModal()
      callback()
    })
    cancelBtn.addEventListener('click', () => {
      closeModal()
    })
    body.append(actions(cancelBtn, acceptBtn))
    container.append(body)
    mount(container)
  })
}

export function modalProgress(text: string, onStop: () => void): ProgressDialog {
  let latest = text
  let label: HTMLElement | null = null
  let dialog: HTMLDialogElement | null = null
  let dropped = false

  enqueue(() => {
    if (dropped) {
      active = false
      flush()
      return
    }
    dialog = createDialog(dialogId.alert, undefined, () => {
      onStop()
      closeModal()
    })
    label = el('div', { id: titleDomId, className: 'sp-dialog__title', textContent: latest })
    const stop = el('button', {
      type: 'button',
      className: quietButtonClass,
      textContent: 'Остановить',
    })
    stop.dataset.spFocus = '1'
    stop.addEventListener('click', () => {
      onStop()
      closeModal()
    })
    const wait = el('span', { className: 'ico ico_spinner sp-dialog__wait' })
    wait.setAttribute('aria-hidden', 'true')
    const body = el('div', { className: dialogBodyClass }, [
      label,
      wait,
      actions(stop),
    ])
    dialog.append(body)
    mount(dialog)
  })

  return {
    update: (next) => {
      latest = next
      if (label) label.textContent = next
    },
    close: () => {
      dropped = true
      if (dialog?.isConnected) closeModal()
    },
  }
}

function closeButton() {
  const button = el('button', {
    type: 'button',
    className: 'pointer close_h sp-dialog__close',
    title: 'Закрыть',
    textContent: '×',
  })
  button.dataset.spFocus = '1'
  button.setAttribute('aria-label', 'Закрыть')
  button.addEventListener('click', () => {
    closeModal()
  })
  return button
}
