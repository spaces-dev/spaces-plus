import { afterEach, describe, expect, it, vi } from 'vitest'
import { closable, modalConfirm, modalMessage, modalProgress } from './modals'

const buttonByText = (text: string) => [...document.querySelectorAll('button')].find(node => node.textContent === text)

afterEach(() => {
  for (let step = 0; step < 6; step += 1) {
    const dialog = document.querySelector('dialog')
    if (!dialog) break
    dialog.querySelector<HTMLElement>('[data-sp-focus]')?.click()
  }
  document.body.replaceChildren()
})

describe('modals', () => {
  it('names the confirm action and keeps cancel next to it', () => {
    const run = vi.fn()
    modalConfirm('Удалить записи?', { accept: 'Удалить', warn: true }, run)

    expect(buttonByText('Да')).toBeUndefined()
    expect(buttonByText('Удалить')).toBeInstanceOf(HTMLButtonElement)
    expect(buttonByText('Отмена')).toBeInstanceOf(HTMLButtonElement)
    expect(document.querySelector('[aria-label="Закрыть"]')).toBeNull()
    expect(document.body.textContent).toContain('Это действие нельзя будет отменить.')

    buttonByText('Отмена')?.click()
    expect(run).not.toHaveBeenCalled()
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('moves focus inside and returns it on Escape', () => {
    const opener = document.createElement('button')
    opener.textContent = 'Сброс'
    document.body.append(opener)
    opener.focus()

    modalConfirm('Сбросить настройки?', { accept: 'Сбросить', warn: true }, () => {})
    expect(document.activeElement).toBe(buttonByText('Отмена'))

    document.querySelector('dialog')?.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }))

    expect(document.querySelector('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('runs the accept action after the dialog closes', () => {
    const run = vi.fn()
    modalConfirm('Очистить список?', { accept: 'Очистить', warn: true }, run)
    buttonByText('Очистить')?.click()
    expect(run).toHaveBeenCalledOnce()
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('shows a close cross on a message without actions', () => {
    modalMessage('О функции', 'Описание без кнопок')

    const close = document.querySelector<HTMLButtonElement>('[aria-label="Закрыть"]')
    expect(close?.textContent).toBe('×')
    expect(buttonByText('Отмена')).toBeUndefined()

    close?.click()
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('closes from the backdrop and leaves the card itself open', () => {
    const run = vi.fn()
    modalConfirm('Удалить записи?', { accept: 'Удалить', warn: true }, run)

    document.getElementById('SP_PLUS_DIALOG_TITLE')?.click()
    expect(document.querySelector('dialog')).not.toBeNull()
    expect(run).not.toHaveBeenCalled()

    document.querySelector('dialog')?.click()
    expect(run).not.toHaveBeenCalled()
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('stops a progress dialog from the backdrop', () => {
    const stop = vi.fn()
    modalProgress('Осталось удалить 2 из 2 комментариев', stop)

    document.querySelector('dialog')?.click()
    expect(stop).toHaveBeenCalledOnce()
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('holds the next message until the open one closes', () => {
    const seen: string[] = []
    modalMessage('Сначала', 'первое', closable)
    modalMessage('Потом', 'второе', {
      ...closable,
      onShow: () => {
        seen.push('second')
      },
    })

    expect(document.body.textContent).toContain('Сначала')
    expect(document.body.textContent).not.toContain('Потом')
    expect(seen).toEqual([])

    document.querySelector<HTMLElement>('[aria-label="Закрыть"]')?.click()
    expect(seen).toEqual(['second'])
    expect(document.body.textContent).toContain('Потом')
    expect(document.body.textContent).not.toContain('Сначала')
  })
})
