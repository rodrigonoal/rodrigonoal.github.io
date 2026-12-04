// Reference tags describe the uses of a spell’s effect. Damage base is a separate filter.
export const spellsByEffect = {
  buff: [
    'apoplex', 'bless', 'blink', 'cure', 'enchant', 'enflesh', 'exalt', 'fade',
    'guide', 'gust', 'hymn', 'life', 'mend', 'polymorph', 'tempo', 'ward',
  ],
  debuff: [
    'adhere', 'amplify', 'apoplex', 'aqua', 'babble', 'burn', 'charm', 'color',
    'confuse', 'control', 'dispel', 'erupt', 'fear', 'fog', 'freeze', 'frostburn',
    'gas', 'goop', 'guide', 'gust', 'hold', 'kinesis', 'leech', 'moon', 'mute',
    'polymorph', 'rust', 'shade', 'shrink', 'sleep', 'sprout', 'tempo', 'terraform', 'zap',
  ],
  utility: [
    'amplify', 'animate', 'aqua', 'babble', 'beast', 'bless', 'blink', 'color', 'control',
    'disintegrate', 'dispel', 'enflesh', 'fade', 'fog', 'forge', 'freeze', 'gust', 'hold',
    'junk', 'kinesis', 'knock', 'levitate', 'light', 'mend', 'mirage', 'moon', 'morph',
    'mute', 'polymorph', 'portal', 'raise', 'rust', 'shade', 'shrink', 'speak', 'sprout',
    'terraform', 'truth',
  ],
} as const

export type SpellEffect = keyof typeof spellsByEffect
export const spellEffects = Object.keys(spellsByEffect) as SpellEffect[]

export function effectsOfSpell(id: string) {
  return spellEffects.filter((effect) => (spellsByEffect[effect] as readonly string[]).includes(id))
}
