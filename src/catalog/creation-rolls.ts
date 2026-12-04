// Upper ends of the printed d66 bands in Alpha 4, p. 20.
const ancestryBands = [
  [26, 'human'], [36, 'dwarf'], [46, 'elf'], [53, 'halfling'],
  [56, 'draken'], [63, 'goblin'], [66, 'orc'],
] as const

const classBands = [
  [12, 'alchemist'], [14, 'barbarian'], [16, 'bard'],
  [22, 'dancer'], [24, 'druid'], [26, 'fighter'],
  [32, 'gunslinger'], [34, 'hunter'], [36, 'luminary'],
  [42, 'magus'], [44, 'merchant'], [46, 'pugilist'],
  [52, 'revelator'], [54, 'rogue'], [56, 'sorcerer'],
  [62, 'vanguard'], [64, 'witch'], [66, 'wizard'],
] as const

export const rolledAncestry = (result: number) => ancestryBands.find(([upper]) => result <= upper)?.[1]
export const rolledClass = (result: number) => classBands.find(([upper]) => result <= upper)?.[1]
