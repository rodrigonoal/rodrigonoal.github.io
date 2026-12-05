import { Crosshair, Diamond, Sword } from 'lucide-react'
import { deliveries } from '../catalog/magic'
import { englishDeliveries } from '../catalog/magic-en'
import { distanceText } from './distance'
import { useLanguage, useT } from './language'

export function TimeUnits() {
  const t = useT()
  const rows = [
    [t('Rodada', 'Round'), t('Cerca de 10 segundos', 'About 10 seconds'), t('Combate', 'Combat')],
    [t('Cena', 'Scene'), t('10 minutos · cerca de 60 Rodadas', '10 minutes · about 60 Rounds'), t('Exploração, Pausa e rituais', 'Exploration, Breathers and Rituals')],
    [t('Jornada', 'Shift'), t('6 horas · 36 Cenas', '6 hours · 36 Scenes'), t('Viagem, Estudo e Descanso', 'Travel, Study and Rest')],
  ]
  return <table className="guide-time" aria-label={t('Unidades de tempo', 'Units of time')}>
    <thead><tr><th scope="col">{t('Unidade', 'Unit')}</th><th scope="col">{t('Duração', 'Duration')}</th><th scope="col">{t('Uso', 'Use')}</th></tr></thead>
    <tbody>{rows.map(([unit, duration, use]) => <tr key={unit}><th scope="row">{unit}</th><td>{duration}</td><td>{use}</td></tr>)}</tbody>
  </table>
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
      <h3>{title}</h3>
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
