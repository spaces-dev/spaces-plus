import { afterEach, describe, expect, it } from 'vitest'
import { setSetting, settingKey } from '@/core/settings-store'
import { jsonCookie } from '@/core/site-cookie'
import { deleteReaders } from '@/features/delete-readers'
import { halloween } from '@/features/halloween/halloween'
import { recentSmiles } from '@/features/recent-smiles'
import { weatherWidget } from '@/features/weather'
import { resetInstalledState } from './page'

const saved = jsonCookie<{
  SP_PLUS_SET: { weatherSet?: { city?: string | null } }
  SP_WEATHER: { name: string }
}>()

describe('resetInstalledState', () => {
  afterEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    saved.remove('SP_PLUS_SET')
    saved.remove('SP_WEATHER')
    setSetting(settingKey.weatherCity, null)
  })

  it('clears feature storage and deletes the settings document', () => {
    localStorage.setItem('sp_recent_smiles', '{"kept":true}')
    sessionStorage.setItem('sp_readers_selected', '["1"]')
    sessionStorage.setItem('sp-halloween-ghost-2', '1')
    sessionStorage.setItem('SP_GEO_SKIP', '1')
    saved.set('SP_WEATHER', { name: 'Kazan' })
    setSetting(settingKey.weatherCity, 'Kazan')

    expect(saved.get('SP_PLUS_SET')?.weatherSet?.city).toBe('Kazan')
    expect(saved.get('SP_WEATHER')).toEqual({ name: 'Kazan' })

    resetInstalledState([deleteReaders, recentSmiles, weatherWidget, halloween])

    expect(localStorage.getItem('sp_recent_smiles')).toBeNull()
    expect(sessionStorage.getItem('sp_readers_selected')).toBeNull()
    expect(sessionStorage.getItem('sp-halloween-ghost-2')).toBeNull()
    expect(sessionStorage.getItem('SP_GEO_SKIP')).toBeNull()
    expect(saved.get('SP_WEATHER')).toBeNull()
    expect(saved.get('SP_PLUS_SET')).toBeNull()
  })
})
