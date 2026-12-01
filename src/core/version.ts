export const packVersion = (version: string) => Number(version.split('.').join(''))

export function unpackVersion(value: number | string) {
  if (typeof value !== 'number') return value
  return String(value).split('').join('.')
}

const semverParts = (value: string) => value.split('.').map(part => Number(part) || 0)

export function compareSemver(left: string, right: string) {
  const a = semverParts(left)
  const b = semverParts(right)
  const length = Math.max(a.length, b.length)

  for (let index = 0; index < length; index += 1) {
    const diff = (a[index] ?? 0) - (b[index] ?? 0)
    if (diff !== 0) return diff
  }

  return 0
}
