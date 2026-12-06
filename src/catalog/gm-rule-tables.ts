export type Translation = readonly [pt: string, en: string]
export type GmTableRow = { first: number; last: number; result: Translation }
export type GmRuleTable = {
  id: string; title: Translation; page: number; dice?: string; rows: GmTableRow[]
}

const row = (first: number, last: number, pt: string, en: string): GmTableRow => ({ first, last, result: [pt, en] })
const numbered = (entries: readonly Translation[]) => entries.map(([pt, en], index) => row(index + 1, index + 1, pt, en))
const d66 = (entries: readonly Translation[]) => entries.map(([pt, en], index) => {
  const result = 11 + Math.floor(index / 6) * 10 + index % 6
  return row(result, result, pt, en)
})

const verbs: Translation[] = [['Proteja', 'Protect'], ['Elimine', 'Eliminate'], ['Escolte', 'Escort'],
  ['Obtenha', 'Retrieve'], ['Investigue', 'Investigate'], ['Impeça', 'Prevent']]
const hooks = [
  [['um evento', 'an event'], ['uma facção', 'a faction'], ['um item', 'an item'], ['um local', 'a location'], ['um monstro', 'a monster'], ['uma pessoa', 'a person']],
  [['uma facção', 'a faction'], ['uma informação', 'some information'], ['um item', 'an item'], ['um local', 'a location'], ['um monstro', 'a monster'], ['uma pessoa', 'a person']],
  [['uma facção', 'a faction'], ['informações', 'information'], ['um item', 'an item'], ['um monstro', 'a monster'], ['uma pessoa', 'a person'], ['uma anomalia', 'an anomaly']],
  [['informações secretas', 'secret information'], ['um item', 'an item'], ['um monstro perigoso', 'a dangerous monster'], ['um monstro ameaçado', 'an endangered monster'], ['uma pessoa perigosa', 'a dangerous person'], ['uma pessoa ameaçada', 'an endangered person']],
  [['uma anomalia', 'an anomaly'], ['um evento suspeito', 'a suspicious event'], ['uma facção suspeita', 'a suspicious faction'], ['um item suspeito', 'a suspicious item'], ['um local suspeito', 'a suspicious location'], ['uma pessoa suspeita', 'a suspicious person']],
  [['uma anomalia perigosa', 'a dangerous anomaly'], ['a divulgação de informações', 'the spread of information'], ['uma conjuração duvidosa', 'a questionable casting'], ['um plano sinistro', 'a sinister plan'], ['um ritual sombrio', 'a dark ritual'], ['uma tomada de poder', 'a hostile takeover']],
] as const

