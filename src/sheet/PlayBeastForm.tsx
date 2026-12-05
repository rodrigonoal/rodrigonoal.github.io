import { useState } from 'react'
import { beastForms, eligibleBeast, formDurations, isFormDuration } from '../domain/beast-play'
import type { FormDuration } from '../domain/beast-play'
import { between } from '../domain/condition-effects'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { BeastReference } from './BeastReference'
import { QuantityField, SelectField } from './controls'
import { MechanicalText } from './MechanicalText'
import { useLanguage, useT } from './language'
import { formatSessionTime } from './session-time'

export function PlayBeastForm({ level, current, act, forced = false }: {
  level: number; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void; forced?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [form, setForm] = useState('')
  const [duration, setDuration] = useState<FormDuration>('round')
  const [mana, setMana] = useState('0')
  const [usesAction, setUsesAction] = useState(false)
  const beast = eligibleBeast(form, level)
  const costMax = Math.min(current.mana ?? 0, current.castMax ?? 0)
  const shownDuration = duration === 'continual' && level < 6 ? 'round' : duration
  const dazedFocus = shownDuration === 'focus' && current.focusNeedsAction
  const durationNames = {
    round: t('1 rodada', '1 Round'), focus: t('Concentração', 'Focus'), continual: t('Contínua', 'Continual'),
  }
  const ready = !!beast && (forced || current.canCast && mana !== '' && between(Number(mana), 0, costMax) && (!dazedFocus || usesAction))
  const options = beastForms.filter(({ id }) => eligibleBeast(id, level)).map((entry) => ({
    id: entry.id, name: `${language === 'en' ? entry.original : entry.name} · ${entry.hd} ${t('DV', 'HD')}`,
  })).sort((a, b) => a.name.localeCompare(b.name, language))

  const fields = <div className="play-tracker-body">
    <p className="mechanics"><MechanicalText text={forced
      ? t('Uma vez por Jornada, assuma uma forma de fera ao cair a 0 PV e recupere os PV indicados na ficha da fera, até seu máximo.',
        'Once per Shift when reduced to 0 HP, take a Beast form and regain the Beast’s listed HP up to your maximum.')
      : t('Ao conjurar Metamorfose em si, você também pode realizar uma ação da fera. A Concentração da sua própria forma dispensa Mana.',
        'When you cast Polymorph on yourself, you may also take one of the Beast’s Actions. Focusing on your own form costs no Mana.')} /></p>
    <SelectField id={forced ? 'play-force-beast' : 'play-polymorph-beast'} label={t('Forma de fera', 'Beast form')} value={beast?.id ?? ''}
      options={options} onChange={(id) => setForm(id)} />
    {forced && beast && <p className="quiet" role="status">{t(
      `PV ao voltar · ${Math.min(current.maxHp ?? 0, Number(beast.hp))}`,
      `HP after returning · ${Math.min(current.maxHp ?? 0, Number(beast.hp))}`,
    )}</p>}
    {!forced && <>
      <SelectField id="play-form-duration" label={t('Duração da Metamorfose', 'Polymorph duration')} value={shownDuration}
        options={formDurations.filter((value) => value !== 'continual' || level >= 6).map((value) => ({ id: value, name: durationNames[value] }))}
        onChange={(value) => { if (isFormDuration(value)) setDuration(value) }} />
      {dazedFocus && <label className="check-field"><input type="checkbox" checked={usesAction}
        onChange={(event) => setUsesAction(event.target.checked)} />
        {t('Gastar uma ação para se Concentrar (Atordoado)', 'Use an Action to Focus (Dazed)')}</label>}
      <QuantityField id="play-form-mana" label={t('Custo de Mana confirmado na mesa', 'Mana cost confirmed at the table')}
        min={0} max={costMax} value={mana} onChange={setMana} />
    </>}
    <div className="play-tracker-buttons"><button className="button" type="button" disabled={!ready} onClick={() => {
      if (!beast) return
      act(forced ? { type: 'druid-force', beast: beast.id }
        : { type: 'druid-form', beast: beast.id, duration: shownDuration, mana: Number(mana), usesAction })
      setUsesAction(false)
    }}>{forced ? t('Ativar Força da natureza', 'Use Force of Nature') : t('Assumir forma', 'Take Beast form')}</button></div>
  </div>
  return forced ? <section className="reference play-force-form" aria-label={t('Força da natureza', 'Force of Nature')}>{fields}</section>
    : <details className="reference play-recovery-source"><summary>{t('Metamorfose em si', 'Self Polymorph')}</summary>{fields}</details>
}

export function ActiveBeastForm({ current, state, druidLevel, act }: {
  current: ReturnType<typeof playResources>; state: PlayState; druidLevel: number; act: (action: PlayAction) => void
}) {
  const t = useT()
  const language = useLanguage()
  const { beast } = current
  const form = state.beastForm
  if (!beast || !form) return null
  const potion = form.duration === 'potion' ? form : undefined
  const bonus = Math.floor((druidLevel + 2) / 4)
  const duration = potion ? t('Poção de Metamorfose', 'Polymorph Potion') + ' · ' + formatSessionTime(potion.remaining, language === 'en')
    : form.duration === 'round' ? t('1 rodada', '1 Round')
    : form.duration === 'focus' ? t('Concentração sem custo de Mana', 'Focus without Mana cost') : t('Contínua', 'Continual')
  return <details className="reference play-tracker-panel">
    <summary>{t('Forma de fera', 'Beast form')} · {language === 'en' ? beast.original : beast.name}</summary>
    <div className="play-tracker-body">
      <p className="quiet">{duration}</p>
      {current.gaseous ? <p className="quiet">{t('Forma Gasosa impede os Ataques da fera.', 'Gaseous Form prevents the Beast’s Attacks.')}</p>
        : <p className="mechanics"><MechanicalText text={[
          potion ? t('Use os sentidos e as ações da fera. Você conserva suas próprias ações e habilidades quando a forma permite.',
            'Use the Beast’s senses and Actions. You retain your own Actions and Abilities when your form allows it.')
            : t('Use sua perícia de Conjuração para as ações da fera.', 'Use your Cast Skill for the Beast’s Actions.'),
          bonus && t(`Selvageria soma ${bonus} ao dano dos seus ataques de fera.`, `Savagery adds ${bonus} to damage from your Beast attacks.`),
          druidLevel >= 6 && t('Seus ataques de fera ignoram imunidade a dano de fontes que não sejam relíquias.',
            'Your Beast attacks ignore immunity to damage from non-Relics.'),
        ].filter(Boolean).join(' ')} /></p>}
      <BeastReference beast={beast} inPlay size={current.size} dice={current.attackDice} tableProfile={current.formProfile} />
      {!potion && <div className="play-tracker-buttons"><button className="button" type="button" onClick={() => act({ type: 'end-form' })}>
        {t('Encerrar forma de fera', 'End Beast form')}</button></div>}
    </div>
  </details>
}
