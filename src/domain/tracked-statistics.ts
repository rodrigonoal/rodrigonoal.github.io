import type { Character } from './character'
import { modifierTotal } from './sheet-tracking'
import type { SheetTracking } from './sheet-tracking'

export function trackedStatistics(sheet: Character, tracking?: SheetTracking) {
  const saves = sheet.saves.map((save) => {
    const bonus = modifierTotal(tracking, save.id)
    return bonus && save.difficulty !== null
      ? { ...save, difficulty: save.difficulty - bonus }
      : save
  })
  return {
    armor: Math.max(0, sheet.gear.armorRating + modifierTotal(tracking, 'armor')),
    speed: sheet.speed === null ? null : Math.max(0, sheet.speed + modifierTotal(tracking, 'speed')),
    castMax: sheet.castMax === null ? null : Math.max(0, sheet.castMax + modifierTotal(tracking, 'cast-max')),
    saves,
  }
}
