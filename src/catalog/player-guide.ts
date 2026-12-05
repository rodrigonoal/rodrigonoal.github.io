import { classFeatureTitles, spellTitles } from './editorial-names';
import { metals, weaponProperties } from './gear';
import { glossary as terms } from './glossary';
import {
	alchemyItemUse,
	alchemyUseRules,
	castingLimitReference,
	castingRules,
	deliveries,
	trinketRules,
} from './magic';
import { statusRules } from './status';
import { skillIds, skills } from '../domain/choices';

export type GuideParagraph = string | { heading: string; text: string; items?: readonly string[] };

export const guideRule = (heading: string, text: string, items?: readonly string[]): GuideParagraph => ({ heading, text, items });

export function guideContent(paragraphs: readonly GuideParagraph[]) {
	return {
		paragraphs,
		text: paragraphs.map((paragraph) => typeof paragraph === 'string'
			? paragraph : [paragraph.text, ...(paragraph.items ?? [])].join(' ')),
	};
}

type Topic = ReturnType<typeof guideContent> & {
	id: string;
	title: string;
	pages: readonly number[];
	keywords?: string;
};

type Category = { id: string; title: string; topics: Topic[] };
const topic = (
	id: string,
	title: string,
	pages: number[],
	paragraphs: GuideParagraph[],
	keywords?: string,
): Topic => ({ id, title, pages, ...guideContent(paragraphs), keywords });

const rule = guideRule;

