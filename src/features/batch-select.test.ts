import { afterEach, describe, expect, it } from 'vitest'
import { runDeleteQueue } from './batch-select'

const word = () => 'штук'

afterEach(() => {
  for (let step = 0; step < 6; step += 1) {
    const dialog = document.querySelector('dialog')
    if (!dialog) break
    dialog.querySelector<HTMLElement>('[data-sp-focus]')?.click()
  }
  document.body.replaceChildren()
})

describe('runDeleteQueue', () => {
  it('moves the count after each reply and names the failures', async () => {
    const seen: string[] = []
    const result = await runDeleteQueue([1, 2], word, async (item) => {
      seen.push(document.body.textContent ?? '')
      return item !== 2
    })

    expect(result).toEqual({ failed: 1, stopped: false })
    expect(seen[0]).toContain('Осталось удалить 2 из 2 штук')
    expect(seen[1]).toContain('Осталось удалить 1 из 2 штук')
    expect(document.body.textContent).toContain('Не удалось удалить 1 из 2 штук.')
  })

  it('does not start the next delete after stop', async () => {
    const seen: number[] = []
    let release = () => {}
    const job = runDeleteQueue([1, 2], word, async (item) => {
      seen.push(item)
      if (item !== 1) return
      document.querySelectorAll('button').forEach((button) => {
        if (button.textContent === 'Остановить') button.click()
      })
      await new Promise<void>((resolve) => {
        release = resolve
      })
    })

    release()
    await expect(job).resolves.toEqual({ failed: 0, stopped: true })
    expect(seen).toEqual([1])
  })
})
