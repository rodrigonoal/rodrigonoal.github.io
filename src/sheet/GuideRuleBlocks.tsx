import { Crosshair, Diamond, Sword } from 'lucide-react'
import { deliveries } from '../catalog/magic'
import { titleCase } from '../catalog/editorial-names'
import { englishDeliveries } from '../catalog/magic-en'
import { baseMovement, rangeLimits, rangeNames } from '../domain/gear'
import { distanceText, feetPerSquare, formatDistance, metersPerSquare } from './distance'
import { useLanguage, useT } from './language'

function GuideTable({ label, headings, rows }: { label: string; headings: string[]; rows: string[][] }) {
  return <table className="guide-table" aria-label={label}>
    <thead><tr>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
    <tbody>{rows.map(([name, ...values]) => <tr key={name}>
      <th scope="row">{name}</th>
      {values.map((value, index) => <td key={headings[index + 1]}>{value}</td>)}
    </tr>)}</tbody>
  </table>
}

export function TimeUnits() {
  const t = useT()
  const rows = [
    [t('Rodada', 'Round'), t('Cerca de 10 segundos', 'About 10 seconds'), t('Combate', 'Combat')],
    [t('Cena', 'Scene'), t('10 minutos · cerca de 60 Rodadas', '10 minutes · about 60 Rounds'), t('Exploração, Pausa e rituais', 'Exploration, Breathers and Rituals')],
    [t('Jornada', 'Shift'), t('6 horas · 36 Cenas', '6 hours · 36 Scenes'), t('Viagem, Estudo e Descanso', 'Travel, Study and Rest')],
  ]
  return <GuideTable label={t('Unidades de tempo', 'Units of time')} headings={[t('Unidade', 'Unit'), t('Duração', 'Duration'), t('Uso', 'Use')]} rows={rows} />
}

export function BaseSpeeds() {
  const t = useT()
  const english = useLanguage() === 'en'
  const rows = [2, 4, 6].map((dexterity) => {
    const feet = baseMovement(dexterity)!
    return [`${dexterity}–${dexterity + 1}`, formatDistance(feet, english, true), String(feet / feetPerSquare)]
  })
  return <>
    <p>{t(`Cada quadrado mede ${metersPerSquare} m (${feetPerSquare} pés no original). A tabela mostra a Velocidade base, antes dos modificadores.`,
      `Each square is ${feetPerSquare} ft (${metersPerSquare} m). The table shows base Speed before modifiers.`)}</p>
    <GuideTable label={t('Velocidade base', 'Base Speed')}
      headings={[t('Destreza', 'Dexterity'), t('Por turno', 'Per turn'), t('Quadrados', 'Squares')]} rows={rows} />
  </>
}

export function CombatRanges() {
  const t = useT()
  const english = useLanguage() === 'en'
  const close = rangeLimits.close
  const near = rangeLimits.near
  const distance = (feet: number) => formatDistance(feet, english, true)
  const closeSquares = close / feetPerSquare
  const nearSquares = near / feetPerSquare
  const rows = [
    [t(rangeNames.close, 'Close'), t(`Até ${distance(close)}`, `Up to ${distance(close)}`), t(`Até ${closeSquares}`, `Up to ${closeSquares}`)],
    [t(rangeNames.near, 'Near'), t(`Mais de ${distance(close)} até ${distance(near)}`, `Over ${distance(close)} up to ${distance(near)}`),
      t(`Mais de ${closeSquares} até ${nearSquares}`, `Over ${closeSquares} up to ${nearSquares}`)],
    [t(rangeNames.far, 'Far'), t(`Mais de ${distance(near)}, à vista na Cena`, `Over ${distance(near)}, within sight in the Scene`),
      t(`Mais de ${nearSquares}`, `Over ${nearSquares}`)],
  ]
  return <GuideTable label={t('Alcances de combate', 'Combat ranges')}
    headings={[t('Alcance', 'Range'), t('Distância', 'Distance'), t('Quadrados', 'Squares')]} rows={rows} />
}

export function SpellDeliveries() {
  const t = useT()
  const english = useLanguage() === 'en'
  const catalog = english ? englishDeliveries : deliveries
  const diagrams = {
    touch: t('O conjurador alcança um alvo adjacente.', 'The caster reaches an adjacent Target.'),
    remote: t('O feitiço alcança um alvo à distância.', 'The Spell reaches a distant Target.'),
    aura: t('A área circular tem o conjurador no centro.', 'The circular area is centered on the caster.'),
    cone: t('A área se abre à frente do conjurador.', 'The area widens in front of the caster.'),
    cube: t('O cubo ocupa uma área visível à distância.', 'The Cube occupies a visible area at a distance.'),
    line: t('A área segue em faixa reta a partir do conjurador.', 'The area forms a straight band from the caster.'),
    sphere: t('A esfera tem seu próprio centro à distância.', 'The Sphere has its own center at a distance.'),
    glyph: t('A marca no chão origina a área ao disparar.', 'The mark on the ground is the origin of the area when triggered.'),
    imbue: t('A arma leva o feitiço até o alvo do ataque.', 'The Weapon delivers the Spell to the Target of its Attack.'),
  }
  const groups = [
    { title: t('Em um alvo', 'On a Target'), ids: ['touch', 'remote'] },
    { title: t('Em uma área', 'Over an area'), ids: ['aura', 'cone', 'line', 'cube', 'sphere'] },
    { title: t('Com preparo', 'With preparation'), ids: ['glyph', 'imbue'] },
  ]

  return <div className="guide-delivery">
    <p className="guide-diagram-key"><span className="guide-caster" /> {t('Conjurador', 'Caster')} <Crosshair size={16} aria-hidden="true" /> {t('Alvo', 'Target')} <span className="guide-area-key" /> {t('Área', 'Area')}</p>
    {groups.map(({ title, ids }) => <section key={title}>
      <h3>{titleCase(title)}</h3>
      <div className="guide-delivery-grid">{ids.map((id) => {
        const { name, cost, description, upcast } = catalog.find((delivery) => delivery.id === id)!
        return <figure className="guide-delivery-card" key={id}>
          <div className="guide-diagram" data-delivery={id} role="img" aria-label={diagrams[id as keyof typeof diagrams]}>
            <span className="guide-zone" />
            <span className="guide-caster" />
            {(id === 'touch' || id === 'remote' || id === 'imbue') && <Crosshair className="guide-target" aria-hidden="true" />}
            {id === 'sphere' && <span className="guide-center" />}
            {id === 'glyph' && <Diamond className="guide-center guide-rune" aria-hidden="true" />}
            {id === 'imbue' && <Sword className="guide-weapon" aria-hidden="true" />}
          </div>
          <figcaption>
            <p className="guide-delivery-title"><strong>{name}</strong><span>{cost} Mana</span></p>
            <p>{distanceText(description, english)}</p>
            {upcast && <p className="guide-upcast">{distanceText(upcast, english)}</p>}
          </figcaption>
        </figure>
      })}</div>
    </section>)}
  </div>
}
