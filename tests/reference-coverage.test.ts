import { describe, expect, it } from 'vitest'
import { beasts, maxBeastHitDice } from '../src/catalog/beasts'
import { creatureActions } from '../src/catalog/creature-actions'
import { creatureProfiles, eligibleCreature, isBeastType } from '../src/catalog/creature-profiles'
import { nameInLanguage, titleCase } from '../src/catalog/editorial-names'
import { equipment } from '../src/catalog/gear'
import { gearDescriptionsEn } from '../src/catalog/gear-en'
import { alchemyItems, deliveries, spells } from '../src/catalog/magic'
import { englishAlchemyItems, englishDeliveries, englishSpells } from '../src/catalog/magic-en'
import { ancestries, classes, perks } from '../src/catalog/people'
import { englishPeopleText } from '../src/catalog/people-en'
import { playerGuide } from '../src/catalog/player-guide'
import { englishPlayerGuide } from '../src/catalog/player-guide-en'
import { relics } from '../src/catalog/relics'
import { relicPowers } from '../src/catalog/relic-powers'
import { relicTables } from '../src/catalog/relic-tables'
import { statusRules } from '../src/catalog/status'

describe('Alpha 4 · creature references for player abilities', () => {
  const profile = (id: string) => creatureProfiles.find((entry) => entry.id === id)!

  it('uses Hit Dice for Conjurer and filters out original undead and artificial types for Raise', () => {
    const sword = profile('flying-sword')
    const shadow = profile('shadow')
    const ogre = profile('ogre')
    expect(sword).toMatchObject({ page: 119, hd: 1, hp: 1, size: 'Small' })
    expect(ogre).toMatchObject({ page: 145, hd: 4, size: 'Medium' })
    expect(eligibleCreature(ogre, 'summon', 3)).toBe(false)
    expect(eligibleCreature(ogre, 'summon', 4)).toBe(true)
    expect(eligibleCreature(profile('dragon-young'), 'summon', 10)).toBe(true)
    expect(eligibleCreature(profile('thunderfoot'), 'summon', 10)).toBe(false)
    expect(eligibleCreature(ogre, 'raise', 4)).toBe(true)
    expect(eligibleCreature(sword, 'raise', 10)).toBe(false)
    expect(eligibleCreature(shadow, 'raise', 10)).toBe(false)
    expect(eligibleCreature(profile('necrophidius'), 'raise', 10)).toBe(false)
  })

  it('limits Familiar to one Small Hit Die and has bilingual rules for every eligible profile', () => {
    const familiar = creatureProfiles.filter((entry) => eligibleCreature(entry, 'familiar', 10))
    expect(familiar.map(({ id }) => id)).toEqual(expect.arrayContaining(['pseudodragon', 'flying-sword', 'dog', 'cat']))
    expect(familiar.map(({ id }) => id)).not.toContain('acolyte')
    for (const { id, beast } of familiar) {
      if (beast) continue
      const { actions = [], abilities = [] } = creatureActions[id]
      expect([...actions, ...abilities].every(({ pt, en }) => pt.text && en.text && pt.text !== en.text)).toBe(true)
    }
  })

  it('accepts a specifically indicated Beast type and applies Druid Savagery at the correct levels', () => {
    const catoblepas = profile('catoblepas')
    const owlBear = profile('owl-bear')
    expect(eligibleCreature(catoblepas, 'companion', 10)).toBe(false)
    expect(owlBear.type).toBe('Cryptid (Beast)')
    expect(eligibleCreature(owlBear, 'polymorph', 4)).toBe(false)
    expect(eligibleCreature(owlBear, 'druid', maxBeastHitDice(4))).toBe(true)
    expect(eligibleCreature(profile('mastodon'), 'druid', maxBeastHitDice(10))).toBe(true)
    expect(eligibleCreature(profile('mastodon'), 'companion', 10)).toBe(false)
    expect(eligibleCreature(profile('thunderfoot'), 'druid', maxBeastHitDice(10))).toBe(false)
    expect(creatureProfiles.filter((entry) => !entry.beast && isBeastType(entry)).every(({ id }) => Object.hasOwn(creatureActions, id))).toBe(true)
  })

  it('preserves stable creature identifiers and source pages across languages', () => {
    expect(creatureProfiles).toHaveLength(195 + beasts.length)
    expect(new Set(creatureProfiles.map(({ id }) => id)).size).toBe(creatureProfiles.length)
    for (const entry of creatureProfiles) {
      expect(entry.page).toBeGreaterThanOrEqual(112)
      expect(entry.page).toBeLessThanOrEqual(181)
      expect(entry.name).toBeTruthy()
      expect(entry.original).toBeTruthy()
    }
  })

  it('has a bilingual action or ability entry for every indexed non-Beast creature', () => {
    const indexedRules = creatureProfiles.filter(({ beast }) => !beast)
    expect(Object.keys(creatureActions).sort()).toEqual(indexedRules.map(({ id }) => id).sort())
    for (const { id } of indexedRules) {
      const { actions = [], abilities = [] } = creatureActions[id]
      const rules = [...actions, ...abilities]
      expect(rules.length, id).toBeGreaterThan(0)
      expect(rules.every(({ pt, en }) => pt.name && en.name && pt.text && en.text), id).toBe(true)
    }
    expect(creatureActions['golem-flesh'].abilities?.find(({ en }) => en.name === 'Shock-Absorber')?.pt.text).toContain('curam')
    expect(creatureActions['hag-sea'].actions?.[0].en.text).toContain('three times daily')
    expect(creatureActions['elemental-lesser-water'].abilities?.[0].en.text).toContain('body of water')
    expect(creatureActions['false-hydra'].abilities?.[1].en.text).toContain('3 HD')
  })
})

