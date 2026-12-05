import { classFeatureTitles, nameInLanguage, perkTitles, traitTitles } from '../catalog/editorial-names'
import { alchemyItemUse, alchemyRules, castingLimitReference, castingRules, deliveries, spellReferences, trinketRules } from '../catalog/magic'
import {
  englishAlchemyItems, englishAlchemyItemUse, englishAlchemyRules, englishCastingRules, englishDeliveries,
  englishSpellReferences, englishSpells, englishTrinketRules,
} from '../catalog/magic-en'
import { englishPeopleNames } from '../catalog/character-names'
import type { Character } from '../domain/character'
import { money } from '../domain/choices'

const redundancyNotes = {
  replaceElf: {
    pt: 'A mesa manteve a concessão obrigatória da classe e substituiu a concessão élfica.',
    en: 'The table kept the mandatory class grant and replaced the elven grant.',
  },
  keepElf: {
    pt: `A mesa manteve ${traitTitles['naturally-attuned']} no feitiço obrigatório e substituiu a concessão de classe.`,
    en: 'The table kept Naturally Attuned on the mandatory spell and replaced the class grant.',
  },
  keepSecret: {
    pt: `A mesa manteve ${perkTitles['magical-secret']} no feitiço obrigatório e substituiu a concessão de classe.`,
    en: 'The table kept Magical Secret on the mandatory spell and replaced the class grant.',
  },
  replaceBoth: {
    pt: `A mesa manteve ${perkTitles['magical-secret']} no feitiço obrigatório e substituiu as concessões da classe e do elfo.`,
    en: 'The table kept Magical Secret on the mandatory spell and replaced the class and elven grants.',
  },
}

export function exportMagic(sheet: Character, english: boolean) {
  const sourceName = (source: string) => english
    ? source === classFeatureTitles['page-master'] ? 'Page Master' : englishPeopleNames.get(source) ?? source : source
  let redundancy: { pt: string; en: string } | undefined
  if (sheet.overlapRuling === 'elf-replacement') redundancy = redundancyNotes.replaceElf
  if (sheet.overlapRuling === 'class-replacement') redundancy = sheet.classReplacementSource === 'elf' ? redundancyNotes.keepElf : redundancyNotes.keepSecret
  if (sheet.overlapRuling === 'class-and-elf-replacement') redundancy = redundancyNotes.replaceBoth
  const magic = sheet.spells.length ? {
    feiticos: sheet.spells.map(({ entry, source, casts, temporary }) => {
      const { original: _original, page: _page, aliases: _aliases, ...publicSpell } = entry
      return {
        ...publicSpell, ...(english ? englishSpells[entry.id] : {}), name: nameInLanguage(entry, english),
        origem: sourceName(source),
        ...(temporary && { temporario: true }),
        conjuracoes: casts.map((cast) => english
          ? { ...cast, name: cast.id[0].toUpperCase() + cast.id.slice(1), source: sourceName(cast.source) }
          : cast),
      }
    }),
    regras: english ? englishCastingRules : castingRules,
    formasDeEntrega: english ? englishDeliveries : deliveries,
    amuletos: english ? englishTrinketRules : trinketRules,
    referenciasDeUso: english ? englishSpellReferences : spellReferences,
    referenciaDeLimiteDeConjuracao: sheet.castMax !== null ? english ? castingLimitReference.en : castingLimitReference.pt : undefined,
    redundancia: redundancy?.[english ? 'en' : 'pt'],
    ...(sheet.mana === null ? {
      recursos: english
        ? 'This character can use zero-cost castings. The current sources grant no Mana pool or numerical spending limit.'
        : 'Esta ficha permite conjurações sem gasto de Mana. Nenhuma fonte presente concede reserva de Mana ou limite numérico de gasto.',
    } : {}),
  } : null
  const alchemy = sheet.formulas.length ? {
    regras: english ? englishAlchemyRules : alchemyRules,
    valorDeOficioPorJornadaCobre: sheet.craftLimit,
    formulas: sheet.formulas.map(({ original, page: _page, ...formula }) => {
      const enKind = formula.kind && englishAlchemyItemUse[formula.kind]
      return {
        ...formula,
        name: nameInLanguage({ ...formula, original }, english),
        ...(english ? { kind: enKind && enKind.name, description: englishAlchemyItems[formula.id] } : {}),
        valor: money(formula.price, english),
        custoEmMateriaisCobre: 500,
        requisito: english ? 'Equipped Alchemy Tools' : 'Ferramentas de alquimia equipadas',
        uso: formula.kind ? english ? enKind && enKind.description : alchemyItemUse[formula.kind] : undefined,
      }
    }),
  } : null
  return { magic, alchemy }
}
