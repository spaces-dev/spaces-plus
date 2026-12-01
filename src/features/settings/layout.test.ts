import { describe, expect, it } from 'vitest'
import { features } from '@/features/index'
import { toggleId } from '@/types/toggles'
import { settingsLayout } from './layout'

describe('settingsLayout', () => {
  it('keeps the current settings screen order', () => {
    const layout = settingsLayout(features)

    expect(layout.sections.map(section => [section.title, section.features.map(feature => feature.id)])).toEqual([
      ['Контент', [
        toggleId.comments,
        toggleId.readers,
        toggleId.copySource,
        toggleId.favorite,
        toggleId.profileBypass,
      ]],
      ['Интерфейс', [
        toggleId.oldHeader,
        toggleId.redirect,
        toggleId.scroll,
        toggleId.rightbar,
        toggleId.profileLinks,
      ]],
      ['Медиа', [
        toggleId.player,
        toggleId.gallery,
        toggleId.playback,
        toggleId.flashPlayer,
      ]],
      ['Сбор', [
        toggleId.coins,
        toggleId.karma,
      ]],
    ])

    expect(layout.cards.map(feature => feature.id)).toEqual([
      toggleId.friends,
      toggleId.background,
      toggleId.weather,
      toggleId.recents,
    ])
  })
})
