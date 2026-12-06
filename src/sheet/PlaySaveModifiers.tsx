import { spellTitles, traitTitles } from '../catalog/editorial-names'
import { statusRules } from '../catalog/status'
import type { Character } from '../domain/character'
import { holyDiverSaveInEnglish, holyDiverSaves } from '../domain/class-modifiers'
import type { SheetTracking } from '../domain/sheet-tracking'
import { elementName } from '../catalog/draconic'
import { displayName, useLanguage, useT } from './language'

const situationalEffects: Record<string, readonly [string, string]> = {
  virtuoso: ['Quando Resolução está ativa, o grupo tem Vantagem nos testes de resistência.', 'While Resolve is active, the party has Favor on Saves.'],
  survivalist: ['Vantagem contra temperaturas extremas.', 'Favor on Saves against extreme temperatures.'],
  infiltrator: ['Vantagem contra armadilhas das quais você tem conhecimento.', 'Favor on Saves against traps you know about.'],
  'bard-enjoy-the-silence': ['Vantagem contra Em Fúria, Enfeitiçado, Confuso e Amedrontado.', 'Favor on Saves against Berserk, Charmed, Confused and Frightened.'],
  'dancer-don-t-stop-me-now': ['Vantagem contra ficar Paralisado ou Contido, ser agarrado ou movido.', 'Favor on Saves against becoming Paralyzed or Restrained, being Grabbed or being moved.'],
  'pugilist-moxie': ['Vantagem contra ficar Atordoado ou Amedrontado, ser agarrado ou ficar Contido.', 'Favor on Saves against becoming Dazed or Frightened, being Grabbed or becoming Restrained.'],
  'barbarian-murder-mode': ['Você também não pode ser forçado a agir contra a vontade.', 'You also cannot be forced to act against your will.'],
  archaeologist: ['Vantagem contra armadilhas. Se for afetado por uma maldição, pode testar Vontade para quebrar seu controle.', 'Favor on Saves against traps. If cursed, you may make a Will Save to break its control.'],
  'fallaway-reverse': ['Uma vez por rodada, pode escolher falhar em Reflexos contra um ataque Imediato para contra-atacar.', 'Once per Round, you may choose to fail a Reflex Save against a Close attack to counterattack.'],
  'guardian-angel': ['O aliado tem Vantagem no teste de resistência se você acertar o ataque concedido pelo talento.', 'The ally has Favor on the Save if you hit with the attack granted by the perk.'],
  'master-breaker': ['Vantagem contra armadilhas acionadas por uma falha em Finesse ao abrir uma fechadura.', 'Favor on Saves against traps triggered by a failed Finesse Check to pick a lock.'],
  mithridatism: ['Vantagem contra ficar Enjoado e −2 no dano de veneno recebido por dado.', 'Favor on Saves against becoming Sickened and 2 less poison damage per die.'],
  panache: ['Ao acertar um inimigo ao seu alcance, ganhe Vantagem no próximo teste de resistência contra um ataque antes do seu próximo turno.', 'After hitting an Enemy in reach, gain Favor on your next Save against an attack before your next Turn.'],
  provoker: ['Após provocar com sucesso, aliados têm Vantagem nas resistências contra os ataques do alvo até o início do próximo turno do grupo.', 'After successfully taunting, allies have Favor on Saves against the target’s attacks until the start of the party’s next Turn.'],
  'sixth-sense': ['Ignore Cego nas resistências que dependem da visão.', 'Ignore Blinded on Saves that rely on sight.'],
  'unfailing-guidance': [`Aliados ignoram Desvantagem nas resistências provocadas pelo alvo de ${spellTitles.guide}.`, 'Allies ignore Hinder on Saves forced by the target of your Guide Spell.'],
  'wander-the-wooded': ['Vantagem contra perigos naturais, como avalanches e calor extremo.', 'Favor on Saves against natural hazards such as avalanches and extreme heat.'],
}

const saveNames = {
  endure: ['Fortitude', 'Endure'], reflex: ['Reflexos', 'Reflex'], will: ['Vontade', 'Will'],
} as const

export function saveModifierInEnglish(text: string) {
  const holyDiver = holyDiverSaveInEnglish(text)
  if (holyDiver) return holyDiver
  if (text.startsWith('Contra Amedrontado')) return 'Reroll a failed Save against becoming Frightened once per Save.'
  if (text.startsWith('Ignore')) return 'Ignore Hinder on Reflex Saves.'
  if (text.startsWith('Role')) return 'Roll two d20s and use the higher result.'
  return `Skirmisher reduces the armor penalty by up to ${text.match(/\d+/)?.[0] ?? 1}.`
}

