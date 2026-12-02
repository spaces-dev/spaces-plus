import type { Feature } from '@/core/feature'
import { el } from '@zero-dependency/dom'
import { log } from '@/core/log'
import { closable, modalMessage, quietButtonClass, removeAlert } from '@/core/modals'
import { pkgScript, pkgVersion } from '@/core/pkg-info'
import { getSettings, setSetting, settingKey } from '@/core/settings-store'
import { cacheBust } from '@/core/site'
import { compareSemver, unpackVersion } from '@/core/version'
import { escapeHtml, loadUpdates, renderChangelog, renderSections } from './changelog'

export { renderChangelog }

function latestReleased(changelog: NonNullable<Awaited<ReturnType<typeof loadUpdates>>>) {
  return changelog.releases.find(release => !release.unreleased)
}

export const checkUpdates: Feature = {
  id: 'check-updates',
  core: true,
  start: () => {
    loadUpdates().then((json) => {
      const latest = json ? latestReleased(json) : undefined
      if (!latest) return

      const seen = unpackVersion(getSettings().upVersion)
      const current = compareSemver(seen, pkgVersion) > 0 ? seen : pkgVersion
      if (compareSemver(latest.version, current) <= 0) return

      const updaterId = 'SP_UPDATER_BUTTONS'
      modalMessage(
        `Доступна новая версия Spaces Plus ${escapeHtml(latest.version)}`,
        `<div class="pad_t_a"></div>${renderSections(latest.sections)}<div id="${updaterId}" class="pad_t_a"><a class="btn btn_green btn_input" href="${cacheBust(pkgScript.file)}">Обновить</a></div>`,
        {
          ...closable,
          onShow: (container) => {
            const buttons = container.querySelector<HTMLElement>(`#${updaterId}`)
            if (!buttons) return
            const hide = el('button', {
              type: 'button',
              className: quietButtonClass,
              textContent: 'Больше не показывать',
            })
            hide.addEventListener('click', () => {
              setSetting(settingKey.seenVersion, latest.version)
              removeAlert()
            })
            buttons.append(hide)
          },
        },
      )
    }).catch((error) => {
      log.error('check-updates', error)
    })
  },
}
