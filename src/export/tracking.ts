import { creatureProfiles } from '../catalog/creature-profiles'
import { nameInLanguage } from '../catalog/editorial-names'
import { spellById } from '../domain/abilities'
import type { SheetTracking } from '../domain/sheet-tracking'
import { formatDistance } from '../sheet/distance'

const recordLabels: Record<string, readonly [string, string]> = {
  study: ['Dados de Estudo', 'Studied Dice'],
  deadeye: ['Acúmulos de Mira letal', 'Deadeye stacks'],
  revivify: ['Usos de Reviver', 'Revivify uses'],
  'force-of-nature': ['Usos de Força da natureza', 'Force of Nature uses'],
  paragon: ['Usos de Aura exemplar', 'Paragon’s Aura uses'],
  'beast-form': ['Forma de fera registrada', 'Recorded Beast form'],
  'imbued-spell': ['Feitiço imbuído', 'Imbued Spell'],
  'hunters-mark': ['Marca do caçador', 'Hunter’s Mark'],
  hex: ['Maldição ativa', 'Active Hex'],
  moxie: ['Coragem · Cd atual', 'Moxie · current Cd'],
  companion: ['Companheiro Animal', 'Animal Companion'],
  familiar: ['Familiar', 'Familiar'],
  'companion-profile': ['Perfil Do Companheiro Animal', 'Animal Companion Profile'],
  'familiar-profile': ['Perfil do familiar', 'Familiar profile'],
  'summon-profile': ['Perfil da invocação', 'Summon profile'],
  'reanimated-profile': ['Perfil da criatura reanimada', 'Reanimated creature profile'],
  transformation: ['Forma registrada', 'Recorded form'],
}

const modifierLabels = {
  armor: ['Armadura', 'Armor'], speed: ['Velocidade', 'Speed'],
  endure: ['Fortitude', 'Endure'], reflex: ['Reflexos', 'Reflex'], will: ['Vontade', 'Will'],
  'cast-max': ['Mana Máx. por Feitiço', 'Max Mana per Spell'], note: ['Outro modificador', 'Other modifier'],
}

export function trackingFacts(tracking: SheetTracking | undefined, english: boolean) {
  const index = english ? 1 : 0
  const name = (id: string) => recordLabels[id]?.[index] ?? (english ? 'Character record' : 'Registro do personagem')
  const spellName = (id: string) => {
    const spell = spellById.get(id)
    return spell && nameInLanguage(spell, english)
  }
  const notes = Object.entries(tracking?.details ?? {}).filter(([, value]) => value.trim()).map(([id, value]) => {
    const creature = id === 'beast-form' || id.endsWith('-profile') ? creatureProfiles.find((entry) => entry.id === value) : undefined
    const displayed = creature ? nameInLanguage(creature, english) : id === 'imbued-spell' ? spellName(value) ?? value : value
    return { id, nome: name(id), valor: displayed }
  })
  const counters = Object.entries(tracking?.counters ?? {}).map(([id, value]) => ({ id, nome: name(id), valor: value }))
  const modifiers = (tracking?.modifiers ?? []).map(({ kind, amount, note }) => {
    const value = kind === 'speed' ? formatDistance(amount, english, true) : String(amount)
    return { id: kind, nome: modifierLabels[kind][index], valor: [amount > 0 ? `+${value}` : value, note].filter(Boolean).join(' · ') }
  })
  const preparations = (tracking?.preparations ?? []).flatMap(({ delivery, spell, note }) => {
    const localized = spellName(spell)
    if (!localized) return []
    const method = delivery === 'glyph' ? english ? 'Glyph' : 'Glifo' : english ? 'Imbue' : 'Imbuir'
    return [{ entrega: delivery, feitico: spell, nome: localized, nota: note, descricao: [method, localized, note].filter(Boolean).join(' · ') }]
  })
  return { entries: [...counters, ...notes, ...modifiers], preparations }
}
