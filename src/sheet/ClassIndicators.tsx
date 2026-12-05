import { BowArrow, createLucideIcon, FlaskRound, HandFist, Sparkles, Sword } from 'lucide-react'
import type { HeroClass } from '../catalog/people'
import { classHelp } from '../catalog/people-help'
import { useT } from './language'
import { RuleMarkers } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'
import { HelperText } from './HelperText'

const Dagger = createLucideIcon('Dagger', [
  ['path', { d: 'm9 12 6-7 6-2-2 6-7 6', key: 'blade' }],
  ['path', { d: 'm7 10 7 7M9 12l-5 5a2.1 2.1 0 0 0 3 3l5-5', key: 'hilt' }],
])

export function useClassMarkers() {
  const t = useT()
  return ({ casting, trainings }: HeroClass) => {
    const markers: RuleMarker[] = []
    if (trainings.includes('melee')) markers.push({ icon: Sword, tone: 'melee', label: t('Treino em Armas Brancas', 'Melee training') })
    if (trainings.includes('finesse')) markers.push({ icon: Dagger, tone: 'finesse', label: t('Treino em Finesse', 'Finesse training') })
    if (trainings.includes('ranged')) markers.push({ icon: BowArrow, tone: 'ranged', label: t('Treino em Pontaria', 'Ranged training') })
    if (trainings.includes('brawl')) markers.push({ icon: HandFist, tone: 'brawl', label: t('Treino em Briga', 'Brawl training') })
    if (casting) markers.push({ icon: Sparkles, tone: 'magic', label: t('Conjura feitiços', 'Casts spells') })
    if (trainings.includes('craft')) markers.push({ icon: FlaskRound, tone: 'craft', label: t('Treino em Ofício', 'Craft training') })
    return markers
  }
}

export function Complexity({ value }: { value: number }) {
  const t = useT()
  const label = t(`Dificuldade de jogar · ${value} de 5`, `Class difficulty · ${value} of 5`)
  return <HelperText text={t('Dificuldade de jogar', 'Class difficulty')} toggle><span className="class-difficulty" role="img" aria-label={label} tabIndex={0}>
    <span className="complexity-scale" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((step) => <span key={step} data-filled={step <= value} />)}
    </span>
  </span></HelperText>
}

export function ClassIndicators({ entry }: { entry: HeroClass }) {
  const markersFor = useClassMarkers()
  return <span className="class-indicators">
    <RuleMarkers markers={markersFor(entry)} />
    <Complexity value={classHelp[entry.id].complexity} />
  </span>
}
