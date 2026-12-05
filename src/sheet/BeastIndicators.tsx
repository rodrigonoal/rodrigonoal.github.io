import { Droplets, Ear, Eye, Feather, Footprints, Lightbulb, Link, Mountain, PawPrint, Waves, createLucideIcon } from 'lucide-react'
import { beastsWithVenomousAttacks, mountSizes } from '../catalog/beasts'
import type { Beast } from '../catalog/beasts'
import { creatureActions } from '../catalog/creature-actions'
import { isBeastType } from '../catalog/creature-profiles'
import type { CreatureProfile } from '../catalog/creature-profiles'
import { formatDistance } from './distance'
import { useLanguage, useT } from './language'
import { damageTypes } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'

const Web = createLucideIcon('Web', [
  ['path', { d: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7', key: 'strands' }],
  ['path', { d: 'm12 4 7 4v8l-7 4-7-4V8l7-4Z', key: 'outer' }],
  ['path', { d: 'm12 8 3.5 2v4L12 16l-3.5-2v-4L12 8Z', key: 'inner' }],
])

const Horseshoe = createLucideIcon('Horseshoe', [
  ['path', { d: 'M3 4h4v8a5 5 0 0 0 10 0V4h4v8a9 9 0 0 1-18 0Z', key: 'shoe' }],
  ['path', { d: 'M5 8h.01M19 8h.01M6 16h.01M18 16h.01M12 19h.01', key: 'nails' }],
])

export function useBeastMarkers() {
  const t = useT()
  const english = useLanguage() === 'en'
  const distance = (feet: number) => formatDistance(feet, english, true)

  return (creature: Beast | CreatureProfile): RuleMarker[] => {
    const speed = creature.stats.Speed ?? ''
    const base = Number.parseInt(speed, 10)
    const fly = speed.match(/\bFly\b(?: (\d+)')?/)
    const glide = speed.match(/(\d+)' with Glide\b/)
    const swim = speed.match(/\bSwim\b(?: (\d+)')?/)
    const climb = speed.match(/\bClimb\b(?: (\d+)')?/)
    const cling = speed.includes('Cling')
    const mobility: RuleMarker[] = []
    if (fly) mobility.push({ icon: Feather, tone: 'exploration', label: `${t('Voo', 'Fly')} · ${distance(fly[1] ? Number(fly[1]) : base)}` })
    if (glide) mobility.push({ icon: Feather, tone: 'exploration', label: `${t('Planar', 'Glide')} · ${distance(Number(glide[1]))}` })
    if (swim) mobility.push({ icon: Waves, tone: 'cold', label: `${t('Natação', 'Swim')} · ${distance(swim[1] ? Number(swim[1]) : base)}` })
    if (climb || cling) {
      const label = climb
        ? cling ? t('Escalada e aderência', 'Climb and cling') : t('Escalada', 'Climb')
        : t('Aderência a superfícies', 'Cling to surfaces')
      mobility.push({ icon: Mountain, tone: 'exploration', label: `${label} · ${distance(climb?.[1] ? Number(climb[1]) : base)}` })
    }
    if (!mobility.length && base >= 60) {
      const amount = distance(base)
      mobility.push({ icon: Footprints, tone: 'exploration', label: `${t('Velocidade em terra', 'Land speed')} · ${amount}`, amount })
    }

    const rules = creatureActions[creature.id]
    const abilities = new Set('abilities' in creature
      ? creature.abilities.map(({ en }) => en.split(':', 1)[0])
      : rules?.abilities?.map(({ en }) => en.name))
    const actions = 'actions' in creature ? creature.actions.map(({ en }) => en) : rules?.actions?.map(({ en }) => en.text)
    const senses = creature.stats.Senses
    const special = [
      abilities.has('Webs') && { icon: Web, tone: 'magic', label: t('Teias', 'Webs') },
      abilities.has('Pack Hunter') && { icon: PawPrint, tone: 'melee', label: t('Caça em grupo', 'Pack Hunter') },
      actions?.some((action) => /(?:\band|[:,])\s+Restrained\b/.test(action))
        && { icon: Link, tone: 'melee', label: t('Pode deixar o alvo Contido', 'Can restrain its target') },
      senses === 'Darksight' && { icon: Eye, tone: 'magic', label: t('Visão no escuro', 'Darksight') },
      senses === 'Echolocation' && { icon: Ear, tone: 'cold', label: t('Ecolocalização', 'Echolocation') },
      abilities.has('Bioluminescent') && { icon: Lightbulb, tone: 'social', label: t('Bioluminescência', 'Bioluminescence') },
      !swim && abilities.has('Amphibious') && { icon: Droplets, tone: 'cold', label: t('Respira no ar e na água', 'Breathes air and water') },
    ].find((marker) => marker !== false)
    const markers = (special ? [...mobility, special] : mobility).slice(0, 2)
    if (beastsWithVenomousAttacks.has(creature.id)) {
      markers.push({ ...damageTypes.Veneno, label: t('Ataque venenoso', 'Venomous attack') })
    }
    if (mountSizes.has(creature.size) && (!('type' in creature) || isBeastType(creature))) {
      markers.push({ icon: Horseshoe, tone: 'melee', label: t('Porte de montaria para um ser Médio', 'Mount-sized for a Medium rider') })
    }
    return markers
  }
}
