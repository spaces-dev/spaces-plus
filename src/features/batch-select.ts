import { log } from '@/core/log'
import { attentionTitle, closable, modalMessage, modalProgress, notice } from '@/core/modals'

export const listButtonClass = 'user__tools-link table__cell sp_btn-list'
export const okIcon = 'ico_ok_blue'
export const removeIcon = 'ico_remove_red'

const selectAllLabel = 'Выбрать все'
const clearMarksLabel = 'Снять отметки'

export const chooseCaption = (allChecked: boolean) => allChecked ? clearMarksLabel : selectAllLabel

export const withIcon = (icon: string, text: string) => `<span class="ico ${icon}"></span> ${text}`

export const askingToSelectAll = (html: string) => html.includes(selectAllLabel)

export function paintChooseAll(node: Element, allChecked: boolean) {
  node.innerHTML = withIcon(okIcon, chooseCaption(allChecked))
}

export function eventElement(event: Event) {
  const target = event.target
  if (!(target instanceof Element)) return null
  if (target.nodeName !== 'SPAN') return target
  return target.parentElement
}

export function warnNothingSelected(phrase: string) {
  modalMessage(attentionTitle, `Отметьте галочкой ${phrase}, и попробуйте еще раз`, notice)
}

const deleteStatus = (left: number, total: number, word: (count: number) => string) => `Осталось удалить ${left} из ${total} ${word(left)}`

export async function runDeleteQueue<T>(items: readonly T[], word: (count: number) => string, remove: (item: T) => Promise<boolean | void>) {
  const total = items.length
  let left = total
  let failed = 0
  let stopped = false
  const progress = modalProgress(deleteStatus(left, total, word), () => {
    stopped = true
  })

  try {
    for (const item of items) {
      if (stopped) break
      try {
        const ok = await remove(item)
        if (ok === false) failed += 1
      } catch (error) {
        failed += 1
        log.error('delete', error)
      }
      left -= 1
      if (stopped || left <= 0) break
      progress.update(deleteStatus(left, total, word))
    }
  } finally {
    progress.close()
  }

  if (failed > 0) {
    modalMessage('Удаление', `Не удалось удалить ${failed} из ${total} ${word(total)}.`, closable)
  }

  return { failed, stopped }
}
