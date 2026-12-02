import { el } from '@zero-dependency/dom'
import {
  fieldGap,
  isInvalid,
  markInvalid,
  mountPanel,
  parseBoundedInt,
} from '@/core/fields'
import { getSettings, setSetting, settingKey } from '@/core/settings-store'
import { detectCity, geoPromptSkipped, getWeather } from './api'
import {
  apiKeyPattern,
  cityInputId,
  cityPattern,
  intervalRange,
  loadingCity,
  openWeather,
  secondsPerMinute,
  weatherOptionsId,
} from './constants'

function onEnter(input: HTMLInputElement, action: () => void) {
  input.onkeypress = (event) => {
    if (event.key !== 'Enter') return
    action()
  }
}

export function renderWeatherOptions(anchor: HTMLElement) {
  mountPanel(weatherOptionsId, anchor, () => {
    if (getSettings().weatherSet.city === null) detectCity()

    const { weatherSet } = getSettings()
    const weatherKeyId = 'SP-WEATHER-KEY'
    const apiKey = el('input', {
      type: 'password',
      className: 'text-input',
      id: weatherKeyId,
      name: 'sp-weather-key',
      size: 32,
      value: weatherSet.key,
      autocomplete: 'new-password',
      style: { marginBottom: fieldGap },
    })
    const keyError = el('div', {
      className: 'label__desc',
      textContent: 'Ключ должен состоять из 32 символов.',
    })
    const markApiKey = () => {
      const invalid = !apiKeyPattern.test(apiKey.value)
      markInvalid(apiKey, invalid)
      keyError.hidden = !invalid
    }
    const saveKey = () => {
      markApiKey()
      if (!apiKeyPattern.test(apiKey.value)) return
      if (apiKey.value === getSettings().weatherSet.key) return
      setSetting(settingKey.weatherKey, apiKey.value)
      getWeather()
    }
    apiKey.oninput = markApiKey
    apiKey.addEventListener('blur', saveKey)
    onEnter(apiKey, saveKey)
    markApiKey()

    const waitingForCity = weatherSet.city === null && !geoPromptSkipped()
    const city = el('input', {
      type: 'text',
      className: 'text-input',
      name: 'sp-weather-location',
      size: 32,
      id: cityInputId,
      value: waitingForCity ? loadingCity : weatherSet.city ?? '',
      autocomplete: 'off',
      style: { marginBottom: fieldGap },
    })
    const cityError = el('div', {
      className: 'label__desc',
      textContent: 'Введите название города.',
    })
    const markCity = () => {
      if (city.value === loadingCity) {
        markInvalid(city, false)
        cityError.hidden = true
        return
      }
      const name = city.value.trim()
      const invalid = !cityPattern.test(name)
      markInvalid(city, invalid)
      cityError.hidden = !invalid
    }
    const saveCity = () => {
      if (city.value === loadingCity) return
      city.value = city.value.trim()
      markCity()
      if (isInvalid(city)) return
      if (city.value === (getSettings().weatherSet.city ?? '')) return
      setSetting(settingKey.weatherCity, city.value)
      getWeather()
    }
    city.oninput = markCity
    city.addEventListener('blur', saveCity)
    onEnter(city, saveCity)
    markCity()

    const weatherIntervalId = 'SP-WEATHER-INTERVAL'
    const interval = el('input', {
      type: 'text',
      className: 'text-input',
      id: weatherIntervalId,
      name: 'sp-weather-interval',
      size: 4,
      maxLength: 3,
      value: String(weatherSet.interval / secondsPerMinute),
      autocomplete: 'off',
    })
    interval.oninput = () => {
      const minutes = parseBoundedInt(interval.value, intervalRange.min, intervalRange.max)
      markInvalid(interval, minutes === undefined)
      if (minutes === undefined) return
      setSetting(settingKey.weatherInterval, minutes * secondsPerMinute)
    }

    const detect = el('a', { href: '#' }, 'Определить')
    detect.onclick = (event) => {
      event.preventDefault()
      city.value = loadingCity
      detectCity(true)
    }

    return el('div', {
      id: weatherOptionsId,
      className: 'sp-weather-settings',
    }, [
      el('label', { className: 'label', htmlFor: cityInputId }, [
        'Локация:',
        el('div', { className: 'label__desc' }, detect),
      ]),
      city,
      cityError,
      el('label', { className: 'label', htmlFor: weatherKeyId }, [
        'API-ключ:',
        el('div', { className: 'label__desc' }, el('a', {
          href: openWeather.keyUrl,
          target: '_blank',
          rel: 'noopener noreferrer',
          textContent: 'Получить ключ',
        })),
      ]),
      apiKey,
      keyError,
      el('label', { className: 'label', htmlFor: weatherIntervalId }, [
        'Интервал обновления:',
        el('div', { className: 'label__desc', textContent: `от ${intervalRange.min} до ${intervalRange.max} минут` }),
      ]),
      interval,
    ])
  })
}
