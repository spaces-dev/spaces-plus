import type { Feature } from '@/core/feature'
import { el } from '@zero-dependency/dom'
import { log } from '@/core/log'
import {
  closable,
  modalMessage,
  quietButtonClass,
} from '@/core/modals'
import { communityUrl, plusSettingsUrl } from '@/core/site'
import { textCookie } from '@/core/site-cookie'

const launchCookie = 'SP_LAUNCH'
const launch = textCookie<{ [launchCookie]: string }>()

const officialSite = 'https://spaces-dev.github.io'
const warnColor = '#f86934'

export const firstLaunch: Feature = {
  id: 'first-launch',
  core: true,
  start: () => {
    try {
      if (launch.get(launchCookie) !== null) return

      const href = plusSettingsUrl()
      modalMessage(
        'Спасибо за установку Spaces Plus',
        `<b style="color: ${warnColor}">ВНИМАНИЕ!</b></br></br>Во избежание подделок, которые могут воровать пароли пользователей, скрипт скачивать только с официального <a href="${officialSite}" target="_blank">сайта</a></br></br>С вопросами по использованию скрипта пишите в сообщество <a href="${communityUrl()}" target="_blank">Spaces Plus</a></br></br>`,
        {
          ...closable,
          onShow: (container) => {
            const pad = el('div', { className: 'pad_t_a' })
            const button = el('a', {
              href,
              className: quietButtonClass,
              textContent: 'Перейти к настройкам',
            })
            button.addEventListener('click', (event) => {
              event.preventDefault()
              location.assign(href)
            })
            pad.append(button)
            container.querySelector('.content-item3')?.append(pad)
            launch.set(launchCookie, '1')
          },
        },
      )
    } catch (error) {
      log.error('first-launch', error)
    }
  },
}
