import type { Feature, SettingsGroup } from '@/core/feature'
import { isCardPlace, settingsGroup } from '@/core/feature'

const sectionTitle: Record<SettingsGroup, string> = {
  content: 'Контент',
  interface: 'Интерфейс',
  media: 'Медиа',
  collect: 'Сбор',
}

export interface SettingsBlock {
  title: string
  features: Feature[]
}

function byOrder(left: Feature, right: Feature) {
  return (left.place?.order ?? 0) - (right.place?.order ?? 0)
}

export function settingsLayout(features: readonly Feature[]) {
  const sections: SettingsBlock[] = settingsGroup.flatMap((section) => {
    const items = features
      .filter(feature => feature.title && feature.place && !isCardPlace(feature.place) && feature.place.section === section)
      .sort(byOrder)
    if (!items.length) return []
    return [{
      title: sectionTitle[section],
      features: items,
    }]
  })

  const cards = features
    .filter(feature => feature.title && feature.place && isCardPlace(feature.place))
    .sort(byOrder)

  return { sections, cards }
}
