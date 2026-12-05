import { useState } from 'react'
import type { Character } from '../domain/character'
import { wardReactionPreview } from '../domain/play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { spellManaRefund } from '../domain/spell-casting'
import { moxieDamageDie, validMoxieRoll } from '../domain/pugilist-play'
import type { WardReaction } from '../domain/ward-play'
import { QuantityField, SelectField } from './controls'
import { useT } from './language'
import { MechanicalText } from './MechanicalText'
import { MoxieRollField } from './MoxieRollField'

export function PlayWardReaction({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const [picked, setPicked] = useState('')
  const [source, setSource] = useState('')
  const [target, setTarget] = useState('')
  const [mana, setMana] = useState('1')
  const [damage, setDamage] = useState('')
  const [outcome, setOutcome] = useState('')
  const [reduction, setReduction] = useState('')
  const [moxie, setMoxie] = useState('')
  const [recorded, setRecorded] = useState<{ finalDamage: number; self: boolean; refund: number }>()
  const wards = current.wards.filter(({ basic }) => !basic)
  if (!wards.length) return null
  const ward = wards.find(({ id }) => String(id) === picked) ?? (wards.length === 1 ? wards[0] : undefined)
  const resolvedTarget = ward?.self && ward.count === 1 ? 'self' : ward && !ward.self ? 'other' : target
  const ready = ward && (source === 'attack' || source === 'spell') && (resolvedTarget === 'self' || resolvedTarget === 'other')
    && (outcome === 'passed' || outcome === 'failed') && mana !== '' && damage !== ''
  const action: WardReaction | undefined = ready ? {
    type: 'ward-reaction', id: ward.id, source, target: resolvedTarget, mana: Number(mana), damage: Number(damage), outcome,
    reduction: outcome === 'passed' && reduction !== '' ? Number(reduction) : undefined,
  } : undefined
  const preview = action && wardReactionPreview(state, sheet, action, current)
  const moxieDie = moxieDamageDie(current, action?.target === 'self' ? preview ?? 0 : 0)
  const moxieRoll = moxieDie && moxie ? Number(moxie) : undefined
  const refund = action ? spellManaRefund(sheet.countPerk('quality-assurance') > 0, action.mana, action.outcome === 'failed') : 0
  const limit = Math.min(current.castMax ?? 0, current.mana ?? 0)
  const options = wards.map(({ id, self, count }, index) => ({ id: String(id), name: t(`Escudo Arcano ${index + 1}`, `Ward ${index + 1}`)
    + ` · ${count} ${t(count === 1 ? 'alvo' : 'alvos', count === 1 ? 'target' : 'targets')}${self ? ` · ${t('inclui você', 'includes you')}` : ''}` }))

  return <details className="reference play-recovery-source">
    <summary>{t('Reação de Escudo Arcano', 'Ward reaction')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t('Quando um alvo protegido sofrer dano de um ataque ou feitiço, gaste Mana e informe o teste e a redução rolados na mesa.',
        'When a protected target takes damage from an attack or spell, spend Mana and record the check and reduction rolled at the table.')} /></p>
      {wards.length > 1 && <SelectField id="play-ward-effect" label={t('Qual Escudo Arcano se aplica?', 'Which Ward applies?')}
        value={ward ? String(ward.id) : ''} options={options} onChange={(value) => { setPicked(value); setTarget('') }} />}
      {ward?.self && ward.count > 1 && <SelectField id="play-ward-hit-target" label={t('Alvo atingido', 'Target hit')}
        value={target} options={[{ id: 'self', name: t('Meu personagem', 'My character') }, { id: 'other', name: t('Outro alvo protegido', 'Another protected target') }]}
        onChange={setTarget} />}
      <SelectField id="play-ward-source" label={t('Origem do dano', 'Damage source')} value={source}
        options={[{ id: 'attack', name: t('Ataque', 'Attack') }, { id: 'spell', name: t('Feitiço', 'Spell') }]} onChange={setSource} />
      <QuantityField id="play-ward-damage" label={t('Dano após Armadura e outros ajustes', 'Damage after Armor and other adjustments')} min={1}
        value={damage} onChange={setDamage} />
      <QuantityField id="play-ward-mana" label={t('Mana da reação', 'Reaction Mana')} min={1} max={limit} value={mana} onChange={setMana} />
      <SelectField id="play-ward-result" label={t('Teste de Escudo Arcano na mesa', 'Ward check at the table')} value={outcome}
        options={[{ id: 'passed', name: t('Sucesso', 'Success') }, { id: 'failed', name: t('Falha', 'Failure') }]} onChange={setOutcome} />
      {outcome === 'passed' && <QuantityField id="play-ward-reduction" label={t(`Total rolado para redução · ${Number(mana) || 0}d6`,
        `Rolled damage reduction · ${Number(mana) || 0}d6`)} min={Number(mana) || 1} max={Math.min(Number.MAX_SAFE_INTEGER, (Number(mana) || 1) * 6)}
        value={reduction} onChange={setReduction} />}
      {preview !== undefined && <p className="mechanics" aria-live="polite"><strong className="mechanic-key">
        {t(`Dano final · ${preview} PV`, `Final damage · ${preview} HP`)}</strong>
        {refund > 0 && ` · ${t('Recuperação de Mana', 'Quality Assurance')} · +${refund} Mana`}</p>}
      {recorded && <p role="status">{recorded.self ? t('Dano registrado', 'Damage recorded') : t('Dano para o outro alvo', 'Damage for the other target')}
        {' · '}{recorded.finalDamage} {t('PV', 'HP')}{recorded.refund > 0 && ` · ${recorded.refund} Mana ${t('recuperada', 'recovered')}`}</p>}
      <MoxieRollField id="play-ward-moxie" sides={moxieDie} value={moxie} onChange={setMoxie} />
      <div className="play-tracker-buttons"><button type="button" className="button" disabled={preview === undefined || !validMoxieRoll(moxieDie, moxieRoll)} onClick={() => {
        if (!action || preview === undefined) return
        act({ ...action, moxieRoll })
        setRecorded({ finalDamage: preview, self: action.target === 'self', refund })
        setDamage('')
        setOutcome('')
        setReduction('')
        setMoxie('')
      }}>{t('Registrar reação de Escudo Arcano', 'Record Ward reaction')}</button></div>
    </div>
  </details>
}
