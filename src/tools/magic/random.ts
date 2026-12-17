// Reject the incomplete final interval to avoid modulo bias.
export function draw(range: number) {
  if (!Number.isInteger(range) || range < 1 || range > 2 ** 32)
    throw Error('Invalid random range')
  const ceiling = 2 ** 32 - (2 ** 32 % range)
  const data = new Uint32Array(1)
  do {
    crypto.getRandomValues(data)
  } while (data[0] >= ceiling)
  return data[0] % range
}
export function password(groups: string[], length: number) {
  const alphabet = groups.join('')
  // Uniform sampling conditioned on including all selected character sets.
  let result = ''
  do {
    result = Array.from({ length }, () => alphabet[draw(alphabet.length)]).join(
      '',
    )
  } while (groups.some((g) => ![...result].some((c) => g.includes(c))))
  return result
}