// Player-facing summaries of the v3 Alpha 4 PDF, with printed page numbers.
export const playerGuide: Category[] = [
	{
		id: 'testes',
		title: 'Testes e Sorte',
		topics: [
			topic(
				'testes-basicos',
				'Testes, dificuldade e críticos',
				[7, 8, 21, 22],
				[
					rule('Quando rolar', 'Role 1d20 quando o resultado de uma ação for incerto. Você passa se o total igualar ou superar a dificuldade.'),
					rule('Calcule a dificuldade', 'A dificuldade é 20 − atributo sem treino e 20 − (2 × atributo) com treino. Com Destreza 5 e Furtividade treinada, a dificuldade é 10.'),
					rule('Benefício do crítico', 'Um 20 natural é um crítico, salvo regra que mude o limiar. Escolha um benefício.', [
						'Em qualquer teste, ganhe 1 Sorte.',
						'Em ataque ou conjuração, some o atributo ao dano ou aplique o crítico do feitiço.',
						'Em um teste de resistência, ignore o efeito que provocou o teste e faça uma ação.',
					]),
					rule('Perícia aplicável', 'Se a habilidade pedir um teste sem indicar perícia, escolha uma adequada. Ataques costumam usar Armas Brancas ou Briga. Conjurações costumam usar Arcanismo.'),
				],
			),
			topic(
				'modificadores',
				`${terms.rolls.favor} e ${terms.rolls.hinder}`,
				[8],
				[
					'Com Vantagem, some 1d6 ao d20. Com Desvantagem, subtraia 1d6. As fontes se anulam uma a uma e cada teste usa no máximo um d6.',
					rule('Exemplo', 'Com duas Vantagens e uma Desvantagem, role d20 + d6.'),
				],
				'Favor Hinder Favored Hindered bônus penalidade',
			),
			topic(
				'sorte',
				'Pontos de Sorte',
				[8, 10, 22],
				[
					rule('Reserva e gasto', 'A reserva começa no valor do atributo Sorte. Um Descanso a repõe nesse valor. Gaste 1 ponto para dar Vantagem a uma rolagem de d20 ou para rolar novamente um dado seu que ainda não foi resolvido.'),
					rule('Crítico e escolha de alvo', 'Um crítico pode conceder 1 Sorte. Quando o efeito não tem um alvo claro, normalmente atinge o herói com menos Sorte no momento.'),
					rule('Variante da mesa', 'Se a mesa adotar a variante Proteção do Enredo, ao cair a 0 PV você pode gastar 1 Sorte para recuperar PV iguais aos pontos de Sorte restantes.'),
				],
				'Luck Plot Armor',
			),
			topic(
				'dados',
				'Dados, explosões e contagens regressivas',
				[7, 191],
				[
					rule('Como ler a notação', 'Os dados são d4, d6, d8, d10, d12 e d20. Em 2d6, some dois dados de seis faces. Para d66, role dois d6. Use o primeiro para a dezena e o segundo para a unidade. DV significa Dados de Vida de criaturas e alguns objetos.'),
					rule('Tamanho do dado', 'A sequência vai de d4 a d12. Abaixo de d4, o resultado é 1 e não explode. Acima de d12, aplique um bônus de +1.'),
					rule('Dado explosivo', 'Em 1d6!, o dado explode se tirar o valor máximo. Some o resultado e role outro dado do mesmo tamanho. Repita a cada explosão. Uma habilidade pode mudar o valor que faz o dado explodir.'),
					rule('Dado regressivo', 'Role o dado regressivo (Cd) a cada rodada, salvo indicação específica. Um 1 reduz o dado em um tamanho. Um 1 em Cd4 encerra a contagem. Salvo indicação contrária, arredonde divisões para baixo.'),
				],
			),
		],
	},
	{
		id: 'personagem',
		title: 'Atributos, perícias e resistências',
		topics: [
			topic(
				'atributos',
				'Atributos e treinamentos',
				[8, 20, 21],
				[
					'Força mede vigor, Destreza mede agilidade, Percepção mede atenção e pontaria, Razão mede dedução e lógica, Carisma mede sua desenvoltura social e Sorte rege a reserva que você pode gastar. Na ficha, os valores vão de 2 a 7.',
					'A classe dá treinamentos iniciais, e ancestralidades e talentos podem dar outros. Você tem um número adicional de treinamentos igual à metade da sua Razão, arredondada para cima. Treinar a mesma perícia novamente não dobra o benefício.',
				],
			),
			topic(
				'pericias',
				'Perícias',
				[20, 21, 22],
				skillIds.map((id) => {
					const skill = skills[id];
					return rule(`${skill.name} · ${terms.stats[skill.stat]}`, skill.text);
				}),
			),
			topic(
				'salvaguardas',
				`${terms.saves.endure}, ${terms.saves.reflex} e ${terms.saves.will}`,
				[14, 22, 76],
				[
					rule(terms.saves.endure, 'Dificuldade = 20 − (2 × Força). Use contra venenos, temperaturas extremas, contenções, petrificação e outros perigos físicos.'),
					rule(terms.saves.reflex, 'Dificuldade = 20 − (Destreza + Percepção) + espaços da armadura vestida. Use contra explosões, armadilhas súbitas e ataques que pedem resistência. Em geral, você evita a ação inimiga se passar no teste de Reflexos, salvo regra específica.'),
					rule(terms.saves.will, `Dificuldade = 20 − (Razão + ${terms.stats.presence}). Use contra encantamento, terror e controle mental.`),
				],
				'Endure Fortitude Reflex Will Save Saving Throw',
			),
		],
	},
	{
		id: 'saude',
		title: 'PV, dano e recuperação',
		topics: [
			topic(
				'vida-dano',
				'Pontos de Vida, Armadura, imunidades e fraquezas',
				[8, 20],
				[
					rule('PV e rolagem de dano', 'Os PV máximos são Força × nível, com os ajustes de habilidades. Role o dano uma vez para todos os alvos do efeito. Subtraia dos PV de cada alvo o dano recebido, com mínimo de 0 de dano. Um ser morre ao chegar a 0 PV e não pode recuperar PV.'),
					rule('Proteções e fraquezas', 'Armadura reduz o dano recebido, exceto o de condições. Imunidade impede o dano correspondente. Fraqueza ignora Armadura e Imunidade e acrescenta um dado de dano.'),
					rule('Fonte do dano', 'Descreva como a arma acerta, por exemplo com a ponta ou com o fio. Feitiços costumam indicar a fonte no texto. A mesa decide quais habilidades se aplicam a ela.'),
				],
			),
			topic(
				'descansar',
				'Descanso, Pausa e Fadiga',
				[10, 11],
				[
					rule('Descanso · uma Jornada', 'Alimente-se e descanse por 6 horas. Recupere todos os PV e Mana e reponha a Sorte no valor do atributo. Se já tinha todos os PV, remova 1 Fadiga.'),
					rule('Pausa · uma Cena', 'Uma vez por Jornada, use uma Cena para comer uma ração e beber água. Recupere PV iguais à sua Força.'),
					rule('Fadiga', statusRules.fatigued.pt.text),
				],
				'Breather Rest Fatigue cura sono',
			),
			topic(
				'temperaturas',
				'Frio e calor intensos',
				[10],
				[
					'A cada Jornada de frio intenso ou calor sufocante, faça um teste de resistência de Fortitude. Se falhar, ganhe 1 Fadiga. Imunidade a frio ou fogo, respectivamente, garante sucesso. Em temperaturas mais extremas, a mesa pode exigir testes de resistência em intervalos menores.',
				],
			),
		],
	},
	{
		id: 'combate',
		title: 'Combate, movimento e distâncias',
		topics: [
			topic(
				'turnos',
				'Rodada, turno e ação',
				[10, 12, 190],
				[
					rule('Quem age primeiro', 'Cada grupo tem um turno por Rodada, que dura cerca de 10 segundos. Os heróis agem primeiro. Se forem surpreendidos, cada herói testa Detecção. Quem falhar perde seu primeiro turno.'),
					rule('Ação e Movimento', 'Use uma ação quando quiser no seu turno e divida o Movimento ao longo dele. A Velocidade se renova no início do turno. Para abrir mão do Movimento, você precisa poder se mover e ainda não ter usado seu Movimento. Abrir mão dele não gasta Velocidade.'),
					rule('Ações comuns', 'A situação pode permitir outras ações além destas.', [
						`${terms.actions.attack}. Teste com uma arma equipada. Se passar, cause o dano da arma. Algumas ações permitem mais de um ataque.`,
						`${terms.actions.cast}. Lance um feitiço.`,
						`${terms.actions.use}. Utilize um objeto.`,
						`${terms.actions.hold}. Use uma ação ou Movimento no turno da oposição.`,
						`${terms.actions.jump}. Gaste metade da Velocidade e salte até essa distância na horizontal ou um quarto dela na vertical.`,
						`${terms.actions.rush}. Ganhe um Movimento extra igual à Velocidade no mesmo turno.`,
					]),
				],
				'Atacar Conjurar Usar Preparar Aguardar Saltar Correr iniciativa',
			),
			topic(
				'alvos',
				'Alcance, áreas, visão e sentidos',
				[9],
				[
					'Se parte de um ser estiver numa área que você pode atingir, ele é afetado.',
					'Sem um sentido que ajude na escuridão, você age como se estivesse Cego. Atacar às cegas faz você agir como se estivesse Vulnerável. Mesmo passando no teste, o alvo só é atingido se estiver na área do ataque.',
					'Visão total percebe através de ilusões e invisibilidade. Visão às cegas permite enxergar mesmo sob a condição Cego. Visão no escuro percebe na escuridão. Ecolocalização percebe por audição. Sentido sísmico percebe o que toca o mesmo chão. Telepatia percebe quem é capaz de pensar.',
				],
				'iluminação luz alvo visibilidade Imediato Próximo Distante quadrados Close Near Far',
			),
			topic(
				'deslocar',
				'Velocidade, terreno, quedas e montarias',
				[13, 21],
				[
					rule('Terreno difícil', 'Vegetação densa, escombros, escaladas e líquido acima de metade da sua altura custam o dobro da Velocidade. Cada quadrado percorrido consome 2 quadrados de movimento e você fica Vulnerável.'),
					'Escalada ignora terreno difícil de subida. Aderência também permite andar no teto. Voo permite movimento aéreo à Velocidade total. Natação ignora terreno difícil por líquido. Movimento em fase atravessa espaços ocupados, mas terminar o turno em um deles empurra para o espaço livre mais próximo e causa 5 de dano.',
					'Uma queda em superfície dura causa 1d6 a cada 10 pés, ignorando Armadura, até 20d6 a 200 pés. Se sofrer dano, você fica Caído.',
					'Para montar, use uma ação ou abra mão do Movimento. A montaria deve aceitar e ter pelo menos um tamanho a mais do que você. Montarias inteligentes agem por conta própria. Se você controla a montaria, use a Velocidade dela em lugar da sua. Ela usa sua perícia aplicável para os testes.',
				],
				'movimento Velocidade base Destreza quadrados Speed andar montaria voo escalada natação',
			),
			topic(
				'posicionamento',
				'Espaços, flanquear e recuar',
				[12, 13],
				[
					'No mapa, um espaço é um quadrado ocupado por um ser. Na ficha, os espaços medem a carga do inventário. Um ser Pequeno ocupa um quadrado sem impedir movimento, e um Médio ocupa um quadrado. Grande ocupa de 1 a 4, Enorme de 5 a 9, Gigante de 10 a 16 e Colossal 17 ou mais.',
					'Você só atravessa o espaço de um inimigo se ele permitir, se você for pelo menos dois tamanhos maior ou se uma habilidade permitir.',
					'Se pelo menos dois aliados estiverem em alcance Imediato do mesmo inimigo e ele tiver no máximo um tamanho a mais do que eles, ele fica Vulnerável e sofre 2 de dano a mais por ataque.',
					'Para o grupo recuar, seus integrantes gastam a ação e o Movimento. Se não houver perseguição, o combate termina depois da rodada. Uma rendição aceita também pode encerrar o combate. Ao tentar convencer um inimigo a encerrar as hostilidades, um sucesso em Influência permite somar seu Carisma à rolagem de reação (2d6).',
				],
				'fuga retirar flanco flanqueado',
			),
		],
	},
	{
		id: 'armas',
		title: 'Armas e ataques',
		topics: [
			topic(
				'equipar',
				'Ataques e empunhaduras',
				[12, 76],
				[
					rule('Armas equipadas', 'Equipe até 3 espaços de armas. Use uma ação ou abra mão do Movimento para trocar as armas equipadas. O tipo da arma indica se ela exige uma ou duas mãos. Se empunhar uma arma Versátil com as duas mãos, aumente o dado de dano em um tamanho.'),
					rule('Ataques', 'Ao Atacar com duas armas equipadas, você pode atacar com a segunda antes do fim do turno. Use uma perícia permitida pela arma em cada ataque. Ataques de Pontaria sofrem Desvantagem em alcance Imediato.'),
					rule('Propriedades', 'Para usar uma propriedade da arma, tenha treino em uma das perícias que ela permite. Arremessável dispensa esse treino.'),
				],
			),
			...Object.entries(weaponProperties).map(([id, property]) =>
				topic(
					`propriedade-${id}`,
					property.name,
					id === 'grapple' ? [14, 76] : [76],
					[property.description],
					id,
				),
			),
			topic(
				'improvisar',
				'Improvisar e usar munição',
				[74, 76],
				[
					'Para atacar com um item que não é uma arma convencional, use o perfil de uma arma comparável, como uma clava para um pé de cadeira. Pode usar Ofício para o teste. A arma improvisada quebra se você rolar 1 no dado de dano.',
					'Se tiver um recipiente apropriado, como aljava ou caixa, já tem munição comum e não precisa controlar projéteis individuais. Uma unidade comum custa 5 cobres e ocupa 0 espaços. O recipiente custa 10 pratas e ocupa 1 espaço.',
				],
			),
		],
	},
	{
		id: 'condicoes',
		title: 'Condições',
		topics: Object.entries(statusRules).map(([id, entry]) =>
			topic(
				`condicao-${id}`,
				entry.pt.name,
				[11],
				[entry.pt.text],
				`status ${entry.en.name}`,
			),
		),
	},
	{
		id: 'exploracao',
		title: 'Exploração, viagem e atividades entre aventuras',
		topics: [
			topic(
				'tempo',
				'Tempo e rituais',
				[10, 16, 17],
				[
					'Um minuto tem cerca de 6 Rodadas. Uma hora tem 6 Cenas e um dia tem 4 Jornadas.',
					'Um ritual mágico leva uma Cena e pode exigir um item ou a presença de outro ser.',
				],
			),
			topic(
				'investigar',
				'Investigar, abrir portas e lidar com armadilhas',
				[10, 16, 17],
				[
					rule('Avançar na exploração', 'Cada Movimento para investigar uma área leva uma Cena. Você alcança uma área acessível a até três vezes sua Velocidade base. Mudar de Cena, fazer muito barulho ou falhar num teste de perícia fora de combate pode avançar o relógio da situação.'),
					rule('Procurar', 'Passe uma Cena procurando numa área, geralmente um quadrado de 10 pés de lado. Se houver algo oculto ali, você encontra.'),
					rule('Abrir uma fechadura', 'Faça um teste de Finesse com uma gazua ou ferramenta semelhante na mão. Se falhar, a gazua quebra e você faz barulho.'),
					rule('Arrombar e danificar objetos', 'Arrombar segue as regras de dano a objetos. Sem precauções, até um sucesso faz barulho. Ataques contra objetos que não estão equipados acertam automaticamente.', [
						'Armadura pelo material. Frágil 0, leve 1, médio 2, metal comum 3, metal +1 denso 4, metal +2 titânico 5 e metal +3 quase indestrutível 6.',
						'PV pelo tamanho. Pequeno 1, Médio 4, Grande 16, Enorme 50, Gigante 200 e Colossal 1.000.',
						'Materiais inflamáveis são Fracos a fogo. Pedra é Fraca a impacto.',
					]),
					rule('Reagir a armadilhas', 'Se ativar a armadilha sem ser surpreendido, escolha como reagir. Uma reação útil pode dar Vantagem na resistência. Sem alvo claro, a armadilha atinge quem tiver menos Sorte no momento.'),
				],
			),
			topic(
				'viajar',
				'Navegação, ritmo e limite de viagem',
				[17, 18],
				[
					rule('Distância por Jornada', 'Em ritmo normal, conte 1 milha por quadrado da Velocidade do navegador. Um hexágono mede 6 milhas. Regiões perigosas, como montanhas, selvas e pântanos, reduzem a distância à metade.'),
					rule('Ritmo e complicações', 'Se uma complicação fizer o grupo se perder, o navegador testa Sobrevivência. Se falhar, volte ao hexágono anterior.', [
						'Lento. Percorra metade da distância. Você pode coletar. Acrescente 1d6 à rolagem de complicação e use os dois dados maiores.',
						'Normal. Mantenha a distância e a rolagem de complicação.',
						'Rápido. Dobre a distância. Acrescente 1d6 à rolagem de complicação e use os dois dados menores.',
					]),
					rule('Limite antes do Descanso', 'Você pode viajar por duas Jornadas depois de um Descanso. Cada Jornada de viagem adicional antes de descansar causa 1 Fadiga.'),
				],
				'Crawl Travel navegação deslocamento',
			),
			topic(
				'oficio',
				'Fabricar, desmontar e construir',
				[10, 19],
				[
					'Fabricar exige materiais no valor de pelo menos metade do valor do item e ferramentas ou ambiente adequados. Pode repartir o trabalho por várias Jornadas, sem precisar que sejam consecutivas, ou fazer vários itens na mesma Jornada contanto que o valor total fique dentro do limite.',
					'Valor que você pode fabricar por Jornada por dificuldade de Ofício. Com 18–17, 1 prata. Com 16–15, 20 pratas. Com 14–13, 50 pratas. Com 12–11, 2 ouros e 50 pratas. Com 10–9, 5 ouros. Com 8–7, 7 ouros e 50 pratas. Com 6, 10 ouros.',
					'Durante uma Jornada de Ofício ou numa hora dedicada, desmonte itens para recuperar materiais no valor de metade deles. O valor de uma estrutura em ouros é (Armadura + 1) × PV.',
				],
				'Craft forja manufatura downtime',
			),
			topic(
				'estudo',
				'Estudo e dados de Estudo',
				[19],
				[
					'Passe uma Jornada estudando para ganhar um dado de Estudo (d6). Gaste o dado dentro do próximo dia de jogo (quatro Jornadas) para obter Vantagem numa rolagem sua de d20. Por exemplo, com 11 no d20 e 4 no d6 de Vantagem, o resultado é 15. Vantagem e Desvantagem se cancelam normalmente.',
					'Ao Estudar, você também pode trocar uma escolha de uma habilidade de classe, como um feitiço conhecido.',
				],
				'Study Studied die dados de estudo',
			),
			topic(
				'atividades',
				'Coletar, caçar e outras atividades',
				[19],
				[
					'Colete por uma Jornada ou durante uma viagem em ritmo lento se o ambiente oferecer comida ou materiais. Passe em Sobrevivência e encontre d6 rações ou materiais no valor de d6 × 5 pratas. Um crítico dobra o achado.',
					'Cace por uma Jornada e faça um teste de Sobrevivência. Se passar, role para saber que animal encontrou. Em um crítico, escolha a fera. Aproveitar a caça durante uma Cena rende rações iguais aos PV do animal (o triplo se for presa) ou materiais no valor de PV × 5 pratas.',
					'Outras atividades, como buscar informações ou fazer contatos, podem tomar uma Jornada e exigir investimento e teste. Some +1 ao teste por 10 ouros investidos. Se uma habilidade permitir concluir uma atividade com uma ação, isso não conta como gastar uma Jornada nela.',
				],
				'Forage Hunt downtime tempo livre',
			),
		],
	},
	{
		id: 'inventario',
		title: 'Inventário e equipamentos',
		topics: [
			topic(
				'carga',
				'Capacidade, espaços e carga',
				[11, 20, 74, 79, 82],
				[
					rule('Capacidade e espaços', 'Sua capacidade base é 8 + Força espaços. Conte 1 espaço por grupo de até 10 unidades do mesmo item de 0 espaços e por ponto de Fadiga. Moedas e um conjunto de roupas vestido ocupam 0 espaços. Armaduras ocupam seus espaços normalmente.'),
					rule('Como carregar', 'Um item de 1 espaço costuma caber numa mão. Um item de 2 exige duas mãos. Um de 3 também exige duas e é pesado. Com o inventário cheio, você não pode Correr. Contêineres e transportes têm capacidade própria.'),
					rule('Mochila', 'Vestida, a mochila concede 2 espaços de capacidade e ocupa 0. Se a carregar sem vestir, ela ocupa 1 espaço. Só uma mochila por vez concede o benefício.'),
					rule('Exemplo de carga', 'Com Força 4, você tem 12 espaços. Armadura leve, sete flechas e 1 ponto de Fadiga ocupam 1 espaço cada. Restam 9 espaços, ou 11 com uma mochila vestida.'),
					rule('Armas e mãos', 'Conte a carga, os três espaços de armas equipadas e as duas mãos disponíveis para empunhá-las separadamente.'),
				],
			),
			topic(
				'armaduras',
				'Armadura vestida e requisito de Força',
				[11, 22, 76],
				[
					'Só uma armadura vestida concede seu valor de Armadura. A leve tem Armadura 1, ocupa 1 espaço e pede Força 2. A média tem Armadura 2, ocupa 2 espaços e pede Força 4. A pesada tem Armadura 3, ocupa 3 espaços e pede Força 6.',
					'Vista ou retire uma armadura em uma Cena de 10 minutos. Some seus espaços à dificuldade de Reflexos. Vestir armadura sem a Força necessária deixa você Contido, com Velocidade 0 e a condição Vulnerável.',
				],
			),
			topic(
				'metais',
				'Equipamentos de metais especiais',
				[8, 76, 82],
				[
					'O custo de um equipamento feito de metal especial é o valor básico multiplicado pelo fator do metal.',
					...metals.map(
						({ name, multiplier, description }) =>
							`${name} (×${multiplier}).${description ? ` ${description}` : ''}`,
					),
				],
			),
			topic(
				'reliquias',
				'Relíquias e Vínculo',
				[99, 100, 101, 102],
				[
					'Relíquias carregam poderes mágicos. Algumas exigem um ritual de Vínculo de uma Cena para usar seus poderes. Cada ser pode manter até três Vínculos, e cada relíquia só pode estar vinculada a um ser.',
					'Uma relíquia consumível se esgota ao ser usada. Uma Relíquia Lendária é única e não pode ser combinada. Combinar relíquias exige itens do mesmo tipo, preserva a exigência de Vínculo e usa o maior bônus em vez da soma. Um Vínculo com relíquia amaldiçoada pode exigir que a maldição seja desfeita primeiro.',
				],
				'Relic Relics Binding Bound Loot',
			),
		],
	},
	{
		id: 'magia',
		title: 'Conjuração, Mana e Concentração',
		topics: [
			topic(
				'lancar',
				'Lançar um feitiço',
				[8, 91],
				[
					rule('Requisitos e entrega', castingRules[0]),
					rule('Dano, efeito e teste', castingRules[1]),
					rule('Alvo involuntário', 'Um ser involuntário é um alvo que não aceita receber a magia.'),
				],
				'Cast Casting Upcast',
			),
			topic(
				'entrega',
				'Formas de entrega',
				[91, 190],
				[
					...deliveries.map(
						({ name, cost, description, upcast }) =>
							`${name} (${cost} Mana). ${description}${upcast ? ` ${upcast}` : ''}`,
					),
					'Glifo e Imbuir adiam a escolha de dano, efeito ou ambos, o gasto correspondente e o teste até a conjuração disparar.',
				],
				'Deliveries Delivery área alcance',
			),
			topic(
				'mana',
				'Mana, limite e amplificação',
				[10, 57, 72, 91, 190],
				[
					'Mana é a reserva gasta para conjurar, ampliar dano, ampliar a forma de entrega e manter Concentração nos casos indicados. Sua classe e outras habilidades definem a reserva e o limite. Conhecer um feitiço por si só não concede uma reserva de Mana. Um Descanso restaura a Mana.',
					'Alguns feitiços podem ser conjurados com custo zero. O talento Segredo de Mana aumenta a reserva em 2 e o limite em 1 por vez que for escolhido.',
					castingLimitReference.pt,
					rule('Amplificar dano', castingRules[2]),
					rule('Amplificar efeito', 'Aplique a amplificação de efeito quando a descrição do feitiço oferecer essa opção.'),
					rule('Exemplo de custo', 'Uma Esfera de raio 15 pés custa 4 Mana. Some 2 Mana para passar de 1d6 a 3d6 de dano e 1 Mana para aplicar também o efeito. O total é 7 Mana, antes de eventuais gastos de Concentração.'),
				],
				'Cast Max Limite de conjuração',
			),
			topic(
				'foco',
				`${terms.casting.focus}, duração e efeitos contínuos`,
				[10, 91],
				[
					rule('Escolher e encerrar a Concentração', castingRules[3]),
					rule('Manter contra alvos involuntários', castingRules[4]),
					rule('Duração contínua', castingRules[5]),
				],
				'Focus Continual Duration',
			),
			topic(
				'foco-de-conjuracao',
				`${terms.casting.trinket} de conjuração`,
				[64, 67, 69, 91, 92],
				trinketRules,
				'Trinket amuleto varinha',
			),
		],
	},
	{
		id: 'alquimia',
		title: 'Itens alquímicos',
		topics: [
			topic(
				'usar-alquimia',
				'Usar, arremessar e aplicar itens alquímicos',
				[12, 76, 83, 85],
				[
					'Siga a descrição do item ao usar a ação Usar.',
					...alchemyUseRules.map((text) => rule('Carga e arremesso', text)),
					...Object.entries(alchemyItemUse).map(([name, text]) => rule(name, text)),
				],
				'Alchemy ácido óleo elixir poção explosivo veneno tocha',
			),
			topic(
				'fabricar-alquimia',
				'Fabricar e aprender fórmulas',
				[19, 29, 83],
				[
					'A fabricação comum segue Ofício e custa materiais no valor de pelo menos metade do item, com ferramentas ou ambiente adequados.',
					`No nível 1, um alquimista escolhe 4 fórmulas diferentes de valor até 50 pratas cada. Para fabricar uma delas, gasta só 5 pratas em materiais e precisa de ferramentas de alquimia equipadas. ${classFeatureTitles.catalyze} permite fabricar itens alquímicos com a ação Usar, sem gastar uma Jornada na atividade.`,
				],
			),
		],
	},
	{
		id: 'progressao',
		title: 'Experiência e progressão',
		topics: [
			topic(
				'experiencia',
				'Ganhar XP ou seguir o Destino',
				[27],
				[
					rule('XP da sessão', 'No fim da sessão, o grupo marca 1 XP por resposta afirmativa.', [
						'Concluiu uma missão?',
						'Falhou e deixou a falha se resolver?',
						'Derrotou um chefe inimigo?',
						'Passou em um teste com Desvantagem?',
						'Fez uma descoberta?',
						'Saqueou pelo menos 50 ouros em tesouro?',
					]),
					rule('Ritmo de avanço', 'A mesa escolhe um custo para subir: 5 XP por nível, 5 × próximo nível, 7 × próximo nível ou 10 × próximo nível.'),
					rule('Marcos de história', 'Se a mesa usar Destino como alternativa ao XP, cada um dos 9 marcos definidos para a história dá 1 nível a cada herói quando concluído.'),
				],
			),
			topic(
				'nivel',
				'O que muda quando você sobe de nível',
				[20, 27],
				[
					rule('Ganhos por nível', 'Seus PV máximos aumentam com Força × nível, e sua classe concede habilidades novas ou aprimoradas.', [
						'Em níveis pares, aumente um atributo em 1 até 7.',
						'Em níveis ímpares depois do 1º, ganhe um talento conforme a tabela da classe.',
						'Um aumento de Razão pode trazer outro treinamento ao aumentar sua metade arredondada para cima.',
					]),
					rule('Concessões repetidas', 'Se uma característica, habilidade de classe ou talento conceder um talento ou feitiço que você já tem, pode escolher outro do mesmo tipo para o qual se qualifica. O jogo não tem nível máximo.'),
				],
				'Level Up Milestone',
			),
		],
	},
	{
		id: 'classes',
		title: 'Habilidades de classe e criaturas',
		topics: [
			topic('forma-druidica', 'Metamorfose e formas do Druida', [37, 97], [
				'Metamorfose transforma o alvo numa Fera com Dados de Vida de até o nível de quem conjura. O alvo conserva seus PV e usa a Velocidade, a Armadura, os sentidos, as defesas e as ações da Fera. O Druida aumenta o limite de Dados de Vida com Selvageria nos níveis 2, 6 e 10.',
				`Com ${classFeatureTitles['feral-shift']}, o Druida pode usar uma ação da Fera ao conjurar Metamorfose sobre si. Por Modo fera, a partir do nível 6, pode dar duração contínua à conjuração quando for seu único alvo.`,
			], 'Polymorph Savagery Feral Shift Beast Mode'),
			topic('servos', 'Invocações, familiares e companheiros', [64, 68, 97], [
				'O talento Invocador usa um ritual de uma Cena para determinar um ser com Dados de Vida de até o seu nível. Conjurar esse ser custa 1 Mana por Dado de Vida, e mantê-lo por Concentração custa 1 Mana no seu turno. Despedir e reconjurar a mesma ficha não recupera seus usos limitados.',
				'O talento Familiar permite conjurar um ser Pequeno com 1 Dado de Vida. Ele usa sua perícia de conjuração nos testes, e você pode conjurar a partir dele. Companheiro animal exige uma Jornada para domar e treinar uma Fera não hostil com Dados de Vida de até seu nível. O companheiro usa sua Sobrevivência nos testes.',
				`${spellTitles.raise} usa as fichas originais dos corpos aptos, com as mudanças indicadas no feitiço. A soma de Dados de Vida dos seres reanimados pode chegar ao seu nível.`,
			], 'Conjurer Familiar Animal Companion Raise undead summon'),
			topic('mecanicas-de-classe', 'Recursos e progressão de classe', [27, 29, 41, 47, 57, 63], [
				'Cada classe tem uma tabela própria com suas habilidades e ganhos por nível. Consulte a classe para ver requisitos e limites antes de usar um recurso ou fazer uma escolha.',
				`O Alquimista ganha fórmulas e aumenta seu valor máximo com o nível. O Pistoleiro pode gastar Fibra para os usos indicados nas suas habilidades. O Feiticeiro pode gastar PV como Mana por Sacrifício vital. O Mago pode aprender um feitiço temporário por uma Jornada com ${classFeatureTitles['page-master']}.`,
			]),
		],
	},
];
