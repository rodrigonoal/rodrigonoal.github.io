import { initialGmTable, newEncounter } from '../../src/domain/gm-table'
import type { GmClock, GmEnemy, GmHero, GmOverlay, GmToken } from '../../src/domain/gm-table'

export function presentationFixture() {
  const table = initialGmTable()
  const session = table.sessions[0]
  const encounter = session.encounters[0]
  const hero: GmHero = {
    id: 1, name: 'Vera', ancestry: 'Elfa', heroClass: 'Druida', notes: 'Escolha secreta da protagonista',
    archived: false, hp: 4, maxHp: 8, armor: 2, level: 2, speed: 30, mana: 3, maxMana: 4,
    saves: { fortitude: 12, reflex: 10, will: 9 }, conditions: ['prone'], color: 'green', symbol: 'initials',
  }
  const creature: GmEnemy = {
    id: 1, name: 'Vampiro ancestral', hp: 5, maxHp: 37, armor: 3, morale: 9, attacks: 'Dreno arcano',
    notes: 'O vampiro protege o túmulo', kind: 'enemy', color: 'red', symbol: 'skull', conditions: ['burning'],
  }
  const marker = {
    kind: 'object', color: 'ink', symbol: 'initials', width: 1, height: 1, name: '',
  } satisfies Omit<GmToken, 'id' | 'x' | 'y'>
  const tokens: GmToken[] = [
    { ...marker, id: 1, x: 1, y: 1, heroId: hero.id, kind: 'hero' },
    { ...marker, id: 2, x: 3, y: 2, enemyId: creature.id, kind: 'enemy', name: creature.name,
      publication: { visible: true, name: 'Homem de sobretudo', showConditions: true } },
    { ...marker, id: 3, x: 4, y: 3, enemyId: 2, kind: 'enemy', name: 'Emboscador secreto', publication: { visible: false } },
    { ...marker, id: 4, x: 4, y: 2, name: 'Armadilha oculta' },
    { ...marker, id: 5, x: 5, y: 3, name: 'Chave secreta', publication: { visible: true } },
  ]
  const overlay = {
    tool: 'aura', origin: { x: 4, y: 2 }, steps: 1, widthSteps: 0, heightSteps: 0, color: 'amber', opacity: .4,
  } satisfies Omit<GmOverlay, 'id' | 'name'>
  const clock: GmClock = {
    id: 1, name: 'Portão', filled: 1, segments: 4, consequence: 'Surge uma criatura secreta',
    description: 'O mecanismo tem uma falha', public: true,
  }
  table.heroes = [hero]
  table.clocks = [clock, { ...clock, id: 2, name: 'Alarme secreto', public: false }]
  session.encounters.push({ ...newEncounter(2), name: 'Pátio secreto', heroIds: [hero.id], tokens: [{
    ...marker, id: 1, x: 5, y: 4, heroId: hero.id, kind: 'hero', publication: { name: 'Vera no pátio' },
  }] })
  session.nextEncounterId = 3
  encounter.name = 'Túmulo secreto'
  encounter.notes = 'O mestre sabe o segredo'
  encounter.heroIds = [hero.id]
  encounter.tokens = tokens
  encounter.enemies = [creature, { ...creature, id: 2, name: 'Emboscador secreto' }]
  encounter.underlay = { src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4tX3KfwAHeQMVXn++dwAAAABJRU5ErkJggg==',
    x: 0, y: 0, width: 12, height: 9, scale: 100 }
  encounter.gridStyle = { color: '#b78452', opacity: .45, visible: true }
  encounter.overlays = [{ ...overlay, id: 1, name: 'Altar secreto', public: true, notes: 'A área esconde uma armadilha' },
    { ...overlay, id: 2, name: 'Ameaça oculta' }]
  return { table, session, encounter, hero, creature, clock }
}
