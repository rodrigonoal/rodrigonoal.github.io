import { memo, useId, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { BookOpen, PencilLine, Plus, Users } from 'lucide-react'
import { creatureActions } from '../catalog/creature-actions'
import { titleCase } from '../catalog/editorial-names'
import { actionType, creatureVariants, gmCreatureById, gmCreatures } from '../catalog/gm-creatures'
import type { GmCreature } from '../catalog/gm-creatures'
import { changeEnemyHp, gmLimits, nextGmId, patchGmEnemy } from '../domain/gm-table'
import type { EncounterEdit, GmEncounter, GmEnemy } from '../domain/gm-table'
import { beastSize, beastStatText, creatureStatLabels } from './BeastReference'
import { BookPages } from './BookPages'
import { fold } from './controls'
import { GmCounters } from './GmCounters'
import { MechanicalText } from './MechanicalText'
import { gmParticipantInspectorId, participantDetails } from './GmParticipantInspector'
import { GmAppearance, GmAvatar, GmConditions, GmHpAdjust, GmPresence, GmResource } from './GmParticipants'
import { GmActedButton, GmRoster } from './GmRoster'
import { eligibleBestiaryCreature } from '../domain/player-creatures'
import { creatureUses } from './CreatureReference'
import type { BestiaryUse } from './CreatureReference'
import { PlayDialog } from './PlayDialog'
import { displayName, useLanguage, useT } from './language'

export function addProfileEnemies(encounter: GmEncounter, profileId: string, name: string, copies: number, variant = 0): GmEncounter {
  const profile = gmCreatureById.get(profileId)
  if (!profile || !Number.isInteger(copies) || copies < 1 || encounter.enemies.length + copies > gmLimits.enemies) return encounter
  const { hp: maxHp, morale } = creatureVariants(profile)[variant] ?? creatureVariants(profile)[0]
  if (!Number.isInteger(maxHp) || maxHp < 1) return encounter
  const enemies = [...encounter.enemies]
  for (let index = 0; index < copies; index++) {
    enemies.push({ id: nextGmId(enemies), name: uniqueName(enemies, name), profileId, variant, hp: maxHp, maxHp, armor: profile.armor,
      morale, attacks: '', conditions: [], color: 'red', symbol: 'skull' })
  }
  return { ...encounter, enemies }
}

function uniqueName(enemies: GmEnemy[], name: string) {
  let instance = name
  let suffix = 2
  while (enemies.some((enemy) => enemy.name === instance)) instance = `${name.slice(0, gmLimits.name - 8)} ${suffix++}`
  return instance
}

const profileSearch = gmCreatures.map((entry) => ({ entry, text: fold(`${entry.name} ${entry.original} ${entry.type}`),
  types: entry.type.split(/[ ()]+/) }))
const hitDiceOptions = [...new Set(gmCreatures.map(({ hd }) => hd))].sort((a, b) => a - b)

function GmEnemyFacts({ enemy, onMorale, className = 'gm-enemy-stats' }: {
  enemy: GmEnemy; onMorale: () => void; className?: string
}) {
  const t = useT()
  const creature = enemy.profileId ? gmCreatureById.get(enemy.profileId) : undefined
  return <dl className={className}>
    {creature && <div><dt>{t('DV', 'HD')}</dt><dd>{creature.hd}</dd></div>}
    <div><dt>{t('Armadura', 'Armor')}</dt><dd>{enemy.armor ?? '—'}</dd></div>
    <div><dt><button type="button" className="text-button" onClick={onMorale}>{t('Moral', 'Morale')}</button></dt><dd>{enemy.morale ?? '—'}</dd></div>
  </dl>
}

function GmEnemyAvatar({ enemy, npc }: { enemy: GmEnemy; npc: boolean }) {
  return <GmAvatar name={enemy.name} color={enemy.color ?? (npc ? 'green' : 'red')}
    symbol={enemy.symbol ?? (npc ? 'person' : 'skull')} />
}

function GmEnemyHealth({ enemy, edit }: { enemy: GmEnemy; edit: EncounterEdit }) {
  const t = useT()
  return <GmResource value={enemy.hp} max={enemy.maxHp}
    change={(delta) => edit((current) => changeEnemyHp(current, enemy.id, delta), true, t('PV de criatura', 'Creature HP'))} />
}

function GmEnemyConditions({ enemy, edit, add }: { enemy: GmEnemy; edit: EncounterEdit; add: boolean }) {
  const t = useT()
  return <GmConditions values={enemy.conditions} add={add} change={(conditions) => edit((current) =>
    patchGmEnemy(current, enemy.id, (item) => ({ ...item, conditions })), true, t('Estado de criatura', 'Creature condition'))} />
}

const GmEnemyCard = memo(function GmEnemyCard({ enemy, npc, active, placed, acted, integrated, expanded, edit, onSelect, onMorale,
  onActedChange, details }: {
  enemy: GmEnemy; npc: boolean; active: boolean; placed: boolean; acted: boolean; integrated: boolean; expanded: boolean
  edit: EncounterEdit; onSelect: (id?: number) => void; onMorale: () => void; onActedChange?: (id: number) => void; details?: ReactNode
}) {
  return <article className="gm-enemy" data-participant={`creature-${enemy.id}`} data-roster-id={enemy.id}
    data-selected={active} data-defeated={enemy.hp === 0} aria-label={enemy.name}>
    <div className="gm-roster-card-heading">
      <button type="button" className="gm-enemy-title" aria-controls={integrated ? gmParticipantInspectorId : undefined}
        aria-expanded={expanded} onClick={() => onSelect(!integrated && active ? undefined : enemy.id)}>
        <GmEnemyAvatar enemy={enemy} npc={npc} />{enemy.name}</button>
      <div className="gm-roster-card-status">
        <GmPresence placed={placed} />
        {onActedChange && <GmActedButton acted={acted} onToggle={() => onActedChange(enemy.id)} />}
      </div>
    </div>
    <GmEnemyHealth enemy={enemy} edit={edit} />
    <div className="gm-hp-track" aria-hidden="true"><span style={{ width: `${100 * enemy.hp / enemy.maxHp}%` }} /></div>
    <GmEnemyFacts enemy={enemy} onMorale={onMorale} />
    <GmEnemyConditions enemy={enemy} edit={edit} add={!integrated && active} />
    {details}
  </article>
})

export function GmCreatureActions({ profileId, manual }: { profileId?: string; manual?: string }) {
  const t = useT()
  const language = useLanguage()
  const profile = profileId ? gmCreatureById.get(profileId) : undefined
  const rules = profile ? creatureActions[profile.id] : undefined
  const descriptions = profile?.referenceText?.[language] ?? (profile?.beast
    ? [...profile.beast.actions, ...profile.beast.abilities].map((item) => item[language])
    : [...(rules?.actions ?? []), ...(rules?.abilities ?? [])].map((item) => `${titleCase(item[language].name)}: ${item[language].text}`))
  return <div className="gm-actions">
    {profile && <details className="gm-creature-actions">
      <summary>{t('Ações e habilidades', 'Actions and abilities')}</summary>
      <ul>{descriptions.length > 0 ? descriptions.map((description, index) => {
        const separator = description.indexOf(':')
        return <li key={index}>{separator >= 0 && <><strong>{description.slice(0, separator)}</strong> · </>}
          <MechanicalText text={description.slice(separator + 1).trim()} /></li>
      }) : profile.attacks.map(([name, type, damage], index) => <li key={index}>
        <strong>{name}</strong> · {actionType(type, language === 'en')}{damage && ` · ${damage}`}
      </li>)}</ul>
    </details>}
    {profile && <details className="gm-creature-actions"><summary>{t('Perfil do Bestiário', 'Bestiary profile')}</summary>
      <dl className="gm-enemy-stats">
        <div><dt>{t('Tamanho', 'Size')}</dt><dd>{beastSize(profile.size, language === 'en')}</dd></div>
        {Object.entries(profile.stats).map(([key, value]) => <div key={key}>
          <dt>{language === 'en' ? key : creatureStatLabels[key] ?? ({ Zone: 'Zona', Morale: 'Moral', '# Appearing': 'Quantidade' } as Record<string, string>)[key] ?? key}</dt>
          <dd>{beastStatText(value, language === 'en')}</dd>
        </div>)}
      </dl>
    </details>}
    {manual && <p className="gm-preline">{manual}</p>}
    {!profile && !manual && <p className="quiet">{t('Nenhum ataque registrado.', 'No attacks recorded.')}</p>}
    {profile && <BookPages pages={[profile.page]} />}
  </div>
}

export function GmVariantSelect({ profile, value, onChange }: { profile: GmCreature; value: number; onChange: (variant: number) => void }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const variants = creatureVariants(profile)
  if (variants.length < 2) return null
  return <label className="field">{t('Variante', 'Variant')}
    <select value={value} onChange={(event) => onChange(Number(event.currentTarget.value))}>
      {variants.map(({ size, hp }, index) => <option value={index} key={size}>{beastSize(size, english)} · {hp} {t('PV', 'HP')}</option>)}
    </select>
  </label>
}

export function GmEnemies({ encounter, edit, selected, onSelect, onPlace, onMorale, npc = false, inspectorHost,
  inspectorOpen, onActedChange }: {
  encounter: GmEncounter; edit: EncounterEdit; selected?: number; onSelect: (id?: number) => void; onPlace: (id: number) => void
  onMorale: () => void; npc?: boolean
  inspectorHost?: HTMLElement | null; inspectorOpen?: boolean; onActedChange?: (id: number) => void
}) {
  const t = useT()
  const language = useLanguage()
  const formId = useId()
  const [dialog, setDialog] = useState<'custom' | 'bestiary'>()
  const [editing, setEditing] = useState<GmEnemy>()
  const [query, setQuery] = useState('')
  const [profileType, setProfileType] = useState('')
  const [profileUse, setProfileUse] = useState<BestiaryUse | ''>('')
  const [hd, setHd] = useState('')
  const [profileId, setProfileId] = useState('')
  const [variant, setVariant] = useState(0)
  const [shown, setShown] = useState(20)
  const integrated = inspectorHost !== undefined
  const matches = useMemo(() => {
    if (dialog !== 'bestiary') return []
    const words = query.trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(fold)
    return profileSearch.filter(({ entry, text, types }) => words.every((word) => text.includes(word))
      && (!profileType || types.includes(profileType)) && (!hd || entry.hd === Number(hd))
      && (!profileUse || eligibleBestiaryCreature(entry, profileUse))).map(({ entry }) => entry)
  }, [dialog, query, profileType, hd, profileUse])
  const profile = gmCreatureById.get(profileId)
  const close = () => { setDialog(undefined); setEditing(undefined) }
  const addCustom = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim()
    const maxHp = Number(data.get('maxHp'))
    const optional = (key: string) => data.get(key) === '' ? null : Number(data.get(key))
    if (!name) return
    const id = editing?.id ?? nextGmId(encounter.enemies)
    const activeHp = optional('hp') ?? editing?.hp ?? maxHp
    const item: GmEnemy = { ...editing, id, name, maxHp, hp: Math.max(0, Math.min(activeHp, maxHp)), kind: npc ? 'npc' : 'enemy',
      armor: optional('armor'), morale: optional('morale'), attacks: String(data.get('attacks')), notes: String(data.get('notes')),
      color: data.get('color') as GmEnemy['color'], symbol: data.get('symbol') as GmEnemy['symbol'], conditions: editing?.conditions ?? [],
      group: String(data.get('group') ?? '').trim() || undefined }
    edit((current) => editing ? patchGmEnemy(current, id, () => item) : { ...current, enemies: [...current.enemies, item] }, true,
      editing ? t('Edição de criatura', 'Creature edit') : t('Nova criatura', 'New creature'))
    onSelect(id)
    close()
  }
  const addProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    const fields = new FormData(event.currentTarget)
    const copies = Number(fields.get('copies'))
    const id = nextGmId(encounter.enemies)
    edit((current) => addProfileEnemies(current, profile.id, displayName(language, profile), copies, variant), true, t('Adição do Bestiário', 'Bestiary addition'))
    onSelect(id)
    if (fields.has('place')) onPlace(id)
    close()
  }
  const duplicate = (enemy: GmEnemy, original: boolean) => {
    const profileEntry = enemy.profileId ? gmCreatureById.get(enemy.profileId) : undefined
    const id = nextGmId(encounter.enemies)
    edit((current) => {
      if (current.enemies.length >= gmLimits.enemies) return current
      if (original && profileEntry) return addProfileEnemies(current, profileEntry.id, displayName(language, profileEntry), 1, enemy.variant)
      return { ...current, enemies: [...current.enemies, { ...enemy, id, name: uniqueName(current.enemies, enemy.name) }] }
    }, true, t('Duplicação de criatura', 'Creature duplication'))
    onSelect(id)
  }
  const full = encounter.enemies.length >= gmLimits.enemies
  const entries = encounter.enemies.filter((enemy) => (enemy.kind === 'npc') === npc)
  const participant = entries.find(({ id }) => id === selected)
  const heading = npc ? 'gm-npcs-heading' : 'gm-enemies-heading'
  const placed = useMemo(() => new Set(encounter.tokens.map(({ enemyId }) => enemyId)), [encounter.tokens])
  const acted = useMemo(() => new Set(encounter.acted?.enemyIds), [encounter.acted?.enemyIds])
  const placement = (enemy: GmEnemy) => placed.has(enemy.id)
  const remove = (enemy: GmEnemy) => {
    edit((current) => ({
      ...current,
      enemies: current.enemies.filter(({ id }) => id !== enemy.id),
      tokens: current.tokens.filter(({ enemyId }) => enemyId !== enemy.id),
      acted: current.acted && { ...current.acted, enemyIds: current.acted.enemyIds.filter((id) => id !== enemy.id) },
    }), true, t('Remoção de criatura', 'Creature removal'))
    onSelect(undefined)
  }
  const move = (id: number, neighbor?: number) => {
    if (neighbor === undefined) return
    edit((current) => {
      const enemy = current.enemies.find((item) => item.id === id)
      const other = current.enemies.find((item) => item.id === neighbor)
      if (!enemy || !other) return current
      return { ...current, enemies: current.enemies.map((item) => item.id === id ? other : item.id === neighbor ? enemy : item) }
    }, true, t('Ordem dos participantes', 'Participant order'))
  }
  const enemyDetails = (enemy: GmEnemy) => {
    const hasMarker = placement(enemy)
    const members = entries.filter((item) => (item.group ?? '') === (enemy.group ?? ''))
    const index = members.findIndex(({ id }) => id === enemy.id)
    return <div key={enemy.id} className="gm-enemy-detail">
      {integrated && <>
        <div className="gm-inspector-identity">
          <GmEnemyAvatar enemy={enemy} npc={npc} />
          <div className="gm-inspector-name">
            <h3>{enemy.name}</h3>
            <p className="quiet">{npc ? t('NPC ou aliado', 'NPC or ally') : t('Inimigo', 'Enemy')}{enemy.group && ` · ${enemy.group}`}</p>
          </div>
          <GmPresence placed={hasMarker} />
        </div>
        <div className="gm-inspector-resources">
          <div className="gm-hero-resource"><span>{t('PV', 'HP')}</span><GmEnemyHealth enemy={enemy} edit={edit} /></div>
        </div>
        <GmEnemyFacts enemy={enemy} onMorale={onMorale} className="gm-inspector-stats" />
        <div className="gm-inspector-conditions"><GmEnemyConditions enemy={enemy} edit={edit} add /></div>
      </>}
      <GmHpAdjust onChange={(delta) => edit((current) => changeEnemyHp(current, enemy.id, delta), true,
        delta < 0 ? t('Dano de criatura', 'Creature damage') : t('Cura de criatura', 'Creature healing'))} />
      <GmCreatureActions profileId={enemy.profileId} manual={enemy.attacks} />
      {enemy.notes && <p className="gm-preline">{enemy.notes}</p>}
      {integrated && <GmCounters counters={enemy.counters} compact onChange={(apply) => edit((current) =>
        patchGmEnemy(current, enemy.id, (item) => ({ ...item, counters: apply(item.counters ?? []) })), true, t('Contador de criatura', 'Creature counter'))} />}
      <div className="gm-actions-row">
        <button className="gm-button" type="button" disabled={!hasMarker && encounter.tokens.length >= gmLimits.tokens}
          onClick={() => onPlace(enemy.id)}>{hasMarker ? t('Selecionar no mapa', 'Select on map') : t('Colocar no mapa', 'Place on map')}</button>
        <button className="icon-action" type="button" aria-label={npc ? t('Editar NPC', 'Edit NPC') : t('Editar inimigo', 'Edit enemy')} onClick={() => {
          setEditing(enemy); setDialog('custom')
        }}><PencilLine size={17} aria-hidden="true" /></button>
      </div>
      <details className="gm-creature-actions"><summary>{t('Duplicar criatura', 'Duplicate creature')}</summary>
        <div className="gm-actions-row">
          <button type="button" className="gm-button" disabled={full} onClick={() => duplicate(enemy, false)}>{t('Copiar estado atual', 'Copy current state')}</button>
          {enemy.profileId && <button type="button" className="gm-button" disabled={full} onClick={() => duplicate(enemy, true)}>{t('Copiar perfil original', 'Copy original profile')}</button>}
        </div>
      </details>
      {integrated ? <details className="gm-creature-actions"><summary>{t('Gerenciar participante', 'Manage participant')}</summary>
        <div className="gm-actions-row">
          <button type="button" className="text-button" disabled={index <= 0} onClick={() => move(enemy.id, members[index - 1]?.id)}>{t('Mover para cima', 'Move up')}</button>
          <button type="button" className="text-button" disabled={index < 0 || index >= members.length - 1}
            onClick={() => move(enemy.id, members[index + 1]?.id)}>{t('Mover para baixo', 'Move down')}</button>
          <button type="button" className="text-button" onClick={() => remove(enemy)}>{npc ? t('Retirar NPC', 'Remove NPC') : t('Retirar inimigo', 'Remove enemy')}</button>
        </div>
      </details> : <button type="button" className="text-button" onClick={() => remove(enemy)}>{npc ? t('Retirar NPC', 'Remove NPC') : t('Retirar inimigo', 'Remove enemy')}</button>}
    </div>
  }
  return <section className="gm-panel" aria-labelledby={heading}>
    <div className="gm-panel-heading"><h2 id={heading}><Users size={18} aria-hidden="true" />{npc ? t('NPCs e aliados', 'NPCs and allies') : t('Inimigos', 'Enemies')}</h2>
      <button className="gm-button gm-add-participant" type="button" disabled={full} onClick={() => setDialog('custom')}
        aria-label={npc ? 'NPC' : t('Novo', 'New')} title={npc ? t('Adicionar NPC', 'Add NPC') : t('Adicionar inimigo', 'Add enemy')}>
        <Plus size={15} aria-hidden="true" /><span>{npc ? 'NPC' : t('Novo', 'New')}</span></button>
      {!npc && <button className="gm-button" type="button" disabled={full} onClick={() => {
        setQuery(''); setHd(''); setProfileType(''); setProfileUse(''); setProfileId(''); setShown(20); setDialog('bestiary')
      }}><BookOpen size={15} aria-hidden="true" />{t('Bestiário', 'Bestiary')}</button>}
    </div>
    {entries.length === 0 && <p className="quiet">{npc ? t('Nenhum NPC neste encontro.', 'No NPCs in this encounter.') : t('Nenhum inimigo neste encontro.', 'No enemies in this encounter.')}</p>}
    <GmRoster items={entries} selected={selected} placed={placement} render={(enemy) => {
      const active = selected === enemy.id
      return <GmEnemyCard key={enemy.id} enemy={enemy} npc={npc} active={active} placed={placement(enemy)} acted={acted.has(enemy.id)}
        integrated={integrated} expanded={active && (!integrated || inspectorOpen === true)} edit={edit} onSelect={onSelect}
        onMorale={onMorale} onActedChange={onActedChange} details={!integrated && active ? enemyDetails(enemy) : undefined} />
    }} />
    {integrated && inspectorOpen && participant && participantDetails(inspectorHost, enemyDetails(participant), `creature-${participant.id}`)}
    {dialog === 'custom' && <PlayDialog title={npc ? editing ? t('Editar NPC', 'Edit NPC') : t('Novo NPC', 'New NPC')
      : editing ? t('Editar inimigo', 'Edit enemy') : t('Novo inimigo', 'New enemy')} open wide onClose={close}
      footer={<button className="button" type="submit" form={formId}>{t('Salvar', 'Save')}</button>}>
      <form className="gm-form" id={formId} onSubmit={addCustom}>
        <div className="gm-fields">
          <label className="field">{t('Nome', 'Name')}<input name="name" required maxLength={gmLimits.name} defaultValue={editing?.name} /></label>
          <label className="field">{t('Grupo', 'Group')}<input name="group" maxLength={gmLimits.name} defaultValue={editing?.group} /></label>
        </div>
        <div className="gm-fields">
          <label className="field">{t('PV máximos', 'Max HP')}<input name="maxHp" required type="number" min="1"
            max={gmLimits.number} defaultValue={editing?.maxHp ?? 4} /></label>
          <label className="field">{t('PV atuais', 'Current HP')}<input name="hp" type="number" min="0" max={gmLimits.number} defaultValue={editing?.hp ?? ''} /></label>
          <label className="field">{t('Armadura', 'Armor')}<input name="armor" type="number" min="0"
            max={gmLimits.number} defaultValue={editing?.armor ?? ''} /></label>
          <label className="field">{t('Moral', 'Morale')}<input name="morale" type="number" min="0"
            max={gmLimits.number} defaultValue={editing?.morale ?? ''} /></label>
        </div>
        <div className="gm-fields"><GmAppearance entry={editing ?? { color: npc ? 'green' : 'red', symbol: npc ? 'person' : 'skull' }} /></div>
        <label className="field">{t('Ataques e anotações', 'Attacks and notes')}
          <textarea name="attacks" rows={3} maxLength={gmLimits.description} defaultValue={editing?.attacks} />
        </label>
        <label className="field">{t('Notas privadas', 'Private notes')}<textarea name="notes" rows={2} maxLength={gmLimits.description} defaultValue={editing?.notes} /></label>
      </form>
    </PlayDialog>}
    {dialog === 'bestiary' && <PlayDialog title={t('Bestiário do mestre', 'GM bestiary')} open wide onClose={close}
      footer={<button className="button" type="submit" form={formId} disabled={!profile || full}>{t('Adicionar ao encontro', 'Add to encounter')}</button>}>
      <form id={formId} className="gm-form" onSubmit={addProfile}>
        <label className="field">{t('Buscar criatura', 'Search creatures')}<input type="search" value={query} onChange={(event) => {
          setQuery(event.currentTarget.value); setProfileId(''); setShown(20)
        }} /></label>
        <div className="gm-fields">
          <label className="field">{t('Consultar', 'Use')}<select value={profileUse} onChange={(event) => { setProfileUse(event.currentTarget.value as BestiaryUse | ''); setProfileId(''); setShown(20) }}>
            <option value="">{t('Todas as criaturas', 'All creatures')}</option>
            {Object.entries(creatureUses).map(([value, name]) => <option value={value} key={value}>{name[language === 'en' ? 1 : 0]}</option>)}
          </select></label>
          <label className="field">{t('Tipo', 'Type')}<select value={profileType} onChange={(event) => { setProfileType(event.currentTarget.value); setProfileId(''); setShown(20) }}>
            <option value="">{t('Qualquer tipo', 'Any type')}</option>
            {[['Artificial', 'Artificial'], ['Beast', 'Fera'], ['Cryptid', 'Criptídeo'], ['Fae', 'Feérico'], ['Humanlike', 'Humanoide'], ['Outer', 'Extraplanar'], ['Primordial', 'Primordial'], ['Undead', 'Morto-vivo']]
              .map(([value, name]) => <option value={value} key={value}>{language === 'en' ? value : name}</option>)}
          </select></label>
          <label className="field">{t('Dados de Vida', 'Hit Dice')}<select value={hd} onChange={(event) => { setHd(event.currentTarget.value); setProfileId(''); setShown(20) }}>
            <option value="">{t('Qualquer DV', 'Any HD')}</option>
            {hitDiceOptions.map((value) => <option key={value}>{value}</option>)}
          </select></label>
        </div>
        <p className="quiet" role="status">{t(`${matches.length} perfis`, `${matches.length} profiles`)}</p>
        <div className="gm-bestiary-results" role="group" aria-label={t('Perfis do Bestiário', 'Bestiary profiles')}>
          {matches.slice(0, shown).map((entry) => <button key={entry.id} className="gm-pick" type="button"
            aria-pressed={profileId === entry.id} onClick={() => { setProfileId(entry.id); setVariant(0) }}>
            <strong>{displayName(language, entry)}</strong><small>{entry.hd} {t('DV', 'HD')} · {entry.hp} {t('PV', 'HP')}</small>
          </button>)}
        </div>
        {matches.length > shown && <button className="gm-button" type="button" onClick={() => setShown((value) => value + 20)}>
          {t('Mostrar mais', 'Show more')}</button>}
        {profile && <>
          <h3>{displayName(language, profile)}</h3>
          <p>{t('Armadura', 'Armor')} {profile.armor ?? '—'} · {t('Moral', 'Morale')} {creatureVariants(profile)[variant].morale ?? '—'}</p>
          <GmVariantSelect profile={profile} value={variant} onChange={setVariant} />
          <GmCreatureActions profileId={profile.id} />
          <label className="field">{t('Cópias', 'Copies')}<input name="copies" type="number" min="1" required
            max={gmLimits.enemies - encounter.enemies.length} defaultValue="1" /></label>
          <label><input type="checkbox" name="place" /> {t('Posicionar a primeira cópia no mapa', 'Place the first copy on the map')}</label>
        </>}
      </form>
    </PlayDialog>}
  </section>
}
