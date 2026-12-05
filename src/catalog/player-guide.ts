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

type Topic = {
	id: string;
	title: string;
	pages: readonly number[];
	text: readonly string[];
	keywords?: string;
};

type Category = { id: string; title: string; topics: Topic[] };
const topic = (
	id: string,
	title: string,
	pages: number[],
	text: string[],
	keywords?: string,
): Topic => ({ id, title, pages, text, keywords });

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
					'Role um d20 quando o resultado de uma ação for incerto. Se o total igualar ou superar a dificuldade, você passa. Abaixo dela, falha. A dificuldade é 20 menos o atributo da perícia, ou 20 menos o dobro do atributo se você tiver treinamento. Com Destreza 5 e Furtividade treinada, por exemplo, a dificuldade é 10.',
					'Um 20 natural é um crítico, salvo regras que mudam esse limiar. Escolha um único benefício. Em qualquer teste, ganhe 1 Sorte. Em ataque ou conjuração, some o valor do atributo ao dano ou use o benefício de crítico do feitiço. Em um teste de resistência, ignore o efeito que o provocou e faça uma ação.',
					'Se uma habilidade pedir um teste sem indicar perícia, use uma que faça sentido. Ataques costumam usar Armas Brancas ou Briga, e conjurações costumam usar Arcanismo.',
				],
			),
			topic(
				'modificadores',
				`${terms.rolls.favor} e ${terms.rolls.hinder}`,
				[8],
				[
					'Com Vantagem, some 1d6 ao d20. Com Desvantagem, subtraia 1d6. As fontes se anulam uma a uma e cada teste usa no máximo um d6. Por exemplo, com duas Vantagens e uma Desvantagem, role d20 + d6.',
				],
				'Favor Hinder Favored Hindered bônus penalidade',
			),
			topic(
				'sorte',
				'Pontos de Sorte',
				[8, 10, 22],
				[
					'Sua reserva começa no valor do atributo Sorte e volta a esse valor com um Descanso. Gaste 1 ponto para dar Vantagem a uma rolagem de d20 ou para rolar novamente um dado seu que ainda não foi resolvido.',
					'Um crítico pode conceder 1 Sorte. Se houver dúvida sobre qual herói é alvo de um efeito, normalmente ele atinge quem tem menos pontos de Sorte no momento.',
					'Se a mesa adotar a variante Proteção do Enredo, ao cair a 0 PV você pode gastar 1 Sorte para recuperar PV iguais aos pontos de Sorte restantes.',
				],
				'Luck Plot Armor',
			),
			topic(
				'dados',
				'Dados, explosões e contagens regressivas',
				[7, 191],
				[
					'Os dados são d4, d6, d8, d10, d12 e d20. Quando o número vem antes do dado, some tantos dados quanto indicado. Por exemplo, 2d6 soma dois dados de seis faces. No d66, role dois d6, usando o primeiro para as dezenas e o segundo para as unidades. DV significa Dados de Vida, uma medida usada para descrever criaturas e alguns objetos.',
					'A sequência de tamanhos vai de d4 a d12. Uma redução abaixo de d4 dá resultado 1, que não explode. Um aumento acima de d12 dá bônus de +1.',
					'Em 1d6!, o ponto de exclamação indica que o dado explode no valor máximo. Some esse resultado e role outro dado do mesmo tamanho. Repita se o novo dado também explodir. Uma habilidade pode mudar o resultado que faz explodir.',
					'Role um dado regressivo (Cd) a cada rodada, salvo indicação específica. Um 1 reduz o dado um tamanho. Um 1 em Cd4 encerra a contagem. Salvo indicação contrária, arredonde divisões para baixo.',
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
					return `${skill.name} (${terms.stats[skill.stat]}). ${skill.text}`;
				}),
			),
			topic(
				'salvaguardas',
				`${terms.saves.endure}, ${terms.saves.reflex} e ${terms.saves.will}`,
				[14, 22, 76],
				[
					`${terms.saves.endure} = 20 − (2 × Força). Use contra venenos, temperaturas extremas, contenções, petrificação e outros perigos físicos.`,
					`${terms.saves.reflex} = 20 − (Destreza + Percepção) + espaços da armadura vestida. Use para escapar de explosões, armadilhas súbitas e ataques que pedem um teste de resistência. Em geral, o teste de resistência contra uma ação inimiga é de Reflexos e, se passar, você evita a ação, salvo regra específica.`,
					`${terms.saves.will} = 20 − (Razão + ${terms.stats.presence}). Use para resistir a encantamento, terror e controle mental.`,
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
					'Os PV máximos de um herói são Força × nível, com ajustes de habilidades. Subtraia dos PV o dano sofrido, que tem mínimo de 0. Faça uma única rolagem de dano para todos os alvos do mesmo efeito. Com 0 PV, um ser morre e não pode recuperar PV.',
					'Armadura reduz o dano recebido, exceto o dano de condições. Imunidade impede o dano correspondente. Fraqueza ignora Armadura e Imunidade e acrescenta um dado de dano.',
					'A mesa determina quais habilidades se aplicam à fonte do dano. Descreva como sua arma ataca, por exemplo perfurando com a ponta ou cortando com o fio. Feitiços costumam indicar a fonte com mais precisão.',
				],
			),
			topic(
				'descansar',
				'Descanso, Pausa e Fadiga',
				[10, 11],
				[
					'Um Descanso exige uma Jornada de 6 horas em que você esteja alimentado e descansado. Restaura PV e Mana aos máximos e repõe a reserva de Sorte no valor do atributo. Se os PV já estiverem no máximo, o Descanso remove 1 Fadiga.',
					'Uma vez por Jornada, você pode fazer uma Pausa de uma Cena, comer uma ração e beber água para recuperar PV iguais à sua Força.',
					statusRules.fatigued.pt.text,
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
					'Uma Rodada dura cerca de 10 segundos e dá um turno a cada grupo. Os heróis agem primeiro. Se o grupo for surpreendido, cada herói faz um teste de Detecção. Quem falhar não age no primeiro turno.',
					'No seu turno, use uma ação no momento que preferir e divida seu Movimento ao longo do turno. Sua Velocidade se renova no início do turno. Para abrir mão do Movimento em troca de um efeito, você precisa poder se mover e ainda não ter usado seu Movimento. Abrir mão dele não gasta Velocidade.',
					`${terms.actions.attack} faz um teste de ataque com uma arma equipada e causa o dano dela se passar. Um ataque individual pode ser parte de uma ação que permite mais de um. ${terms.actions.cast} lança um feitiço. ${terms.actions.use} utiliza um objeto.`,
					`${terms.actions.hold} permite usar uma ação ou Movimento no turno da oposição. Para ${terms.actions.jump}, gaste metade da Velocidade e salte até essa distância na horizontal ou um quarto dela na vertical. ${terms.actions.rush} dá um Movimento extra igual à Velocidade no mesmo turno. Outras ações são possíveis conforme a situação.`,
				],
				'Atacar Conjurar Usar Preparar Aguardar Saltar Correr iniciativa',
			),
			topic(
				'alvos',
				'Alcance, áreas, visão e sentidos',
				[9],
				[
					`Imediato vai até 5 pés, Próximo vai além de ${terms.ranges.close.toLowerCase()} até 30 pés, e Distante fica acima de 30 pés e à vista na Cena. Se parte de um ser estiver numa área que você pode atingir, ele é afetado.`,
					'Sem um sentido que ajude na escuridão, você age como se estivesse Cego. Atacar às cegas faz você agir como se estivesse Vulnerável. Mesmo passando no teste, o alvo só é atingido se estiver na área do ataque.',
					'Visão total percebe através de ilusões e invisibilidade. Visão às cegas permite enxergar mesmo sob a condição Cego. Visão no escuro percebe na escuridão. Ecolocalização percebe por audição. Sentido sísmico percebe o que toca o mesmo chão. Telepatia percebe quem é capaz de pensar.',
				],
				'iluminação luz alvo visibilidade Close Near Far',
			),
			topic(
				'deslocar',
				'Velocidade, terreno, quedas e montarias',
				[13, 21],
				[
					'A Velocidade base é 25 pés com Destreza de 2 a 3, 30 pés com 4 a 5 e 35 pés com 6 a 7. Em um mapa quadriculado, essas velocidades equivalem a 5, 6 e 7 quadrados, respectivamente. Terreno difícil, como vegetação densa, escombros, escaladas ou líquido acima de metade da sua altura, custa 2 pés de Velocidade por pé percorrido e deixa você Vulnerável.',
					'Escalada ignora terreno difícil de subida. Aderência também permite andar no teto. Voo permite movimento aéreo à Velocidade total. Natação ignora terreno difícil por líquido. Movimento em fase atravessa espaços ocupados, mas terminar o turno em um deles empurra para o espaço livre mais próximo e causa 5 de dano.',
					'Uma queda em superfície dura causa 1d6 a cada 10 pés, ignorando Armadura, até 20d6 a 200 pés. Se sofrer dano, você fica Caído.',
					'Para montar, use uma ação ou abra mão do Movimento. A montaria deve aceitar e ter pelo menos um tamanho a mais do que você. Montarias inteligentes agem por conta própria. Se você controla a montaria, use a Velocidade dela em lugar da sua. Ela usa sua perícia aplicável para os testes.',
				],
				'movimento Speed andar montaria voo escalada natação',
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
					'Você pode empunhar até 3 espaços de armas equipadas. Troque as armas equipadas com uma ação ou abrindo mão do Movimento. Armas de uma mão exigem uma mão e armas de duas mãos exigem duas. Armas versáteis usam uma mão, mas o dado de dano sobe um tamanho se você as empunhar com duas.',
					'Ao usar a ação Atacar com duas armas equipadas, você pode atacar também com a segunda antes de terminar o turno. Faça cada ataque com uma das perícias permitidas pela arma. Ataques que usam Pontaria sofrem Desvantagem em alcance Imediato.',
					'Só use as propriedades da arma se tiver treinamento em uma das perícias permitidas, com exceção de Arremessável.',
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
					'Na exploração, cada Movimento para investigar uma área consome uma Cena. Quando for preciso medir, você pode alcançar uma área acessível até três vezes sua Velocidade base. Mudar de Cena, fazer muito barulho ou falhar num teste de perícia fora de combate pode avançar o relógio de progresso da situação.',
					'Passe uma Cena procurando numa área, geralmente um quadrado de 10 pés de lado. Se houver algo oculto ali, você encontra. Para abrir uma fechadura, faça um teste de Finesse com uma gazua ou ferramenta semelhante na mão. Se falhar, a gazua quebra e você faz barulho.',
					'Arrombar segue a regra de dano a objetos e, sem precauções, faz barulho mesmo com sucesso. Um ataque contra um objeto que não esteja equipado acerta automaticamente. A Armadura vem do material. Material frágil tem 0, leve 1, médio 2, metal comum 3, metal +1 denso 4, metal +2 titânico 5 e metal +3 quase indestrutível 6. Os PV vêm do tamanho. Pequeno tem 1, Médio 4, Grande 16, Enorme 50, Gigante 200 e Colossal 1.000. Materiais inflamáveis são Fracos a fogo e pedra a impacto.',
					'Se ativar uma armadilha sem ser surpreendido, você pode escolher como reagir. Uma reação útil pode dar Vantagem no teste de resistência. Se não houver alvo claro, a armadilha atinge quem tiver menos Sorte no momento.',
				],
			),
			topic(
				'viajar',
				'Navegação, ritmo e limite de viagem',
				[17, 18],
				[
					'Cada deslocamento de viagem dura uma Jornada. A distância normal do grupo, em milhas por Jornada, é a Velocidade do navegador dividida por 5. Um hexágono de viagem representa 6 milhas. Regiões perigosas, como montanhas, selvas e pântanos, reduzem a distância à metade.',
					'Ritmo lento rende metade da distância e permite coletar. Na rolagem de complicação, adicione 1d6 e use os dois maiores. Ritmo normal mantém distância e rolagem. Ritmo rápido dobra a distância, adiciona 1d6 e usa os dois menores. Se a complicação fizer o grupo se perder, o navegador testa Sobrevivência. Se falhar, o grupo volta ao hexágono anterior.',
					'Depois de um Descanso, você pode viajar por duas Jornadas. Cada Jornada adicional viajada antes de descansar causa 1 Fadiga.',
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
					'Sua capacidade base é 8 + Força espaços. Para cada grupo de até 10 unidades do mesmo item de 0 espaços, conte 1 espaço. Moedas e um conjunto de roupas vestido não ocupam espaços. Armaduras ocupam seus espaços normalmente. Cada ponto de Fadiga ocupa 1 espaço.',
					'Um item de 1 espaço costuma caber numa mão, um de 2 exige duas mãos para carregar e um de 3 exige duas e é pesado. Você não pode Correr se o inventário estiver cheio. Contêineres e transportes têm capacidade própria.',
					'Uma mochila vestida concede 2 espaços de capacidade e ocupa 0 espaços. Carregada sem vestir, ocupa 1 espaço. Você só se beneficia de uma mochila por vez.',
					'Com Força 4, você tem 12 espaços. Armadura leve, sete flechas e 1 ponto de Fadiga ocupam 1 espaço cada, deixando 9 livres. Com uma mochila vestida, sobram 11.',
					'Conte a carga separadamente dos três espaços de armas equipadas e das duas mãos disponíveis para empunhá-las.',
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
					...castingRules.slice(0, 2),
					'Um ser involuntário é um alvo que não aceita receber a magia.',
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
					castingRules[2],
					'Amplificar também pode aumentar o efeito quando a descrição do feitiço prevê essa opção.',
					'Uma Esfera de raio 15 pés custa 4 Mana. Aumentar o dano de 1d6 para 3d6 custa 2 Mana, e aplicar o efeito junto custa 1 Mana. O total é 7 Mana antes de eventuais gastos de Concentração.',
				],
				'Cast Max Limite de conjuração',
			),
			topic(
				'foco',
				`${terms.casting.focus}, duração e efeitos contínuos`,
				[10, 91],
				castingRules.slice(3, 6),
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
					'Use a ação Usar conforme o efeito do item.',
					...alchemyUseRules,
					...Object.entries(alchemyItemUse).map(
						([name, text]) => `${name}. ${text}`,
					),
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
					'No fim da sessão, o grupo marca 1 XP por resposta afirmativa. Concluiu uma missão? Falhou e deixou a falha se resolver? Derrotou um chefe inimigo? Passou em um teste com Desvantagem? Fez uma descoberta? Saqueou pelo menos 50 ouros em tesouro?',
					'A mesa define o ritmo de XP. Os custos sugeridos para subir são 5 XP por nível, 5 × próximo nível, 7 × próximo nível ou 10 × próximo nível.',
					'Se a mesa usar Destino como alternativa ao XP, cada um dos 9 marcos definidos para a história dá 1 nível a cada herói quando concluído.',
				],
			),
			topic(
				'nivel',
				'O que muda quando você sobe de nível',
				[20, 27],
				[
					'Seus PV máximos aumentam com Força × nível, e sua classe concede habilidades novas ou aprimoradas. Em níveis pares, aumente um atributo em 1 até 7. Em níveis ímpares depois do 1º, ganhe um talento conforme a tabela da classe. Um aumento de Razão pode trazer outro treinamento ao aumentar sua metade arredondada para cima.',
					'Se uma característica, habilidade de classe ou talento conceder um talento ou feitiço que você já tem, pode escolher outro do mesmo tipo para o qual se qualifica. O jogo não tem nível máximo.',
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
