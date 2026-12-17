export function hex(rgb: number[]) {
  return (
    '#' + rgb.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')
  )
}
export function rgb(code: string) {
  return [1, 3, 5].map((i) => parseInt(code.slice(i, i + 2), 16))
}
export function fromHSL(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l)
  return hex(
    [0, 8, 4].map((n) => {
      const k = (n + h / 30) % 12
      return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
    }),
  )
}
export function hsl(code: string) {
  const [r, g, b] = rgb(code).map((v) => v / 255)
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min,
    l = (max + min) / 2
  const h = d
    ? ((max === r
        ? (g - b) / d
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4) *
        60 +
        360) %
      360
    : 0
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0
  const nums = [h, s * 100, l * 100].map((n) => Number(n.toFixed(2)))
  return 'hsl(' + nums[0] + ', ' + nums[1] + '%, ' + nums[2] + '%)'
}
export function parse(value: string) {
  const s = value.trim().toLowerCase()
  const code = /^#?([a-f\d]{3}|[a-f\d]{6})$/.exec(s)?.[1]
  if (code)
    return (
      '#' +
      (code.length === 3
        ? code
            .split('')
            .map((c) => c + c)
            .join('')
        : code)
    )
  const color = /^rgb\(\s*(\d{1,3})[,\s]+(\d{1,3})[,\s]+(\d{1,3})\s*\)$/.exec(s)
  if (color && color.slice(1).every((n) => Number(n) <= 255))
    return hex(color.slice(1).map(Number))
  const hue =
    /^hsl\(\s*(-?[\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%\s*\)$/.exec(s)
  if (hue && Number.isFinite(+hue[1]) && +hue[2] <= 100 && +hue[3] <= 100)
    return fromHSL(((+hue[1] % 360) + 360) % 360, +hue[2] / 100, +hue[3] / 100)
  return ''
}
function luminance(code: string) {
  const [r, g, b] = rgb(code)
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}
export function ratio(a: string, b: string) {
  const l = luminance(a),
    r = luminance(b)
  return (Math.max(l, r) + 0.05) / (Math.min(l, r) + 0.05)
}
