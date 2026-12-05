export const sizes = ['Small', 'Medium', 'Large', 'Huge', 'Giant', 'Colossal'] as const
export type CreatureSize = typeof sizes[number]

const portuguese = {
  Small: 'Pequeno', Medium: 'Médio', Large: 'Grande', Huge: 'Enorme', Giant: 'Gigante', Colossal: 'Colossal',
} as const

export const sizeName = (size: CreatureSize, english: boolean) => english ? size : portuguese[size]
const larger = (size: CreatureSize) => sizes[Math.min(sizes.indexOf(size) + 1, sizes.length - 1)]

export function sessionSize(base: string | undefined, { smaller, growth }: { smaller: boolean; growth: boolean }) {
  const size = smaller ? 'Small' : sizes.find((entry) => entry === base || portuguese[entry] === base)
  return growth && size ? larger(size) : size
}

export const grappleSize = (size: CreatureSize | undefined, hulking: boolean) => hulking && size ? larger(size) : size