export function PlaySaveModifiers({ sheet, tracking }: { sheet: Character; tracking?: SheetTracking }) {
  const t = useT()
  const language = useLanguage()
  const notes = new Map<string, { label?: string; text: string }>()
  const scavenger = sheet.saveConditions.find(({ id }) => id === 'scavenger')
  for (const { id, penalty, modifiers } of sheet.saves) {
    const [pt, en] = saveNames[id]
    const label = t(pt, en)
    if (penalty > 0) notes.set(`armor-${id}`, { label, text: t(`Penalidade da armadura +${penalty}`, `Armor penalty +${penalty}`) })
    for (const modifier of modifiers) {
      if (modifier === holyDiverSaves.bless.pt) continue
      notes.set(`${id}-${modifier}`, { label, text: t(modifier, saveModifierInEnglish(modifier)) })
    }
    if (id === 'endure' && scavenger) notes.set(scavenger.id, { label, text: t(scavenger.pt, scavenger.en) })
  }
  if (sheet.features.some(({ id }) => id === 'revelator-holy-diver')) notes.set('bless', { text: t(holyDiverSaves.bless.pt, holyDiverSaves.bless.en) })
  for (const { id, pt, en } of sheet.saveConditions) {
    if (id !== 'scavenger') notes.set(id, { text: t(pt, en) })
  }
  if (sheet.immunities.length) notes.set('immunities', {
    label: t('Imunidades', 'Immunities'), text: sheet.immunities.map((id) => statusRules[id][language].name).join(', '),
  })
  if (sheet.draconicElement) notes.set('draconic-resilience', {
    label: t(traitTitles['draconic-resilience'], 'Draconic Resilience'),
    text: `${t('Metade do dano de', 'Half damage from')} ${elementName(sheet.draconicElement, language === 'en')}, ${t('arredondada para baixo', 'rounded down')}.`,
  })
  for (const { id, pt, en } of sheet.weaknesses) notes.set(id, { text: t(pt, en) })
  if (sheet.gear.attacks.some(({ properties }) => properties.some(({ id, active }) => id === 'defense' && active))) {
    notes.set('defense', { label: t('Defesa', 'Defense'),
      text: t('Pode fazer um teste de ataque no lugar de Reflexos para reduzir o dano se passar.',
        'You can make an attack Check instead of a Reflex Save and reduce the damage on a pass.') })
  }
  for (const entry of [...sheet.features, ...sheet.perks.map(({ entry }) => entry)]) {
    const effect = situationalEffects[entry.id]
    if (effect) notes.set(entry.id, { label: displayName(language, entry), text: t(...effect) })
  }
  for (const feature of sheet.features) {
    if (feature.id !== 'fighter-valor' && feature.id !== 'sorcerer-spell-slinger') continue
    const againstSpells = feature.id === 'sorcerer-spell-slinger'
    const amount = Math.floor((sheet.level + (againstSpells ? 0 : 2)) / 4)
    const scope = againstSpells ? t('conjurações', 'Casts') : t('ataques', 'attacks')
    notes.set(feature.id, { label: displayName(language, feature),
      text: t(`Reduza em ${amount} o limiar de crítico nas resistências contra ${scope}.`, `Reduce the critical threshold by ${amount} on Saves against ${scope}.`) })
  }
  for (const [index, { kind, amount, note }] of (tracking?.modifiers ?? []).entries()) {
    if (kind !== 'endure' && kind !== 'reflex' && kind !== 'will') continue
    if (!amount && !note.trim()) continue
    const signed = amount > 0 ? `−${amount}` : `+${-amount}`
    const [pt, en] = saveNames[kind]
    notes.set(`tracked-${index}`, { label: t(pt, en),
      text: [amount ? t(`Dificuldade ${signed}`, `Difficulty ${signed}`) : '', note.trim()].filter(Boolean).join(' · ') })
  }
  const active = new Set(tracking?.conditions?.map(({ id }) => id))
  if (active.has('confused')) notes.set('confused', { label: statusRules.confused[language].name, text: statusRules.confused[language].text })
  if (active.has('invisible')) notes.set('invisible', { label: statusRules.invisible[language].name, text: statusRules.invisible[language].text })
  if (active.has('berserk') && !sheet.immunities.some((id) => id === 'frightened')) {
    notes.set('berserk', { label: statusRules.berserk[language].name, text: t('Você não pode ficar Amedrontado.', 'You cannot become Frightened.') })
  }
  if (sheet.gear.restrained || (['blinded', 'incapacitated', 'paralyzed', 'restrained', 'unconscious', 'vulnerable'] as const).some((id) => active.has(id))) {
    notes.set('vulnerable', { label: statusRules.vulnerable[language].name,
      text: t('Desvantagem nas resistências contra ataques.', 'Hinder on Saves against attacks.') })
  }
  if (active.has('incapacitated') || active.has('paralyzed') || active.has('unconscious')) {
    notes.set('incapacitated', { label: t('Reflexos', 'Reflex'), text: t('Falha automática enquanto Incapacitado.', 'Automatically fail while Incapacitated.') })
  }
  if (active.has('prone')) notes.set('prone', { label: statusRules.prone[language].name,
    text: t('Vulnerável em resistências de Reflexos.', 'Vulnerable on Reflex Saves.') })

  return notes.size > 0 && <ul className="play-save-modifiers" aria-label={t('Modificadores de resistência', 'Save modifiers')}>
    {[...notes].map(([id, { label, text }]) => <li key={id}>{label && <><strong>{label}</strong> · </>}{text}</li>)}
  </ul>
}
