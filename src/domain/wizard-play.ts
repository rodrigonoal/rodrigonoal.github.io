import { spellById } from './abilities'

export type WizardFocus = { spell: string; extra?: string; unknown?: boolean }
export type WizardPlay = { learned?: string[]; focused?: WizardFocus[]; attunedUsed?: boolean }

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isSpell = (value: unknown): value is string => typeof value === 'string' && spellById.has(value)
const maybeBool = (value: unknown) => value === undefined || typeof value === 'boolean'

export function isWizardPlay(value: unknown): value is WizardPlay {
  if (!isRecord(value) || !maybeBool(value.attunedUsed)) return false
  const { learned, focused } = value
  return (learned === undefined || Array.isArray(learned) && learned.every(isSpell) && new Set(learned).size === learned.length)
    && (focused === undefined || Array.isArray(focused) && focused.every((row) => isRecord(row) && isSpell(row.spell)
      && (row.extra === undefined || isSpell(row.extra) && row.extra !== row.spell) && maybeBool(row.unknown))
      && new Set(focused.map(({ spell }) => spell)).size === focused.length)
}

export const wizardDeliveryDiscount = (level: number) => Math.floor(level / 4)
