import aura from '../assets/delivery/aura.png?inline'
import cone from '../assets/delivery/cone.png?inline'
import cube from '../assets/delivery/cube.png?inline'
import glyph from '../assets/delivery/glyph.png?inline'
import imbue from '../assets/delivery/imbue.png?inline'
import line from '../assets/delivery/line.png?inline'
import remote from '../assets/delivery/remote.png?inline'
import sphere from '../assets/delivery/sphere.png?inline'
import touch from '../assets/delivery/touch.png?inline'
import type { DeliveryId } from '../domain/spell-calculator'
import { useT } from './language'

const diagrams = { aura, cone, cube, glyph, imbue, line, remote, sphere, touch }
const alternatives = {
  touch: ['O conjurador alcança um alvo adjacente.', 'The caster reaches an adjacent Target.'],
  remote: ['O feitiço alcança um alvo à distância.', 'The Spell reaches a distant Target.'],
  aura: ['A área circular tem o conjurador no centro.', 'The circular area is centered on the caster.'],
  cone: ['A área se abre à frente do conjurador.', 'The area widens in front of the caster.'],
  cube: ['O cubo ocupa uma área visível à distância.', 'The Cube occupies a visible area at a distance.'],
  line: ['A área segue em faixa reta a partir do conjurador.', 'The area forms a straight band from the caster.'],
  sphere: ['A esfera tem seu próprio centro à distância.', 'The Sphere has its own center at a distance.'],
  glyph: ['A marca no chão origina a área ao disparar.', 'The mark on the ground is the origin of the area when triggered.'],
  imbue: ['A arma leva o feitiço até o alvo do ataque.', 'The Weapon delivers the Spell to the Target of its Attack.'],
} as const

export function DeliveryDiagram({ delivery }: { delivery: DeliveryId }) {
  const t = useT()
  const [pt, en] = alternatives[delivery]
  return <img className="guide-diagram" data-delivery={delivery} src={diagrams[delivery]} alt={t(pt, en)}
    width={660} height={300} loading="lazy" decoding="async" />
}