describe('Alpha 4 · reference languages and source coverage', () => {
  it('indexes the entire named relic list by its source page', () => {
    expect(relics).toHaveLength(41)
    expect(relics.map(({ pages }) => pages[0]).reduce<Record<number, number>>((counts, page) =>
      ({ ...counts, [page]: (counts[page] ?? 0) + 1 }), {})).toEqual({ 102: 3, 103: 9, 104: 3, 105: 6, 106: 6, 107: 8, 108: 6 })
    expect(new Set(relics.map(({ id }) => id)).size).toBe(relics.length)
    expect(relics.every(({ name, original, text }) => name && original && text.pt && text.en && text.pt !== text.en)).toBe(true)
  })

  it('preserves the source rows and values of the relic power and named relic tables', () => {
    expect(relicPowers).toHaveLength(63)
    expect(new Set([...relics, ...relicPowers].map(({ id }) => id)).size).toBe(relics.length + relicPowers.length)
    const power = (id: string) => relicPowers.find((entry) => entry.id === id)
    expect(power('armor-bonus')).toMatchObject({ pages: [100], gold: [100, 5000, 50000] })
    expect(power('after-image')).toMatchObject({ pages: [101], gold: [500, 2500] })
    expect(power('piercing')).toMatchObject({ pages: [102], gold: [150, 1875, 7500] })
    expect(power('store-spell')).toMatchObject({ pages: [102], gold: null })
    const deck = relicTables['deck-of-many-things'].rows
    expect(deck.map(({ id }) => id)).toEqual([
      'balance', 'comet', 'donjon', 'fates', 'flames', 'fool', 'gem', 'idiot', 'jester', 'key', 'knight',
      'medusa', 'moon', 'rogue', 'ruin', 'skull', 'star', 'sun', 'talons', 'throne', 'vizier', 'void',
    ])
    expect(deck.find(({ id }) => id === 'medusa')?.text.every((text) => text.includes('−2'))).toBe(true)
    expect(relicTables['orb-of-many-energies'].rows.map(({ text }) => text[1]).slice(0, 7))
      .toEqual(['Burn', 'Amplify', 'Zap', 'Sprout', 'Freeze', 'Ward', 'Color'])
    expect(relicTables['spell-scroll'].rows.map(({ text }) => text[1]))
      .toEqual(['10 gold', '25 gold', '250 gold', '500 gold', '1,000 gold', '5,000 gold', '10,000 gold', '+10,000 gold per Mana'])
  })

  it('provides English and Portuguese descriptions for every supplied language-dependent entry', () => {
    expect(spells.every(({ id, description }) => description && englishSpells[id]?.description)).toBe(true)
    expect(alchemyItems.every(({ id, description }) => description && englishAlchemyItems[id])).toBe(true)
    expect(deliveries.map(({ id, cost }) => [id, cost])).toEqual(englishDeliveries.map(({ id, cost }) => [id, cost]))
    expect(Object.values(statusRules).every(({ pt, en }) => pt.text && en.text)).toBe(true)
    expect(equipment.filter(({ description }) => description).map(({ id }) => id).every((id) => gearDescriptionsEn[id])).toBe(true)
    const people = [...ancestries.flatMap(({ features }) => features), ...classes.flatMap(({ features }) => features), ...perks]
    expect(people.every(({ page, original, text, englishText }) => text && (englishText || englishPeopleText[`${page}:${original}`]))).toBe(true)
  })

  it('capitalizes every word of catalog titles while preserving acronyms and punctuation', () => {
    expect(titleCase('animador de objetos')).toBe('Animador De Objetos')
    expect(titleCase('até 3 DV, mestre-cuca e (Des)acelerar')).toBe('Até 3 DV, Mestre-Cuca E (Des)Acelerar')
    expect(nameInLanguage(perks.find(({ id }) => id === 'secret-of-mana')!, true)).toBe('Secret Of Mana')
    expect(nameInLanguage(spells.find(({ id }) => id === 'ward')!, false)).toBe('Escudo Arcano')
  })

  it('keeps printed pages and matching topic coverage when switching guide languages', () => {
    const topics = playerGuide.flatMap(({ topics }) => topics)
    const english = englishPlayerGuide.flatMap(({ topics }) => topics)
    expect(topics.every(({ pages }) => pages.length > 0)).toBe(true)
    expect(english.map(({ id, pages }) => [id, pages])).toEqual(topics.map(({ id, pages }) => [id, pages]))
    expect(english.every(({ title, text }) => title && text.length > 0 && text.every(Boolean))).toBe(true)
  })

  it.each([
    ['aurumvorax', 135, 'Status Immunities', 'Sickened'],
    ['dragon-young', 139, 'Status Immunities', 'Berserk, Charmed, Confused, Frightened'],
    ['snakeman', 149, 'Status Immunities', 'Sickened'],
    ['troglodyte', 151, 'Status Immunities', 'Sickened'],
    ['deep-one', 159, 'Status Immunities', 'Charmed, Paralyzed, Unconscious'],
    ['yellow-mould', 175, 'Status Immunities', 'Berserk, Charmed, Confused, Fatigue, Frightened, Prone, Restrained, Sickened, Suffocating, Unconscious'],
    ['ghost', 177, 'Immune', 'Acid, Cold, Fire, Poison, Shock; Physical from non-Relics'],
    ['shadow', 179, 'Status Immunities', 'Charmed, Fatigue, Frightened, Paralyzed, Prone, Restrained, Sickened, Suffocating, Unconscious'],
  ] as const)('preserves the full %s stat from Alpha 4 p. %i', (id, page, label, value) => {
    expect(creatureProfiles.find((profile) => profile.id === id)).toMatchObject({ page, stats: { [label]: value } })
  })
})
