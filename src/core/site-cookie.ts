import { Cookie } from '@zero-dependency/cookie'
import { host } from './site'

const lifetimeDays = 365

const attributes = {
  path: '/',
  domain: `.${host}`,
  expires: lifetimeDays,
}

export function jsonCookie<T extends Record<string, unknown>>() {
  return new Cookie<T>({
    attributes,
    encode: value => JSON.stringify(value),
    decode: (value) => {
      try {
        return JSON.parse(value)
      } catch {
        return null
      }
    },
  })
}

export function textCookie<T extends Record<string, string>>() {
  return new Cookie<T>({
    attributes,
    encode: value => String(value ?? ''),
    decode: value => value,
  })
}
