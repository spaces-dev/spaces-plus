import { describe, expect, it } from 'vitest'
import { pkgVersion } from './pkg-info'
import { defaultSettings, mergeSettings } from './settings-store'
import { compareSemver, packVersion, unpackVersion } from './version'

describe('version', () => {
  it('packs and unpacks a single-digit release', () => {
    expect(packVersion('4.2.0')).toBe(420)
    expect(unpackVersion(420)).toBe('4.2.0')
    expect(unpackVersion('4.2.0')).toBe('4.2.0')
  })

  it('compares semver without collapsing 4.10.0 into 4.1.0', () => {
    expect(compareSemver('4.2.0', '4.10.0')).toBeLessThan(0)
    expect(compareSemver('4.10.0', '4.1.0')).toBeGreaterThan(0)
    expect(compareSemver('4.2.0', '4.2.0')).toBe(0)
  })

  it('writes a fresh seen version as a semver string and still reads a packed 420', () => {
    expect(defaultSettings.upVersion).toBe(pkgVersion)
    expect(mergeSettings({ upVersion: 420 }).upVersion).toBe(420)
    expect(unpackVersion(mergeSettings({ upVersion: 420 }).upVersion)).toBe('4.2.0')
    expect(compareSemver('4.2.0', '4.10.0')).toBeLessThan(0)
  })

  it('keeps the legacy packed form, which cannot round-trip 4.10.0', () => {
    expect(packVersion('4.10.0')).toBe(4100)
    expect(packVersion('4.1.0')).toBe(410)
    expect(unpackVersion(4100)).toBe('4.1.0.0')
  })
})