export const gmRuleTables: GmRuleTable[] = [
  { id: 'distancia-npc', title: ['Distância do encontro', 'Encounter distance'], page: 12, dice: 'd6', rows: [
    row(1, 1, 'Imediata', 'Close'), row(2, 4, 'Próxima', 'Near'), row(5, 6, 'Distante, se houver espaço', 'Far, where possible'),
  ] },
  { id: 'reacao', title: ['Reação de NPC', 'NPC reaction'], page: 12, dice: '2d6', rows: [
    row(2, 3, 'Violenta. Parte para o ataque.', 'Violent. Attacks immediately.'),
    row(4, 6, 'Hostil. Pode atacar.', 'Hostile. Likely to attack.'),
    row(7, 9, 'Desconfiada. Pode estar confusa.', 'Distrustful. Possibly confused.'),
    row(10, 11, 'Neutra. Considera uma saída pacífica.', 'Neutral. Open to leaving peacefully.'),
    row(12, Infinity, 'Amigável. Pode se tornar aliada.', 'Friendly. Open to becoming an ally.'),
  ] },
  { id: 'zonas', title: ['Zonas e comportamento dos inimigos', 'Enemy zones and behavior'], page: 14, rows: numbered([
    ['Vanguarda. Aproxima-se para usar ataques corpo a corpo.', 'Frontline. Moves Close for melee attacks.'],
    ['Linha intermediária. Aproxima-se para atacar e depois recua para alcance Próximo. Com metade dos PV ou menos, age como retaguarda.',
      'Midline. Moves Close to attack and then retreats to Near. At half HP or less, acts as backline.'],
    ['Retaguarda. Fica Distante para atacar à distância ou conjurar.', 'Backline. Keeps Far away to cast or attack at range.'],
  ]) },
  { id: 'armadilhas', title: ['Armadilhas e resistências', 'Traps and saves'], page: 17, rows: numbered([
    ['Lâmina · Reflexos · d8', 'Blade · Reflex · d8'],
    ['Desabamento · Reflexos · 3d6 e Contido', 'Cave-in · Reflex · 3d6 and Restrained'],
    ['Dardos · Reflexos · d6', 'Darts · Reflex · d6'],
    ['Onda de pavor · Vontade · Amedrontado por 1 hora', 'Dread wave · Will · Frightened for 1 hour'],
    ['Choque elétrico · Fortitude · d6 e Atordoado por 1 rodada', 'Electric shock · Endure · d6 and Dazed for 1 round'],
    ['Chamas · Reflexos · Em Chamas (Cd6)', 'Flame · Reflex · Burning (Cd6)'],
    ['Gás · Fortitude · Enjoado (dano Cd6)', 'Gas · Endure · Sickened (Cd6 damage)'],
    ['Atordoamento psíquico · Vontade · Paralisado por 1 hora', 'Psychic stun · Will · Paralyzed for 1 hour'],
    ['Laço · Reflexos · Contido', 'Snare · Reflex · Restrained'],
    ['Espinhos · Reflexos · d6, em dobro se cair de altura', 'Spikes · Reflex · d6, doubled if falling'],
  ]) },
  { id: 'complicacoes', title: ['Complicações de viagem', 'Travel complications'], page: 18, dice: 'd66', rows: [
    row(11, 11, 'Perigo. Teste Reflexos para evitar dano ambiental.', 'Hazard. Make Reflex saves against environmental damage.'),
    row(12, 12, 'Desvio. Se o navegador falhar em Sobrevivência, volte ao hexágono anterior.',
      'Lost. Return to the previous hex if the navigator fails Survival.'),
    row(13, 13, 'Obscurecimento. A visão fica prejudicada por Cd6 Jornadas.', 'Obscurement. Sight-based checks are hindered for Cd6 shifts.'),
    row(14, 15, 'Tempestade. Hexágono e vizinhos viram terreno difícil por Cd6 Jornadas.', 'Storm. The current and adjacent hexes become difficult terrain for Cd6 shifts.'),
    row(16, 16, 'Temperatura extrema por Cd6 Jornadas.', 'Extreme temperature for Cd6 shifts.'),
    row(21, 66, 'Sem complicação.', 'No complication.'),
  ] },
  { id: 'ganchos', title: ['Ganchos de aventura', 'Quest hooks'], page: 182, dice: 'd66', rows: d66(
    hooks.flatMap((group, index) => group.map(([pt, en], option) => {
      const verb = index === 3 && option >= 2 ? option % 2 === 0 ? ['Capture', 'Capture'] : ['Resgate', 'Rescue'] : verbs[index]
      return [`${verb[0]} ${pt}.`, `${verb[1]} ${en}.`]
    }))
  ) },
  { id: 'tipos-monstro', title: ['Tipos de monstros', 'Monster types'], page: 182, dice: 'd6',
    rows: numbered([['Artificial', 'Artificial'], ['Criptídeo', 'Cryptid'], ['Feérico', 'Fae'], ['Extraplanar', 'Outer'], ['Primordial', 'Primordial'], ['Morto-vivo', 'Undead']]) },
  { id: 'locais', title: ['Locais de exploração', 'Crawl locations'], page: 184, dice: 'd66', rows: d66([
    ['Masmorra', 'Dungeon'], ['Caverna', 'Cavern'], ['Torre', 'Tower'], ['Mina', 'Mine'], ['Ruínas', 'Ruins'], ['Ossuário', 'Boneyard'],
    ['Floresta', 'Forest'], ['Jardim', 'Garden'], ['Pântano', 'Swamp'], ['Navio', 'Ship'], ['Cânion', 'Canyon'], ['Vulcão', 'Volcano'],
    ['Tumba', 'Tomb'], ['Cripta', 'Crypt'], ['Campo de batalha', 'Battlefield'], ['Cadáver', 'Corpse'], ['Prisão', 'Prison'], ['Subcidade', 'Undercity'],
    ['Cidade', 'Town'], ['Templo', 'Temple'], ['Arena', 'Arena'], ['Festival', 'Festival'], ['Esgotos', 'Sewers'], ['Taverna', 'Tavern'],
    ['Palácio', 'Palace'], ['Fortaleza', 'Fortress'], ['Castelo', 'Castle'], ['Arsenal', 'Armory'], ['Teatro', 'Theater'], ['Farol', 'Lighthouse'],
    ['Laboratório', 'Laboratory'], ['Biblioteca', 'Library'], ['Museu', 'Museum'], ['Observatório', 'Observatory'], ['Oficina', 'Workshop'], ['Cofre', 'Vault'],
  ]) },
  { id: 'peculiaridades', title: ['Peculiaridades de exploração', 'Crawl oddities'], page: 184, dice: 'd66', rows: d66([
    ['Esquecido', 'Forgotten'], ['Amaldiçoado', 'Cursed'], ['Profano', 'Profane'], ['Infestado', 'Infested'], ['Assombrado', 'Haunted'], ['Sagrado', 'Hallowed'],
    ['Cristalino', 'Crystal'], ['Tomado pela vegetação', 'Overgrown'], ['Ilusório', 'Illusory'], ['Flutuante', 'Floating'], ['Mecânico', 'Clockwork'], ['Ancestral', 'Ancient'],
    ['Vivo', 'Living'], ['Viscoso', 'Gooey'], ['Luminoso', 'Glowing'], ['Espelhado', 'Mirrored'], ['Sangrento', 'Bleeding'], ['Nascido da névoa', 'Mistbegotten'],
    ['Ventoso', 'Windy'], ['Açoitado por tempestades', 'Stormy'], ['Congelado', 'Frozen'], ['Escaldante', 'Scorched'], ['Nebuloso', 'Misty'], ['Inundado', 'Flooded'],
    ['Psicodélico', 'Psychedelic'], ['Estridente', 'Screaming'], ['Cantante', 'Singing'], ['Gigantesco', 'Gigantic'], ['Flutuante', 'Floating'], ['Subterrâneo', 'Subterranean'],
    ['Mutante', 'Mutated'], ['Sombrio', 'Shadow'], ['Extramundano', 'Otherworldly'], ['Pútrido', 'Rotten'], ['Profético', 'Prophetic'], ['Atemporal', 'Timeless'],
  ]) },
  { id: 'tesouro', title: ['Tesouro aleatório', 'Random loot'], page: 186, dice: 'd66', rows: d66([
    ['Machado · d6. 1–2 machadinha, 3–4 machado de batalha, 5 alabarda, 6 machado grande.', 'Axe · d6. 1–2 handaxe, 3–4 battleaxe, 5 halberd, 6 greataxe.'],
    ['Arco · d4. 1–3 arco curto, 4 arco longo.', 'Bow · d4. 1–3 shortbow, 4 longbow.'],
    ['Arma de briga · d4. 1–2 cesto, 3 manopla, 4 katar.', 'Brawling · d4. 1–2 caestus, 3 gauntlet, 4 katar.'],
    ['Armadura leve', 'Light armor'], ['d100 pratas', 'd100 silver'], ['d100 pratas', 'd100 silver'],
    ['Besta · d4. 1–2 de mão, 3–4 leve.', 'Crossbow · d4. 1–2 hand, 3–4 light.'],
    ['Arma de fogo · d6. 1–3 pistola, 4 rifle, 5–6 espingarda.', 'Firearm · d6. 1–3 handgun, 4 rifle, 5–6 shotgun.'],
    ['Martelo · d10. 1–3 porrete, 4 mangual, 5 clava grande, 6 martelo leve, 7 maça, 8 malho, 9 estrela da manhã, 10 martelo de guerra.',
      'Hammer · d10. 1–3 club, 4 flail, 5 greatclub, 6 light hammer, 7 mace, 8 maul, 9 morningstar, 10 warhammer.'],
    ['Frasco · d4. 1 veneno básico, 2–3 vazio, 4 poção de cura I.', 'Bottle · d4. 1 basic poison, 2–3 empty, 4 healing potion I.'],
    ['Armadura média', 'Medium armor'], ['d100 pratas', 'd100 silver'],
    ['Arma de haste · d10. 1–3 azagaia, 4–6 lança, 7–8 bastão, 9–10 lâmina de haste.',
      'Polearm · d10. 1–3 javelin, 4–6 spear, 7–8 staff, 9–10 poleblade.'],
    ['Escudo · d4. 1–3 escudo, 4 escudo grande.', 'Shield · d4. 1–3 shield, 4 great shield.'],
    ['Espada · d10. 1–3 adaga, 4–5 espada curta, 6–7 espada longa, 8 espada grande. A edição deixa 9–10 em aberto.',
      'Sword · d10. 1–3 dagger, 4–5 shortsword, 6–7 longsword, 8 greatsword. This edition leaves 9–10 undefined.'],
    ['Foco arcano · consulte a tabela de focos.', 'Arcane trinket · consult the trinket table.'],
    ['Foco divino · consulte a tabela de focos.', 'Divine trinket · consult the trinket table.'],
    ['d10 ouros', 'd10 gold'],
    ['Instrumento · d10. 1 acordeão, 2 gaita de foles, 3 tambor, 4 flauta, 5 harpa, 6 alaúde, 7 lira, 8 sacabuxa, 9 charamela, 10 trompete.',
      'Instrument · d10. 1 accordion, 2 bagpipes, 3 drum, 4 flute, 5 harp, 6 lute, 7 lyre, 8 sacbut, 9 shawm, 10 trumpet.'],
    ['Livro · d10. 1–7 caderno e tinta, 8–9 partitura, 10 grimório e tinta encantada.', 'Book · d10. 1–7 blank book and ink, 8–9 sheet music, 10 spellbook and enchanted ink.'],
    ['Bebida · d10. 1–7 cerveja e caneca, 8–9 vinho comum e taça, 10 vinho fino e taça.', 'Drink · d10. 1–7 beer and tankard, 8–9 common wine and goblet, 10 fine wine and goblet.'],
    ['Comida · d10. 1–7 d6 rações, 8–9 sal, 10 tempero exótico.', 'Food · d10. 1–7 d6 rations, 8–9 salt, 10 exotic spice.'],
    ['Luneta ou bússola', 'Spyglass or compass'], ['Armadura pesada', 'Heavy armor'],
    ['Roupa · d6. 1–5 comum, 6 formal.', 'Clothing · d6. 1–5 common, 6 formal.'],
    ['Brinquedo ou jogo · d10. 1 baralho comum, 2 baralho de tarô, 3 dados, 4 boneca, 5 bolinhas, 6 bolas de malabarismo, 7 peteca, 8 matraca, 9 brinquedo, 10 d6 fogos.',
      'Game or toy · d10. 1 playing cards, 2 tarot cards, 3 dice, 4 doll, 5 marbles, 6 juggling balls, 7 kicksack, 8 noisemaker, 9 toy, 10 d6 firecrackers.'],
    ['Arpéu', 'Grappling hook'], ['Foco oculto · consulte a tabela de focos.', 'Occult trinket · consult the trinket table.'],
    ['Foco primal · consulte a tabela de focos.', 'Primal trinket · consult the trinket table.'], ['2d10 ouros', '2d10 gold'],
    ['Pergaminho de encantamento +1', '+1 enchantment scroll'],
    ['Diadema. O cabeçalho impresso indica d4, mas o quadro vai até 6. 1–3 latão, 4–5 prata, 6 ouro.',
      'Circlet. The printed heading says d4 but the entries run to 6. 1–3 brass, 4–5 silver, 6 gold.'],
    ['d4 tochas', 'd4 torches'], ['d10 ouros', 'd10 gold'],
    ['Anel · d4. 1–3 comum, 4 sinete.', 'Ring · d4. 1–3 basic, 4 signet.'],
    ['5d10 ouros', '5d10 gold'],
  ]) },
  { id: 'formas-liga', title: ['Formas das salas da Liga Ruinosa', 'Ruinous League room shapes'], page: 188, dice: 'd6', rows: [
    row(1, 1, 'Em cruz', 'Cross'), row(2, 2, 'Corredor', 'Corridor'), row(3, 3, 'Quadrada', 'Square'),
    row(4, 4, 'Circular', 'Circular'), row(5, 6, 'Retangular', 'Rectangle'),
  ] },
  { id: 'portas-liga', title: ['Portas das salas da Liga Ruinosa', 'Ruinous League room doors'], page: 188, dice: 'd6', rows: [
    row(1, 1, 'Nenhuma', 'None'), row(2, 2, 'Uma, trancada', 'One, locked'), row(3, 4, 'Uma', 'One'),
    row(5, 5, 'Duas, uma trancada', 'Two, one locked'), row(6, 6, 'Duas', 'Two'),
  ] },
  { id: 'encontros-liga', title: ['Encontros aleatórios da Liga Ruinosa', 'Ruinous League random encounters'], page: 188, dice: 'xd6', rows: [
    row(1, 2, 'd6 Poteads.', 'd6 Poteads.'),
    row(3, 4, 'd2 monstros da ferrugem.', 'd2 Rust Monsters.'),
    row(5, 6, 'd4 guerreiros goblins e um mago goblin.', 'd4 Goblin Warriors and a Goblin Mage.'),
    row(7, 8, 'Um bugbear e d4 guerreiros goblins.', 'A Bugbear and d4 Goblin Warriors.'),
    row(9, 10, 'd4 esqueletos.', 'd4 Skeletons.'), row(11, 11, 'Um ogro.', 'An Ogre.'), row(12, 12, 'Uma gosma cinzenta.', 'A Grey Ooze.'),
    row(13, 13, 'd6 olhos flutuantes.', 'd6 Floating Eyes.'), row(14, 15, 'd2 gelatinas ocres.', 'd2 Ochre Jellies.'),
    row(16, 17, 'Um urso-coruja.', 'An Owl Bear.'), row(18, Infinity, 'Consulte a Confrontação da aventura, pág. 189.', 'See the adventure’s Confrontation on p. 189.'),
  ] },
  { id: 'eventos-liga', title: ['Eventos da Liga Ruinosa', 'Ruinous League events'], page: 188, dice: '2d6', rows: [
    row(2, 4, 'Armadilha. Consulte a tabela da aventura.', 'Trap. Consult the adventure’s trap table.'),
    row(5, 7, 'Encontro. Consulte a tabela de encontros da aventura. Os inimigos estão distraídos.', 'Encounter. Consult the adventure’s encounter table. Enemies are distracted.'),
    row(8, 9, 'Mercador. Compra por metade do valor. Consulte as mercadorias.', 'Peddler. Buys at half value. Consult the wares.'),
    row(10, 10, 'Pausa sem avançar o relógio. Conjuradores recuperam Mana. A sala volta ao normal depois.', 'A Breather without advancing the clock. Casters regain Mana. The room returns to normal afterward.'),
    row(11, 11, 'Recipiente. Consulte a tabela. Há 1 em 6 de estar trancado.', 'Container. Consult the table. A 1-in-6 chance it is locked.'),
    row(12, 12, 'Mercador morto. Suas mercadorias estão no chão.', 'Dead peddler. Its wares are on the ground.'),
  ] },
  { id: 'armadilhas-liga', title: ['Armadilhas da Liga Ruinosa', 'Ruinous League traps'], page: 188, dice: 'd4', rows: numbered([
    ['Ácido. Reflexos ou d6 de dano ácido ou perda de equipamento.', 'Acid. Reflex or d6 acid damage or lost gear.'],
    ['Fosso. Detecção ou queda de d6 × 2 m.', 'Pitfall. Detect or fall d6 × 5 ft.'],
    ['Explosão. Reflexos ou 2d6 de fogo.', 'Explosion. Reflex or 2d6 fire.'],
    ['Gás. Fortitude ou Enjoado (Cd4 a cada rodada).', 'Gas. Endure or Sickened (Cd4 per round).'],
  ]) },
  { id: 'mercadorias-liga', title: ['Mercadorias da Liga Ruinosa', 'Ruinous League wares'], page: 188, dice: '2d6', rows: [
    row(2, 5, 'Materiais (1 prata por unidade), corda e tocha.', 'Materials (1 silver each), rope and torch.'),
    row(6, 8, 'Itens de 2–5, gazua e d4 tesouros da tabela da pág. 186.', 'The 2–5 wares, plus a lockpick and d4 rolls on the loot table on p. 186.'),
    row(9, 11, 'Itens de 2–8 e poção de cura I.', 'The 2–8 wares, plus a healing potion I.'),
    row(12, 12, 'Itens de 2–11 e uma espada longa +1 por 100 ouros.', 'The 2–11 wares, plus one +1 longsword for 100 gold.'),
  ] },
  { id: 'recipientes-liga', title: ['Recipientes da Liga Ruinosa', 'Ruinous League containers'], page: 188, dice: '2d6', rows: [
    row(2, 2, 'Mímico.', 'A mimic.'), row(3, 4, 'Armadilha da aventura.', 'A trap from the adventure.'),
    row(5, 5, 'Consulte a tabela de tesouros.', 'Consult the loot table.'),
    row(6, 8, '2d6 ouros e d6 rações.', '2d6 gold and d6 rations.'),
    row(9, 9, 'd6 ouros, uma adaga e armadura leve.', 'd6 gold, a dagger and light armor.'),
    row(10, 10, '3d6 ouros e um pergaminho de encantamento +1.', '3d6 gold and a +1 enchantment scroll.'),
    row(11, 11, 'Amuleto de jade de 50 ouros.', 'A jade amulet worth 50 gold.'),
    row(12, 12, 'Diamante de 100 ouros.', 'A diamond worth 100 gold.'),
  ] },
]
