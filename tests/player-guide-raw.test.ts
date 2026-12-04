import { describe, expect, it } from 'vitest'
import { playerGuide } from '../src/catalog/player-guide'
import { englishPlayerGuide } from '../src/catalog/player-guide-en'

const topics = playerGuide.flatMap(({ topics }) => topics)
const guideText = (id: string) => topics.find((topic) => topic.id === id)?.text.join(' ') ?? ''

describe('Referência do jogador no Alpha 4', () => {
  it('oferece as mesmas categorias, tópicos e parágrafos de regras em inglês', () => {
    expect(englishPlayerGuide.map(({ id, topics }) => [id, topics.map(({ id, text }) => [id, text?.length])])).toEqual(
      playerGuide.map(({ id, topics }) => [id, topics.map(({ id, text }) => [id, text.length])]),
    )
    for (const [index, category] of englishPlayerGuide.entries()) {
      expect(category.title).toBeTruthy()
      for (const [i, topic] of category.topics.entries()) {
        expect(topic.title).toBeTruthy()
        expect(topic.text).not.toEqual(playerGuide[index].topics[i].text)
      }
    }
  })
  it('p. 22 distingue os gastos de Sorte e o gatilho da variante opcional', () => {
    const text = guideText('sorte')
    expect(text).toMatch(/gaste 1 ponto para dar Vantagem a uma rolagem de d20 ou para rolar novamente um dado seu que ainda não foi resolvido/i)
    expect(text).toMatch(/variante Proteção do Enredo.*cair a 0 PV.*gastar 1 Sorte.*Sorte restantes/i)
  })

  it('p. 27 concede 1 XP coletivo por cada uma das seis respostas', () => {
    const text = guideText('experiencia')
    expect(text).toMatch(/fim d[ae] sessão.*grupo.*1 XP.*resposta afirmativa/i)
    expect(text).toMatch(/concluiu uma missão/i)
    expect(text).toMatch(/falhou.*falha se resolver/i)
    expect(text).toMatch(/derrotou um chefe/i)
    expect(text).toMatch(/passou em um teste com desvantagem/i)
    expect(text).toMatch(/fez uma descoberta/i)
    expect(text).toMatch(/pelo menos 50 ouros em tesouro/i)
  })

  it('p. 27 lista os quatro ritmos e os nove marcos como alternativa', () => {
    const text = guideText('experiencia')
    expect(text).toMatch(/5 XP por nível/i)
    for (const multiplier of [5, 7, 10]) {
      expect(text).toContain(`${multiplier} × próximo nível`)
    }
    expect(text).toMatch(/destino.*alternativa.*9 marcos.*1 nível a cada herói/i)
  })

  it('pp. 20 e 27 descrevem os ganhos de nível e o teto por atributo', () => {
    const text = guideText('nivel')
    expect(text).toMatch(/PV máximos.*Força × nível/i)
    expect(text).toMatch(/classe.*habilidades novas ou aprimoradas/i)
    expect(text).toMatch(/níveis pares.*um atributo em 1 até 7/i)
    expect(text).toMatch(/níveis ímpares depois do 1º.*um talento.*tabela da classe/i)
    expect(text).toMatch(/Razão.*outro treinamento.*metade arredondada para cima/i)
    expect(text).toMatch(/já tem.*outro do mesmo tipo para o qual se qualifica/i)
    expect(text).toMatch(/não tem nível máximo/i)
  })

  it('p. 91 apresenta os custos iniciais das nove entregas', () => {
    const costs = [
      ['Aura', 2], ['Cone', 2], ['Cubo', 1], ['Imbuir', 0], ['Glifo', 2],
      ['Linha', 2], ['Remota', 0], ['Esfera', 2], ['Toque', 0],
    ] as const
    expect(guideText('entrega').match(/(?:Aura|Cone|Cubo|Imbuir|Glifo|Linha|Remota|Esfera|Toque) \(\d Mana\)/g))
      .toEqual(costs.map(([name, mana]) => `${name} (${mana} Mana)`))
  })

  it('p. 91 preserva acionamento, alvos, teste e dano das duas entregas adiadas', () => {
    const text = guideText('entrega')
    expect(text).toMatch(/Imbuir \(0 Mana\).*1 Mana por Alvo.*ataque como teste de conjuração.*Armadura ao dano combinado uma única vez/i)
    expect(text).toMatch(/Glifo \(2 Mana\).*5 pés.*sem outro glifo.*Imediata.*quando você decidir.*Cubo de 5 pés.*o glifo desaparece/i)
    expect(text).toMatch(/Glifo e Imbuir adiam a escolha de dano, efeito ou ambos, o gasto correspondente e o teste/i)
  })

  it('pp. 10 e 91 registram as perdas de Concentração e os pagamentos recorrentes', () => {
    const text = guideText('foco')
    expect(text).toMatch(/Concentração termina.*abandonar.*5 de dano de uma única vez.*Concentração em outro efeito/i)
    expect(text).toMatch(/Ser involuntário.*pague 1 Mana.*teste de conjuração a cada Rodada/i)
    expect(text).toMatch(/primeira vez em cada Rodada que um Ser involuntário se tornar Alvo/i)
    expect(text).toMatch(/Efeitos instantâneos mantidos com Concentração.*início do seu Turno/i)
    expect(text).toMatch(/duração contínua dispensa Concentração.*sem Ação.*causou o efeito morrer/i)
  })

  it('pp. 76 e 83 conservam as condições do arremesso e da aplicação alquímica', () => {
    const text = guideText('usar-alquimia')
    expect(text).toMatch(/1 Espaço e é de uso único, salvo indicação específica/i)
    expect(text).toMatch(/arma improvisada.*Ofício.*rolar 1 no dado de dano.*recipiente quebra/i)
    expect(text).toMatch(/Próxim[oa]s?, ou Distantes? com Desvantagem.*sacar.*mesmo sem treinamento/i)
    expect(text).toMatch(/Arma, até 5 munições, um quadrado de 5 pés.*Pequeno a Grande/i)
    expect(text).toMatch(/dura 1 Jornada ou até outro óleo/i)
    expect(text).toMatch(/até acertar um ataque ou até passar 1 Jornada, o que ocorrer primeiro/i)
    expect(text).toMatch(/efeito mágico quando consumido/i)
    expect(text).toMatch(/Luz a distância Próxima por 1 hora/i)
  })

  it('pp. 19 e 29 expõem o custo comum e a exceção de Catálise', () => {
    const text = guideText('fabricar-alquimia')
    expect(text).toMatch(/pelo menos metade do item.*ferramentas ou ambiente adequados/i)
    expect(text).toMatch(/nível 1.*4 fórmulas diferentes.*até 50 pratas cada/i)
    expect(text).toMatch(/5 pratas em materiais.*ferramentas de alquimia equipadas/i)
    expect(text).toMatch(/Catálise.*ação Usar.*sem gastar uma Jornada/i)
  })

  it('mantém a origem dos resumos como metadados', () => {
    expect(topics.find(({ id }) => id === 'experiencia')?.pages).toEqual([27])
    expect(topics.find(({ id }) => id === 'entrega')?.pages).toContain(91)
    expect(topics.find(({ id }) => id === 'usar-alquimia')?.pages).toContain(83)
    expect(topics.every(({ text }) => text.every((paragraph) => !/\bp(?:ág(?:ina|inas)?\.?|p?\.)\s*\d+/i.test(paragraph)))).toBe(true)
  })
})
