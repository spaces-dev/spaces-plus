import type { Settings } from '@/types/settings'
import { isTouch } from './site'

export type Disposer = () => void

export const settingsSection = {
  content: 'content',
  interface: 'interface',
  media: 'media',
  collect: 'collect',
} as const

export type SettingsGroup = typeof settingsSection[keyof typeof settingsSection]

export const settingsGroup = [
  settingsSection.content,
  settingsSection.interface,
  settingsSection.media,
  settingsSection.collect,
] as const

export interface SectionPlace {
  section: SettingsGroup
  order: number
}

export interface CardPlace {
  card: true
  order: number
}

export type FeaturePlace = SectionPlace | CardPlace

export const isCardPlace = (place: FeaturePlace): place is CardPlace => 'card' in place

export interface FeatureContext {
  onDom: (apply: () => void) => Disposer
}

export interface Feature {
  id: string
  title?: string
  description?: string
  desktopOnly?: boolean
  core?: boolean
  listed?: boolean
  optionsId?: string
  place?: FeaturePlace
  start: (ctx: FeatureContext) => void | Disposer
  renderOptions?: (anchor: HTMLElement) => void
  onToggle?: (enabled: boolean) => void | false
  reset?: () => void
}

export const defineToggle = <K extends keyof Settings>(feature: Feature & { id: K, place: FeaturePlace }): Feature => feature

export const unavailableOnTouch = (feature: Feature) => Boolean(feature.desktopOnly && isTouch())
