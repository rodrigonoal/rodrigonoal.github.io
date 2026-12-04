import { useState } from 'react'
import { elementName } from '../catalog/draconic'
import type { Character } from '../domain/character'
import { isResistanceElement, resistanceElements, resistanceSupply } from '../domain/damage-play'
import type { ResistanceElement } from '../domain/damage-play'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { SelectField } from './controls'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export function PlayResistance({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [element, setElement] = useState<ResistanceElement>()
  const [carried, setCarried] = useState(false)
  const count = (id: ResistanceElement) => sheet.gear.lines.find(({ key }) => key === resistanceSupply(id))?.carried ?? 0
  const available = element ? count(element) : 0
  const enabled = !current.dead && !current.conditions.has('incapacitated')

  return <details className="reference play-recovery-source">
    <summary>{t('Poções de resistência', 'Resistance potions')}</summary>
    <div className="play-tracker-body">
      <p className="mechanics"><MechanicalText text={t('Por 1 hora, reduza em 1 o dano por dado do elemento e ganhe +2 nos testes de resistência contra ataques e feitiços desse elemento.',
        'For 1 hour, reduce damage of the element by 1 per die and gain +2 to Saves against attacks and magic of that element.')} /></p>
      {resistanceElements.map((id) => {
        const remaining = state.resistanceEffects?.[id]
        return remaining && <p className="quiet" key={id}>{elementName(id, english)} · {t(`${remaining} rodadas restantes`, `${remaining} rounds left`)}</p>
      })}
      <SelectField id="play-resistance-element" label={t('Elemento da poção', 'Potion element')} value={element ?? ''}
        options={resistanceElements.map((id) => ({ id, name: elementName(id, english) }))} onChange={(value) => {
          setElement(isResistanceElement(value) ? value : undefined)
          setCarried(isResistanceElement(value) && count(value) > 0)
        }} disabled={!enabled} />
      {(element === 'cold' || element === 'fire') && <p className="quiet">{element === 'cold'
        ? t('Também protege contra o frio extremo durante a duração.', 'Also protects against extreme cold for the duration.')
        : t('Também protege contra o calor sufocante durante a duração.', 'Also protects against sweltering heat for the duration.')}</p>}
      {element && <SelectField id="play-resistance-source" label={t('Origem da poção de resistência', 'Resistance potion source')}
        value={carried ? 'carried' : 'provided'} options={[
          ...(available ? [{ id: 'carried', name: t(`Da carga · ${available}`, `Carried · ${available}`) }] : []),
          { id: 'provided', name: t('Recebida na mesa', 'Provided at the table') },
        ]} onChange={(value) => setCarried(value === 'carried')} disabled={!enabled} />}
      <div className="play-tracker-buttons"><button type="button" className="button" disabled={!enabled || !element || carried && !available}
        onClick={() => {
          if (!element) return
          act({ type: 'resistance-potion', element, carried })
          setElement(undefined)
          setCarried(false)
        }}>{t('Registrar poção de resistência', 'Record resistance potion')}</button></div>
    </div>
  </details>
}
