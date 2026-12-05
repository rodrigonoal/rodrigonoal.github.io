import { bite, claw, combo, magicWard, melee, rule } from './creature-rule-text'
import type { CreatureRules } from './creature-rule-text'

const amphibious = rule('Anfíbio', 'Respira ar e água.', 'Amphibious', 'Breathes air and water.')
const terror = rule('Terror I', 'A primeira vez que inimigos a veem e no início de seus turnos, testam Vontade. Falha causa Amedrontado até passar num turno seguinte ou por Cd4 Rodadas depois.',
  'Terror I', 'Enemies make a Will Save on first seeing it and at the start of their Turns. Failure Frightens until a later pass, or for Cd4 Rounds afterward.')
const hagShape = rule('Alterar forma', 'Conjuração sobre si com Concentração. Assume a aparência de um Humanoide Médio.',
  'Shapeshift', 'A Focused Cast on itself. It takes the appearance of a Medium Humanlike.')

// Alpha 4 pp. 153–157. Three familiar profiles and Blink Dog live with the other familiar and Beast types.
export const faeRules: Readonly<Record<string, CreatureRules>> = {
  brollachan: {
    actions: [rule('Tentáculo', 'Ataque corpo a corpo, Próximo · 9 (2d8).', 'Tendril', 'Melee Attack, Near · 9 (2d8).')],
    abilities: [
      rule('Engolfar', 'Outros seres no mesmo espaço ficam Em Chamas (2d6).', 'Engulfer', 'Other Beings in its space are Burning (2d6).'),
      rule('Amorfo', 'Pode se mover para espaços ocupados por seres.', 'Formless', 'Can move into a space occupied by Beings.'),
      rule('Enlouquecer I', 'Inimigos testam Vontade na primeira vez que escutam e no início de seus turnos. Falha causa Confuso até um sucesso posterior ou por Cd4 Rodadas depois.',
        'Maddening I', 'Enemies make a Will Save on first hearing it and at turn start. Failure Confuses until a later pass, or for Cd4 Rounds afterward.'),
    ],
  },
  doppelganger: {
    actions: [
      rule('Alterar forma', 'Conjuração sobre si com Concentração, uma vez por minuto. Assume a aparência humanoide de um ser que já viu.',
        'Shapechange', 'A Focused self Cast once per minute. Looks like a humanoid-shaped Being it has seen.'),
      bite('6 (d12)'),
    ],
    abilities: [rule('Sósia', 'As habilidades inimigas o tratam como aliado enquanto o inimigo acreditar no disfarce.',
      'Doppelgang', 'Enemy abilities treat it as an Ally while the enemy believes the disguise.')],
  },
  'hag-green': {
    actions: [
      combo('Duas garras.', 'Two claws.'),
      rule('Garra', 'Ataque corpo a corpo · 4 (d8). O segundo acerto de garra no mesmo alvo neste turno também o deixa Contido.',
        'Claw', 'Melee Attack · 4 (d8). The second claw hit on the same Target this Turn also Restrains it.'),
      hagShape,
    ],
    abilities: [
      amphibious,
      rule('Sumir', 'Ao se mover, fica Invisível com o que carrega e com o ser que estiver mantendo Contido. Exige Concentração.',
        'Fade Out', 'When it Moves, it becomes Invisible with its carried items and any Being it has Restrained. Requires Focus.'),
      magicWard(2),
      rule('Terror I', 'Inimigos testam Vontade na primeira vez que a veem e no início dos seus turnos e ficam Amedrontados (Cd4) na falha.',
        'Terror I', 'Enemies make a Will Save on first seeing it and at turn start, becoming Frightened (Cd4) on failure.'),
    ],
  },
  'hag-grove': {
    actions: [
      combo('Duas garras e uma mordida. Alvo atingido pelas três fica Contido e sofre 18 (4d8) no início dos turnos da bruxa.',
        'Two claws and one bite. A Target hit by all three is Restrained and takes 18 (4d8) at the start of the hag’s Turns.'),
      bite('7 (d8+3)'), claw('7 (d8+3)'), hagShape,
    ],
    abilities: [
      rule('Onisciência do bosque', 'Percebe todos os seres no bosque que reivindica como domínio.',
        'Blair Omniscience', 'Is aware of every Being in the woodland it claims as its domain.'),
      magicWard(1), terror,
    ],
  },
  'hag-sea': {
    actions: [
      rule('Olhar mortífero', 'Conjuração por visão contra Vontade de um ser Amedrontado, três vezes por dia · 13 (3d8) e mais 2 (d4) Fadiga.',
        'Death Glare', 'Sight Cast against Will of a Frightened Being, three times daily · 13 (3d8) and 2 (d4) Fatigue.'),
      claw('3 (d6)'),
    ],
    abilities: [amphibious, magicWard(1), terror],
  },
  mermaid: {
    actions: [
      rule('Chamar terror', 'Conjuração uma vez por dia. O terror marinho a que está vinculada chega em Cd4.',
        'Call Terror', 'Cast once daily. Its Bonded sea terror arrives in Cd4.'),
      rule('Canção encantadora', 'Conjuração com Concentração. Inimigos testam Vontade na primeira vez que ouvem e no início dos seus turnos. Na falha, ficam Enfeitiçados (Cd4) e só podem se mover na direção da sereia.',
        'Enchanting Song', 'Cast with Focus. Enemies make a Will Save on first hearing and at turn start. On failure they are Charmed (Cd4) and can only move toward the mermaid.'),
      melee('Tridente', 'Trident', '3 (d6)'),
      rule('Trazer tempestade', 'Conjuração uma vez por dia. Cria tempestade até uma milha por Cd4 horas.',
        'Storm Bringer', 'Cast once daily. Creates a storm out to one mile for Cd4 hours.'),
    ],
    abilities: [
      amphibious, magicWard(1),
      rule('Imortal do mar', 'Em contato com um corpo de água, não pode cair abaixo de 1 PV.',
        'Immortal of the Sea', 'Cannot drop below 1 HP while in contact with a body of water.'),
      rule('Vínculo de terror', 'Tem Vínculo com terror marinho como um kraken, serpente marinha ou Beisht Kione Dhoo.',
        'Terror-Bound', 'Bound to a sea terror such as a kraken, sea serpent or Beisht Kione Dhoo.'),
    ],
  },
  nymph: {
    actions: [rule('Beijo da ninfa', 'Conjuração por Toque contra Vontade. Amaldiçoa (Cd8 Rodadas), permitindo respirar somente água.',
      'Nymph’s Kiss', 'Touch Cast against Will. Curses (Cd8 Rounds) so the Target can only breathe water.')],
    abilities: [amphibious, magicWard(1)],
  },
  satyr: {
    actions: [
      rule('Sono', 'Conjuração uma vez por dia em quem ouvir. Deixa Inconsciente (Cd6 ou até acordar).',
        'Sleep', 'Cast on listeners once daily. Applies Unconscious (Cd6 or until awakened).'),
      rule('Encantar', 'Conjuração contra Vontade de quem ouvir, uma vez por dia. Deixa Enfeitiçado durante a Concentração. O alvo deve se aproximar do sátiro e gastar sua ação obedecendo.',
        'Charm', 'Cast against Will of listeners once daily. Charms while Focused. The Target must move toward the satyr and use its Action to obey.'),
      melee('Chifres', 'Horns', '5 (2d4)'),
      rule('Medo', 'Conjuração contra Vontade de quem ouvir, uma vez por dia. Deixa Amedrontado (Cd4).',
        'Fear', 'Cast against Will of listeners once daily. Applies Frightened (Cd4).'),
    ],
    abilities: [
      magicWard(1),
      rule('Flauta de Pã', 'Sono, Encantar e Medo exigem a flauta.', 'Panpipes', 'Sleep, Charm and Fear require its panpipes.'),
    ],
  },
  unicorn: {
    actions: [
      rule('Curar', 'Conjuração por Toque, uma vez por dia. Recupera 7 (2d6) PV e encerra Cego, Confuso, Paralisado ou Enjoado.',
        'Heal', 'Touch Cast once daily. Restores 7 (2d6) HP and ends Blinded, Confused, Paralyzed or Sickened.'),
      combo('Dois coices e uma chifrada.', 'Two hooves and one horn attack.'),
      melee('Coice', 'Hoof', '4 (d8)'), melee('Chifrada', 'Horn', '4 (d8)'),
      rule('Teleportar', 'Conjuração uma vez por dia. Teleporta a si e seus cavaleiros até alcance Distante.',
        'Teleport', 'Cast once daily. Teleports itself and its riders out to Far.'),
    ],
    abilities: [magicWard(3), rule('Regeneração I', 'Recupera 4 (d8) PV em cada turno próprio.',
      'Regenerate I', 'Regains 4 (d8) HP on each of its Turns.')],
  },
  'will-o-wisp': {
    actions: [
      rule('Descarga vital', 'Conjuração por Toque contra Fortitude · 5 (d10). Cura a criatura pelo dano causado.',
        'Life Zap', 'Touch Cast against Endure · 5 (d10). Heals the creature by damage dealt.'),
      rule('Dissipar-se', 'Conjuração sobre si com Concentração. Fica Invisível pela duração.',
        'Dissipate', 'A Focused self Cast makes it Invisible for the duration.'),
    ],
    abilities: [
      rule('Defesa sobrenatural', 'Testes de conjuração contra ele e ataques com armas melhoradas por magia sofrem Desvantagem.',
        'Wyrd Ward', 'Cast Checks targeting it and attacks with magically enhanced Weapons have Hinder.'),
      rule('Luminoso', 'Ilumina até 30 pés.', 'Illuminating', 'Sheds light out to 30 feet.'),
    ],
  },
}
