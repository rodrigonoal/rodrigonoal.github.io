import { useState } from 'react'
import { classFeatureTitles } from '../catalog/editorial-names'
import { spellById } from '../domain/abilities'
import type { Character } from '../domain/character'
import type { PlayAction, PlayState, playResources } from '../domain/play'
import { studiedCount } from '../domain/study-play'
import { FilterableSelectField } from './controls'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export function PlayWizard({ sheet, state, current, act }: {
  sheet: Character; state: PlayState; current: ReturnType<typeof playResources>; act: (action: PlayAction) => void
}) {
  const t = useT()
  const language = useLanguage()
  const [picked, setPicked] = useState('')
  const known = new Set(sheet.spells.map(({ entry }) => entry.id))
  const options = [...spellById.values()].filter(({ id }) => !known.has(id)).map((spell) => ({
    id: spell.id, name: displayName(language, spell),
  })).sort((a, b) => a.name.localeCompare(b.name, language))
  const studied = studiedCount(state.studyDice)
  const available = studied > 0 && !current.dead && !current.conditions.has('incapacitated')
  const learned = sheet.spells.filter(({ temporary }) => temporary)

  return <details className="reference play-recovery-source">
    <summary>{t(classFeatureTitles['page-master'], 'Page Master')}</summary>
    <div className="play-tracker-body play-healing-form">
      <p className="mechanics"><MechanicalText text={t('Gaste 1 dado de Estudo para aprender um feitiço até o fim da Jornada.',
        'Spend 1 Studied die to learn a Spell until the end of the Shift.')} /></p>
      <p className="quiet">{t(`Dados de Estudo disponíveis · ${studied}`, `Studied dice available · ${studied}`)}</p>
      <FilterableSelectField id="play-wizard-learn" label={t('Feitiço a aprender', 'Spell to learn')} value={picked}
        searchLabel={t('Buscar feitiço', 'Search spells')} options={options} disabled={!available} onChange={setPicked} />
      <div className="play-tracker-buttons"><button className="button" type="button"
        disabled={!available || !options.some(({ id }) => id === picked)} onClick={() => {
          act({ type: 'learn-wizard-spell', spell: picked })
          setPicked('')
        }}>{t('Aprender pela Jornada', 'Learn for the Shift')}</button></div>
      {learned.length > 0 && <p role="status">{t('Até o fim da Jornada', 'Until the end of the Shift')} · {learned.map(({ entry }) =>
        displayName(language, entry)).join(', ')}</p>}
    </div>
  </details>
}
