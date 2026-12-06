import { useMemo, useState } from 'react'
import { BookOpen, Plus } from 'lucide-react'
import { creatureVariants, gmCreatures } from '../catalog/gm-creatures'
import type { GmCreature } from '../catalog/gm-creatures'
import { gmRules, gmRuleTables } from '../catalog/gm-rules'
import type { GmRule, GmRuleTable } from '../catalog/gm-rules'
import { BookPages } from './BookPages'
import { creatureType } from './CreatureReference'
import { GmCreatureActions, GmVariantSelect } from './GmEnemies'
import { LibraryHeader } from './LibraryHeader'
import { MechanicalText } from './MechanicalText'
import ReferenceLookup from './ReferenceLookup'
import type { LookupEntry } from './ReferenceLookup'
import { displayName, useLanguage, useT } from './language'

const tableById = new Map(gmRuleTables.map((table) => [table.id, table]))
type AddCreature = (id: string, name: string, variant: number) => void
const gmKeywords: Record<string, string> = {
  'encontros-liga': 'encontro aleatório random encounter',
  'estrutura-aventuras': 'facção assentamento problema settlement hook rumor',
  'viagem-mestre': 'deslocamento clima navegação tempo random encounter encontro aleatório',
  'conduzir-inimigos': 'moral morale combate prioridade zona recarga comportamento Reaction',
  'exploracao-e-armadilhas': 'relógio clock dungeon armadilha armadilhas trap portas',
  'tesouro': 'saque treasures tesouros loot',
}

function GmTableReader({ table }: { table: GmRuleTable }) {
  const t = useT()
  const language = useLanguage() === 'en' ? 1 : 0
  const [result, setResult] = useState('')
  const amount = Number(result)
  const d66 = table.dice === 'd66'
  const valid = Number.isSafeInteger(amount) && (!d66 || amount >= 11 && amount <= 66 && amount % 10 >= 1 && amount % 10 <= 6)
  const found = valid && table.rows.find(({ first, last }) => amount >= first && amount <= last)
  const range = ({ first, last }: GmRuleTable['rows'][number]) => first === last ? String(first) : last === Infinity ? `${first}+` : `${first}–${last}`
  return <section className="gm-rule-table">
    <h3>{table.title[language]}</h3>
    {table.dice && <>
      <label className="field">{t(`Resultado informado · ${table.dice}`, `Entered result · ${table.dice}`)}
        <input type="number" inputMode="numeric" min={table.rows[0].first} step="1"
          value={result} onChange={(event) => setResult(event.currentTarget.value)} />
      </label>
      {result !== '' && <p className={found ? 'gm-table-result' : 'warning'} role="status">{found
        ? found.result[language] : t('Nenhuma entrada para esse resultado.', 'No entry matches this result.')}</p>}
    </>}
    <table className="rule-table">
      <thead><tr>{table.dice && <th scope="col">{table.dice}</th>}<th scope="col">{t('Entrada', 'Entry')}</th></tr></thead>
      <tbody>{table.rows.map((item) => <tr key={item.first} data-matched={item === found || undefined}>
        {table.dice && <th scope="row">{range(item)}</th>}<td>{item.result[language]}</td>
      </tr>)}</tbody>
    </table>
    <BookPages pages={[table.page]} />
  </section>
}

function RuleText({ rule }: { rule: GmRule }) {
  const language = useLanguage() === 'en' ? 1 : 0
  return <div className="gm-rule-text">
    {rule.paragraphs.map((paragraph, index) => <p key={index}><MechanicalText text={paragraph[language]} /></p>)}
    <BookPages pages={rule.pages} />
    {rule.tables?.map((id) => <GmTableReader key={id} table={tableById.get(id)!} />)}
  </div>
}

function CreatureText({ entry, addCreature }: { entry: GmCreature; addCreature: AddCreature }) {
  const t = useT()
  const language = useLanguage()
  const [variant, setVariant] = useState(0)
  const name = displayName(language, entry)
  const { hp, morale } = creatureVariants(entry)[variant]
  return <div className="gm-rule-text">
    <GmVariantSelect profile={entry} value={variant} onChange={setVariant} />
    <p>{creatureType(entry.type, language === 'en')} · {entry.hd} {t('DV', 'HD')} · {hp} {t('PV', 'HP')}</p>
    <p>{t('Armadura', 'Armor')} {entry.armor ?? '—'} · {t('Moral', 'Morale')} {morale ?? '—'}</p>
    <GmCreatureActions profileId={entry.id} />
    <button className="gm-button" type="button" onClick={() => addCreature(entry.id, name, variant)}>
      <Plus size={16} aria-hidden="true" />{t('Adicionar ao encontro', 'Add to encounter')}
    </button>
  </div>
}

export function GmLookup({ addCreature, initialQuery, initialEntry, notice, autoFocus, favorites }: {
  addCreature: AddCreature; initialQuery?: string; initialEntry?: string; notice?: string; autoFocus?: boolean
  favorites?: Parameters<typeof ReferenceLookup>[0]['favorites']
}) {
  const t = useT()
  const language = useLanguage()
  const index = language === 'en' ? 1 : 0
  const entries = useMemo<LookupEntry[]>(() => [
    ...gmRules.map((rule) => ({
      id: rule.id, title: rule.title[index], category: t('Guia do Mestre', 'GM guide'),
      keywords: `${rule.title.join(' ')} ${gmKeywords[rule.id] ?? ''} ${rule.paragraphs.flat().join(' ')}`,
      content: () => <RuleText rule={rule} />,
    })),
    ...gmRuleTables.map((table) => ({
      id: table.id, title: table.title[index], category: t('Tabela', 'Table'),
      keywords: `${table.title.join(' ')} ${gmKeywords[table.id] ?? ''} ${table.rows.flatMap(({ result }) => result).join(' ')}`,
      content: () => <GmTableReader table={table} />,
    })),
    ...gmCreatures.map((entry) => ({
      id: entry.id, title: displayName(language, entry), category: t('Bestiário do mestre', 'GM bestiary'),
      keywords: `${entry.name} ${entry.original} ${entry.type} ${creatureType(entry.type, false)} bestiário criaturas bestiary creatures`,
      content: () => <CreatureText key={entry.id} entry={entry} addCreature={addCreature} />,
    })),
  ], [language, index, addCreature])
  return <>
    {notice && <p className="gm-notice" role="status">{notice}</p>}
    <ReferenceLookup extra={entries} initialQuery={initialQuery} initialEntry={initialEntry} includePlayerCreatures={false} autoFocus={autoFocus} favorites={favorites} />
  </>
}

export function GmGuide({ addCreature, notice }: { addCreature: AddCreature; notice: string }) {
  const t = useT()
  const language = useLanguage() === 'en' ? 1 : 0
  return <main className="library-page gm-guide" id="gm-guia" tabIndex={-1}>
    <LibraryHeader title={t('Guia do Mestre', 'GM Guide')} icon={<BookOpen size={23} />} />
    <section className="gm-panel" aria-label={t('Busca nas regras e no Bestiário', 'Search rules and bestiary')}>
      <GmLookup addCreature={addCreature} notice={notice} autoFocus={false} />
    </section>
    <div className="gm-guide-topics">
      {gmRules.map((rule) => <details className="reference guide-topic" key={rule.id}>
        <summary>{rule.title[language]}</summary><div className="guide-text"><RuleText rule={rule} /></div>
      </details>)}
    </div>
  </main>
}
