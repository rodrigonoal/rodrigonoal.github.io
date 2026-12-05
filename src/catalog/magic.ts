import { glossary } from './glossary';
import {
	classFeatureTitles,
	editorialTitle,
	formerSpellTitles,
	perkTitles,
	spellTitles,
} from './editorial-names';

export type DamageBase =
	| 'Ácido'
	| 'Choque'
	| 'Contusão'
	| 'Fogo'
	| 'Frio'
	| 'Veneno';

export interface Spell {
	id: string;
	name: string;
	aliases?: string[];
	original: string;
	page: number;
	damageBase: DamageBase | null;
	description: string;
	critical?: string;
	upcast?: string;
	duration: string;
	createsObject?: boolean;
}

type SpellDetails = Partial<
	Pick<Spell, 'critical' | 'upcast' | 'duration' | 'createsObject'>
>;

const ordinaryDuration =
	'Conjuração instantânea. Salvo duração própria, o efeito dura a Rodada e pode ser prolongado por Concentração.';

function spell(
	original: string,
	name: string,
	page: number,
	damageBase: DamageBase | null,
	description: string,
	details: SpellDetails = {},
): Spell {
	const id = original.toLowerCase();
	const title = editorialTitle(spellTitles, id, name);
	const former = formerSpellTitles[id];
	if (former) title.aliases = [...new Set([...(title.aliases ?? []), ...former])];
	return {
		id,
		...title,
		original,
		page,
		damageBase,
		description,
		duration: ordinaryDuration,
		...details,
	};
}

const continualCrit = 'A duração passa a ser contínua.';
const minuteCrit =
	'A duração passa a ser de 1 minuto, sem exigir Concentração.';
const levelUpcast =
	'Aumente seu nível efetivo em 1 por ponto de Mana gasto para isso nesta conjuração.';
const pushUpcast =
	'Aumente em 1 o limite de Espaços, nível ou DV por ponto de Mana gasto para esse fim. Aumente o empurrão em 5 pés por ponto de Mana gasto para aumentar a distância.';
const push =
	'Empurre 5 pés um Item de até 1 Espaço ou um Ser de até 1 nível ou DV.';

export const spells: Spell[] = [
	spell(
		'Adhere',
		'Aderir',
		92,
		'Ácido',
		'Um limo pegajoso cobre o Alvo e os espaços Imediatos ao redor, que se tornam Terreno Difícil. Quem for afetado por esse terreno é considerado Vulnerável para fins de encerrar a condição Contido. O limo fixa Objetos àquilo que estiver em contato com eles ou à primeira coisa que tocarem durante a duração. Um Ser com Força ou DV igual ou inferior ao seu nível é incapaz de movê-los.',
		{ upcast: levelUpcast },
	),
	spell(
		'Amplify',
		'Amplificar',
		92,
		null,
		'Todo som emitido pelo Alvo fica dez vezes mais forte. Durante a duração, Alvos ficam impedidos de surpreender outras criaturas e os testes para encontrá-los pelo som que emitem têm Vantagem.',
		{ critical: continualCrit },
	),
	spell(
		'Animate',
		'Animar',
		93,
		null,
		'Anime até 1 Espaço de Itens na área da Forma de Entrega ou carregados pelo Alvo. Durante a duração, cada Item tem Velocidade de Voo de 30 pés, usa a Armadura e os PV de Objetos pelo material e tamanho e usa sua perícia de conjuração para os testes. Os Itens seguem ordens que você pode dar ao manter Concentração neste feitiço. Custa 1 Mana por Item que você mandar realizar uma Ação.',
		{
			upcast: 'Anime 1 Espaço adicional de Itens por ponto de Mana gasto para isso.',
		},
	),
	spell(
		'Apoplex',
		'Apoplexia',
		93,
		null,
		'O Alvo fica em Fúria durante a duração.',
		{ critical: continualCrit },
	),
	spell(
		'Aqua',
		'Água',
		93,
		null,
		'Crie ou destrua água doce. Área: encha o espaço de água ou esvazie-o. Faça um teste de conjuração se um Ser ocupar a área. Decida se a água criada permanece ou seca quando a duração acabar. Alvo: ' +
			push,
		{ upcast: pushUpcast },
	),
	spell(
		'Babble',
		'Tagarelar',
		93,
		null,
		'Ao passar no teste, e a cada manutenção da Concentração durante a duração, você pode fazer o Alvo repetir em voz alta e de modo coerente tudo o que ordenar mentalmente. Fora disso, ele fica mudo.',
		{ critical: continualCrit },
	),
	spell(
		'Beast',
		'Fera',
		93,
		null,
		'Invoque Feras que caibam na área ou no espaço aberto mais perto do Alvo. A soma de DV das Feras pode ser, no máximo, metade do seu nível, com mínimo de 1. Gaste 1 Mana a cada Turno em que mantiver a Concentração depois de conjurar. Deixe as Feras agirem por conta própria ou dê ordens ao manter a Concentração. Elas usam sua perícia de conjuração para todos os testes.',
		{
			duration:
				ordinaryDuration +
				' Após conjurar, manter a Concentração custa 1 Mana a cada Turno.',
		},
	),
	spell(
		'Bless',
		'Abençoar',
		93,
		null,
		'Durante a duração, Objetos afetados contam como Prateados e Seres afetados à sua escolha recebem +d4 em testes de resistência. Se o Alvo for água livre, ela se torna água benta permanentemente. Armas Prateadas ativam a fraqueza de Seres Infernais, Licantropos e Mortos-Vivos. Água benta causa d6 de dano e a condição Em Chamas (Cd4) a Mortos-Vivos e Seres Infernais atingidos.',
	),
	spell(
		'Blink',
		'Lampejo',
		93,
		null,
		'O Alvo pode abrir mão do Movimento para se teleportar a um espaço vazio e visível a distância Próxima. Ele pode passar por espaços ocupados por outros Seres. Os demais espaços no trajeto precisam ser atravessáveis por ele com Movimento normal. Para abrir mão do Movimento, o Alvo precisa poder se mover e ainda não ter usado seu Movimento no Turno. Abrir mão do Movimento não gasta Velocidade.',
	),
	spell(
		'Burn',
		'Queimar',
		93,
		'Fogo',
		'Se o Alvo não for Imune a fogo, fica Em Chamas (Cd4 ou até que o fogo seja apagado). Manter essa condição dispensa Concentração.',
		{
			duration: 'Cd4 ou até apagar as chamas. Sem Concentração.',
			critical: 'As chamas começam com Cd6 em lugar de Cd4.',
		},
	),
	spell(
		'Charm',
		'Enfeitiçar',
		93,
		null,
		'O Alvo fica Enfeitiçado durante a duração. O efeito acaba antes se ele sofrer dano ou se você conjurar este feitiço novamente.',
		{ critical: continualCrit },
	),
	spell(
		'Color',
		'Colorir',
		93,
		null,
		'Durante a duração, os Seres afetados ficam Cegos e os Objetos afetados mudam de cor.',
		{ critical: continualCrit },
	),
	spell(
		'Confuse',
		'Confundir',
		94,
		null,
		'O Alvo fica Confuso durante a duração.',
		{ critical: continualCrit },
	),
	spell(
		'Control',
		'Controlar',
		94,
		null,
		'Manipule Objetos afetados de maneira simples, como acionar uma alavanca ou tombar um copo. O efeito não é capaz de erguer Objetos. Seres afetados ficam Enfeitiçados e obedecem às suas ordens durante a duração. Contra um Ser com nível ou DV igual ou superior ao seu nível, o efeito falha automaticamente. O efeito acaba automaticamente se você ordenar que o Alvo cause dano a si mesmo.',
		{ upcast: levelUpcast },
	),
	spell(
		'Cure',
		'Curar',
		94,
		null,
		'Se o Alvo estiver Cego ou Enjoado, encerre essas condições. Nesse caso ele fica imune a ambas durante a duração.',
	),
	spell(
		'Disintegrate',
		'Desintegrar',
		94,
		'Choque',
		'Destrua um Alvo de até 1 Espaço que seja mundano e feito de material diferente de metal. Qualquer Alvo destruído ou reduzido a 0 PV por este feitiço vira cinzas.',
		{
			upcast: 'Aumente o máximo de Espaços do Alvo em 1 por ponto de Mana gasto para isso.',
		},
	),
	spell(
		'Dispel',
		'Dissipar',
		94,
		null,
		'Suspenda um efeito mágico durante a duração. Trate-o como um Alvo involuntário para a conjuração.',
		{
			critical:
				'Dissipe o efeito por completo se ele não for um Poder de Relíquia.',
		},
	),
	spell(
		'Enchant',
		'Encantar',
		94,
		null,
		'Durante a duração, um Item afetado ou equipado pelo Alvo conta como Relíquia.',
		{
			upcast: 'Conceda o Poder de Relíquia Bônus pela duração. Custo por Item que recebe o Poder na conjuração: +1 custa 3 Mana, +2 custa 6 e +3 custa 12. O bônus de Relíquia se aplica ao atributo indicado pelo Poder: Armadura, testes de resistência, dano de feitiço ou dano de ataque.',
		},
	),
	spell(
		'Enflesh',
		'Encarnar',
		94,
		'Ácido',
		'Tecido, pedra, metal ou madeira que não sejam Relíquia viram pelos, tecidos orgânicos e ossos durante a duração. Como alternativa, se o Alvo tiver virado pedra por maldição ou magia, encerre esse efeito.',
		{ critical: continualCrit },
	),
	spell(
		'Erupt',
		'Erupção',
		94,
		'Fogo',
		'Magma cobre a superfície mais próxima do Alvo (mínimo de um quadrado de 5 pés de lado) durante a duração. A superfície é Terreno Difícil e causa d6 de dano na primeira vez que um Ser entrar na área em um Turno e quando ele terminar seu Turno na área.',
		{
			critical:
				'Os Alvos ficam Em Chamas (Cd4 enquanto permanecerem na área).',
		},
	),
	spell(
		'Exalt',
		'Exaltar',
		94,
		null,
		'Os Alvos ganham +1 em cada dado de dano que causarem e nos testes de resistência de Vontade contra Amedrontado. Esse bônus é dobrado se a criatura atacada ou que exigir o teste de resistência for um Ser Infernal ou Morto-Vivo.',
	),
	spell(
		'Fade',
		'Desvanecer',
		94,
		null,
		'O Alvo fica Invisível durante a duração. Se ele usar uma Ação, o efeito acaba antes.',
	),
	spell(
		'Fear',
		'Aterrorizar',
		94,
		null,
		'O Alvo fica Amedrontado de outro Alvo visível à sua escolha durante a duração. O efeito acaba antes se você conjurar este feitiço novamente.',
		{ critical: continualCrit },
	),
	spell(
		'Fog',
		'Neblina',
		94,
		'Frio',
		'Crie uma nuvem que obscurece uma área do tamanho da Forma de Entrega (mínimo de um cubo de 5 pés de lado). Ela impõe Desvantagem aos testes que dependem de enxergar um Alvo dentro da nuvem e aos testes que dependem da visão feitos por Seres dentro dela.',
	),
	spell(
		'Forge',
		'Forjar',
		95,
		null,
		'Materialize um Item sólido de até 1 Espaço e até 1 ouro, feito de cobre, ferro, vidro, pedra ou madeira. Ele aparece em um espaço desocupado perto do Alvo, vestido pelo Alvo ou na proporção de um Item por cubo de 5 pés dentro da área. A magia pode produzir um recipiente de ferro vazio, sem a bebida em seu interior. Ao conjurar em si, você pode equipar o Item ao criá-lo sem gastar Ação, contanto que isso não desequipe outro Item. O Item pode ser usado durante a duração e desaparece ao fim dela.',
		{ createsObject: true },
	),
	spell(
		'Freeze',
		'Congelar',
		95,
		'Frio',
		'Congele toda a água livre na área. Se o Alvo for um Ser, reduza seu Velocidade em 10 pés. Como alternativa, crie um Objeto de gelo de formato à sua escolha que caiba na área, como uma adaga de gelo ou um bloco. Se necessário, o Objeto tem 1 DV (4 PV) e Fraqueza a fogo. Qualquer desses efeitos dura pelo tempo do feitiço.',
		{ critical: continualCrit, createsObject: true },
	),
	spell(
		'Frostburn',
		'Queimadura Fria',
		95,
		'Frio',
		'Se o Alvo não for Imune a frio, ele fica Em Chamas (d4, Velocidade reduzido em 10 pés) durante a duração. Calor extremo encerra o efeito antes.',
		{
			critical:
				'O Alvo fica Em Chamas (d6) em vez da versão normal de Em Chamas.',
		},
	),
	spell(
		'Gas',
		'Gás',
		95,
		'Veneno',
		'Crie uma nuvem de gás do tamanho da Forma de Entrega (mínimo de um cubo de 5 pés de lado). Quem estiver na área fica Enjoado (Vulnerável) enquanto permanecer nela. Ventos fortes dispersam o gás.',
		{
			critical:
				'O efeito dura 1 hora, salvo se o gás for disperso antes.',
		},
	),
	spell(
		'Goop',
		'Gosma',
		95,
		'Ácido',
		'Uma massa de lodo ácido cobre a superfície mais próxima do Alvo (mínimo de um quadrado de 5 pés de lado) durante a duração, tornando-a Terreno Difícil. Se você conjurar também para causar dano, Seres na área ficam Em Chamas (d6).',
		{ critical: 'Alvos na área também ficam Contidos.' },
	),
	spell(
		'Guide',
		'Guiar',
		95,
		null,
		'Testes feitos contra o Alvo e que dependam da visão recebem Vantagem durante a duração.',
		{ critical: minuteCrit },
	),
	spell(
		'Gust',
		'Rajada',
		95,
		null,
		'Uma rajada de vento atinge o Alvo. Pluma: se o Alvo estiver caindo e for de tamanho Médio ou menor, reduza a queda a um Velocidade seguro durante a duração. Alvo: ' +
			push,
		{ upcast: pushUpcast },
	),
	spell(
		'Hold',
		'Imobilizar',
		95,
		null,
		'Um Ser fica Paralisado durante a duração se seu DV ou nível for igual ou inferior ao seu nível. Um Objeto fica fixado e, se for uma porta, baú ou outro meio de impedir a entrada, fica efetivamente trancado. Para manter a Concentração, passe num teste de conjuração a cada tentativa de manipular o Objeto fixado.',
		{ upcast: levelUpcast, critical: minuteCrit },
	),
	spell(
		'Hymn',
		'Hino',
		96,
		null,
		'Se o Alvo estiver Em Fúria, Enfeitiçado, Confuso ou Amedrontado, encerre essas condições. Nesse caso ele fica imune a todas elas durante a duração.',
	),
	spell(
		'Junk',
		'Bugiganga',
		96,
		null,
		'Crie um Item de até 5 pratas e até 1 Espaço que caiba na área da Forma de Entrega, na mão de um Alvo voluntário ou no espaço aberto mais perto do Alvo. O Item carece de detalhes finos e especificidade. Por exemplo, é possível criar uma chave comum, porém o feitiço é incapaz de produzir a chave exata da sua cela. Você pode dispensar o Item sem gastar Ação.',
		{
			duration:
				'Sem Concentração. O Item desaparece quando você o dispensa ou conjura este feitiço novamente.',
			upcast: 'Crie 1 Item adicional por ponto de Mana gasto para isso durante a conjuração.',
			createsObject: true,
		},
	),
	spell(
		'Kinesis',
		'Cinese',
		96,
		'Contusão',
		'Arremesse um Alvo solto de até 1 DV ou Espaço até um ponto a distância Próxima. Um Objeto está solto se não estiver equipado nem preso a uma Estrutura. Se o ponto for ocupado por um Ser ou Objeto, a conjuração causa o dano do feitiço aos dois.',
		{
			upcast: 'Aumente em 1 o limite de DV ou Espaços do Alvo por ponto de Mana gasto para isso nesta conjuração.',
		},
	),
	spell(
		'Knock',
		'Abrir',
		96,
		null,
		'Abra baús, portas e portões trancados, emperrados ou barrados que você consiga perceber. Isso produz uma batida audível até 300 pés. O efeito alcança fechaduras e portas secretas e mágicas se você souber de sua presença.',
	),
	spell(
		'Leech',
		'Sanguessuga',
		96,
		'Veneno',
		'O Alvo fica Enjoado durante a duração. Enquanto estiver Enjoado desse modo, toda cura que o afetaria cura você em seu lugar. Conjurações posteriores deste feitiço que causem dano a esse Alvo também curam você em quantidade igual ao dano causado.',
	),
	spell(
		'Levitate',
		'Levitar',
		96,
		null,
		'Durante a duração, o Alvo flutua até 1 pé no ar se houver solo sólido abaixo dele. Ele ainda pode se mover no ar como se caminhasse. O efeito não se aplica a Objetos fixados nem a Itens de mais de 2 Espaços.',
	),
	spell(
		'Life',
		'Vida',
		96,
		null,
		'Reanime um Alvo morto por dano após o fim do seu último Turno. Ele volta com 1 PV e +1 Fadiga. O feitiço não regenera partes perdidas. Se você mantiver Concentração no feitiço, a reanimação ocorre no início do seu Turno.',
		{
			upcast: 'Cure o Alvo ou os Alvos em d6 PV por ponto de Mana gasto para isso.',
		},
	),
	spell(
		'Light',
		'Luz',
		96,
		'Fogo',
		'O Alvo emite Luz até a distância Próxima durante a duração. Você pode fazer isso criando um ponto luminoso flutuante que segue o Alvo.',
		{
			critical:
				'Seres à sua escolha dentro da Luz no momento da conjuração ficam Cegos (Cd4).',
		},
	),
	spell(
		'Mend',
		'Reparar',
		96,
		null,
		`Objetos afetados na área que não sejam Relíquias são reparados nos seus Turnos durante a duração, se você fornecer materiais no valor de 5 pratas por d8 PV ou 1 Espaço de Itens reparados. O feitiço pode remontar um Item quebrado se suas partes forem mantidas juntas durante a conjuração. Também funciona como o feitiço ${spellTitles.life} somente para Seres Artificiais: reviva com 1 PV e +1 Fadiga os que morreram por dano após o fim do seu último Turno. Com Concentração, a reanimação ocorre no início do seu Turno. Isso não regenera partes perdidas.`,
		{
			upcast: `Ao usar o efeito de ${spellTitles.life} sobre Seres Artificiais, cure d6 PV por ponto de Mana gasto para isso.`,
		},
	),
	spell(
		'Mirage',
		'Miragem',
		96,
		null,
		'Crie um Objeto ou efeito ilusório que caiba na área ou sobre o Alvo durante a duração. A ilusão é intangível e incapaz de causar dano. Você determina sua aparência, movimento e som. Se alguém tomar uma ação para investigá-la, faça um teste de conjuração para determinar o resultado. Você pode mudar qualquer desses aspectos ao manter a Concentração.',
		{ createsObject: true },
	),
	spell(
		'Moon',
		'Lua',
		97,
		'Frio',
		'O Alvo emite Luz Lunar até a distância Próxima durante a duração. Metamorfos ficam Em Chamas (d6) enquanto estiverem iluminados por essa Luz Lunar.',
	),
	spell(
		'Morph',
		'Alterar Aparência',
		97,
		null,
		'Durante a duração, altere ilusoriamente o corpo do Alvo para parecer um Ser do mesmo Tamanho e Tipo, com a mesma configuração de membros e apêndices. Por exemplo, um Humano pode se parecer com um Anão, mas não com um cavalo.',
	),
	spell(
		'Mute',
		'Silenciar',
		97,
		null,
		'Nenhum som emitido pelo Alvo pode ser ouvido durante a duração. O efeito acaba antes se você conjurar este feitiço novamente.',
		{ critical: continualCrit },
	),
	spell(
		'Polymorph',
		'Metamorfose',
		97,
		null,
		'Transforme o Alvo em uma Fera à sua escolha de DV igual ou inferior ao seu nível. Contra Alvos involuntários com DV acima do seu nível, o feitiço falha. O Alvo usa Velocidade, passivos, sentidos, Armadura, imunidades, fraquezas, Ações e habilidades da Fera. Ele mantém os próprios PV e, quando possível, suas próprias Ações e habilidades.',
		{
			duration:
				ordinaryDuration +
				' A Concentração custa 1 Mana nos seus Turnos mesmo para Alvos voluntários.',
		},
	),
	spell(
		'Portal',
		'Portal',
		97,
		null,
		'Abra um portal em uma superfície que caiba na área (mínimo de um quadrado de 5 pés de lado) e um segundo portal de mesmo tamanho em outra superfície a distância Próxima do primeiro. Durante a duração, eles teleportam o que for menor que o portal para um espaço aberto Imediato ao outro portal. Objetos soltos, sem estarem equipados nem presos a uma Estrutura, atravessam sem gasto de Mana. Teleportar um Ser custa 1 Mana e exige sucesso em um teste de conjuração se ele for involuntário.',
	),
	spell(
		'Raise',
		'Erguer Mortos',
		97,
		null,
		'Erga, como Mortos-Vivos sob seu controle, cadáveres na área de Seres que não sejam Artificiais nem Mortos-Vivos e cuja soma de DV seja igual ou inferior ao seu nível. Depois da duração, eles morrem e não podem voltar a ser erguidos por este feitiço. Dê ordens quando mantiver a Concentração. Os Mortos-Vivos usam sua perícia de conjuração para os testes e sua ficha original com estas mudanças: tipo Morto-Vivo, visão no escuro, imunidade a veneno e à condição Enjoado e fraqueza a armas Prateadas.',
	),
	spell(
		'Rust',
		'Enferrujar',
		97,
		'Ácido',
		'Objetos de metal na área que não sejam Relíquias enferrujam durante a duração. A cada Turno em que mantiver Concentração, role d6 para cada Item. Com 1, ele quebra. Se o Item quebrado for maior que Médio, abre-se nele um buraco quadrado de 1 pé de lado e 1 pé de profundidade.',
	),
	spell(
		'Shade',
		'Sombra',
		97,
		null,
		'A escuridão mágica envolve o Alvo até a distância Imediata durante a duração e apaga luzes comuns.',
	),
	spell(
		'Shrink',
		'Encolher',
		97,
		null,
		'O Tamanho do Alvo e seus dados de dano diminuem uma categoria durante a duração.',
		{ critical: minuteCrit },
	),
	spell(
		'Sleep',
		'Sono',
		97,
		null,
		'Se os DV dos Alvos somarem no máximo 1 + seu nível, eles ficam Inconscientes durante a duração. O efeito termina antes para um Alvo se ele sofrer dano ou for sacudido até acordar.',
		{ upcast: levelUpcast },
	),
	spell(
		'Speak',
		'Falar',
		98,
		null,
		'O Alvo pode falar, compreender você e ser compreendido por você. Um Alvo que só ganhou a capacidade de falar com este feitiço perde a fala quando a conjuração acaba e nunca mais pode falar por meio deste feitiço.',
	),
	spell(
		'Sprout',
		'Brotar',
		98,
		'Contusão',
		'Crie plantas que crescem no Alvo, gerando Terreno Difícil até a distância Imediata dele. Como alternativa, faça uma porção de plantas ou fungos de até um quadrado de 5 pés de lado crescer até o ponto ideal de colheita ou coleta.',
		{ critical: 'O Alvo fica Contido.' },
	),
	spell(
		'Tempo',
		'Ritmo',
		98,
		null,
		'Aumente ou reduza o Velocidade do Alvo em 5 pés durante a duração.',
		{
			upcast: 'Ajuste o Velocidade em mais 5 pés por ponto de Mana adicional gasto durante a conjuração.',
			critical: minuteCrit,
		},
	),
	spell(
		'Terraform',
		'Moldar Terreno',
		98,
		'Contusão',
		'Manipule a terra ou pedra solta ao redor do Alvo. Área: transforme o terreno em Terreno Difícil ou em uma Estrutura que caiba na área durante a duração. O feitiço é incapaz de mover terreno que sustente um Objeto. Ser ou Objeto: terra ou pedra Imediata vira Terreno Difícil durante a duração.',
	),
	spell(
		'Truth',
		'Verdade',
		98,
		null,
		'O Alvo fica incapaz de mentir durante a duração.',
		{
			critical:
				'O Alvo é obrigado a responder a qualquer pergunta que lhe fizerem.',
		},
	),
	spell('Ward', 'Proteção', 98, null, 'O Alvo recebe +1 de Armadura.', {
		duration:
			ordinaryDuration +
			' Manter a Concentração custa 1 Mana por Alvo, inclusive Alvos voluntários.',
		upcast: 'Quando o Alvo sofrer dano de um ataque ou conjuração, você pode amplificar este feitiço e tentar um teste de conjuração. Em caso de sucesso, reduza o dano sofrido em 1d6 por ponto de Mana gasto nessa amplificação.',
	}),
	spell(
		'Zap',
		'Eletrocutar',
		98,
		'Choque',
		'O Alvo fica Atordoado durante a duração se puder sofrer dano de choques.',
		{
			critical:
				'O Alvo fica Paralisado durante a duração em lugar de Atordoado.',
		},
	),
];

export const castingRules = [
	'Conjurar é uma Ação. Mantenha as duas mãos abertas ou segure um Foco. Escolha primeiro a Forma de Entrega, que determina os Alvos e o custo. Você pode atingir um Ser se qualquer parte dele estiver dentro da área.',
	'Escolha causar dano ou aplicar o efeito sem custo adicional de Mana, ou ambos por 1 Mana. Para escolher causar dano diretamente, o feitiço precisa ter uma base de dano. O dano descrito no efeito segue as instruções do próprio efeito. Gaste Mana pela Forma de Entrega e amplificações escolhidas. Faça um teste da perícia de conjuração da fonte contra Seres involuntários ou Objetos complexos, como armadilhas.',
	'O dano inicial de um feitiço com base de dano é d6. Ao conjurar, ou ao testar para manter a Concentração no início do seu Turno, você pode amplificar o dano em +1d6 por ponto de Mana gasto para isso. Role o dano uma vez para todos os Alvos. Um crítico de conjuração pode acrescentar ao dano o valor do atributo do teste ou aplicar o benefício de crítico do feitiço. Como em outros testes, ganhar 1 Sorte é uma alternativa. Escolha um único benefício de crítico.',
	'A conjuração é instantânea, e por padrão o efeito só dura a Rodada, salvo se você mantiver Concentração nele. Escolha se vai manter Concentração quando conjurar. A Concentração termina se você a abandonar, se sofrer pelo menos 5 de dano de uma única vez ou se mantiver Concentração em outro efeito.',
	`Quando um Ser involuntário estiver afetado por um feitiço mantido com Concentração, pague 1 Mana e passe em um teste de conjuração a cada Rodada para manter a Concentração. Faça o mesmo na primeira vez em cada Rodada que um Ser involuntário se tornar Alvo. Efeitos instantâneos mantidos com Concentração, como a reanimação de ${spellTitles.life}, acontecem no início do seu Turno.`,
	'Uma duração contínua dispensa Concentração e pode ser encerrada sem Ação. Pela regra geral, ela também acaba se o Ser que causou o efeito morrer.',
	'Nas Formas de Entrega Glifo e Imbuir, escolha dano, efeito ou ambos, pague o custo correspondente e resolva o teste de conjuração ao acionar o feitiço, depois da aplicação inicial.',
	'Um dado regressivo (Cd) é rolado a cada Rodada. Se cair 1, use o dado da categoria imediatamente menor. O resultado 1 em um Cd4 encerra a contagem. Distâncias: Imediata até 5 pés, Próxima de 5 a 30 pés, Distante acima de 30 pés e à vista na Cena.',
];

export const deliveries = [
	{
		id: 'aura',
		name: 'Aura',
		cost: 2,
		description:
			'Raio de 10 pés a partir de você. Afeta os Alvos à sua escolha na área.',
		upcast: '+1 Mana a cada 5 pés adicionais de raio.',
	},
	{
		id: 'cone',
		name: 'Cone',
		cost: 2,
		description: 'Cone de 15 pés à sua frente.',
		upcast: '+2 Mana a cada 5 pés adicionais de comprimento.',
	},
	{
		id: 'cube',
		name: 'Cubo',
		cost: 1,
		description: 'Cubo visível de 5 pés de lado.',
		upcast: '+1 Mana por cubo adicional de 5 pés de lado.',
	},
	{
		id: 'imbue',
		name: 'Imbuir',
		cost: 0,
		description:
			'Escolha uma Arma até distância Distante. Conjure contra os Alvos do ataque dela por 1 Mana por Alvo. Use o teste de ataque como teste de conjuração. Aplique a Armadura ao dano combinado uma única vez.',
	},
	{
		id: 'glyph',
		name: 'Glifo',
		cost: 2,
		description:
			'Crie um glifo de 5 pés em local sem outro glifo a distância Imediata. Quando você decidir, o feitiço é conjurado como um Cubo de 5 pés de lado a partir dele. Em seguida o glifo desaparece.',
	},
	{
		id: 'line',
		name: 'Linha',
		cost: 2,
		description:
			'Linha de 5 pés de largura, 30 de comprimento e 10 de altura.',
		upcast: '+1 Mana a cada 10 pés adicionais de comprimento. Cada 5 pés acrescentados à largura ou à altura dobram o custo.',
	},
	{
		id: 'remote',
		name: 'Remota',
		cost: 0,
		description:
			'Cria um efeito ambiental sobre um Alvo ou dispara contra ele.',
		upcast: '+1 Mana por Alvo adicional.',
	},
	{
		id: 'sphere',
		name: 'Esfera',
		cost: 2,
		description: 'Esfera visível de raio de 5 pés.',
		upcast: '+1 Mana a cada 5 pés adicionais de raio.',
	},
	{
		id: 'touch',
		name: 'Toque',
		cost: 0,
		description: 'Você mesmo ou um Alvo a distância Imediata.',
	},
];

export const trinketRules = [
	'Conjure com as duas mãos livres ou com um Foco em mãos. O Foco da lista de equipamento ocupa uma mão. Os exemplos de Focos arcanos, divinos, ocultos e primais são escolhas de aparência.',
	`${perkTitles.gish} permite usar armas empunhadas como Focos. ${perkTitles.athame} permite usar a adaga designada no ritual. ${perkTitles.cardistry} permite usar um baralho, e ${perkTitles['harmonic-resonance']} permite usar um instrumento musical.`,
];

export const trinketSuggestions = [
	{
		name: 'Arcano',
		options: [
			'Varinha',
			'Chapéu pontudo',
			'Dados poliédricos',
			'Sais de invocação',
			'Orbe de contemplação',
			'Lanterna de luz verde-azulada',
			'Magnetita misteriosa',
			'Dado de vinte faces',
			'Estatuetas carbonizadas',
			'Cubo rúnico',
			'Lótus negro antigo',
			'Feixe de chaves',
			'Faixa de estudioso',
			'Coroa da loucura',
			'Pincel',
			'Caleidoscópio',
			'Ábaco',
			'Cachimbo',
			'Pote de lodo primordial',
			'Leque de penas de coruja',
		],
	},
	{
		name: 'Divino',
		options: [
			'Símbolo sagrado',
			'Contas de oração',
			'Cajado consagrado',
			'Bolsa de especiarias',
			'Ônfalo',
			'Anel élfico antigo',
			'Cálice dourado',
			'Cristal luminoso',
			'Figura sagrada de papel',
			'Lágrima de dragão',
			'Pena sagrada',
			'Vaso de chama do altar',
			'Pedra de local sagrado',
			'Vegetal em água benta',
			'Ponta de lança ensanguentada',
			'Pano embebido em sangue',
			'Olho petrificado de unicórnio',
			'Relógio de sol de mão',
			'Dente de um pacificador',
			'Livro de profecia',
		],
	},
	{
		name: 'Oculto',
		options: [
			'Runa indecifrável',
			'Fragmento de meteoro rosa',
			'Concha de caracol pútrido',
			'Máscara assombrosa',
			'Amuleto triangular com olho',
			'Tomo de pessoas mortas',
			'Cadáver prateado de roedor',
			'Cérebro aberrante em um frasco',
			'Fêmur rachado',
			'Frasco de sangue de demônio',
			'Carretel de arame farpado',
			'Frasco de tinta sanguinolenta',
			'Pequena efígie humanoide',
			'Papel de parede amarelo',
			'Ovo morto de cocatriz',
			'Trapezoedro brilhante',
			'Mão mumificada',
			'Coroa de serpentes',
			'Máscara de pedra inquietante',
			'Pedra angular bizarra',
		],
	},
	{
		name: 'Primal',
		options: [
			'Totem',
			'Bolsa de ossos animais',
			'Cristal primordial',
			'Pedras de marco',
			'Máscara de osso ou madeira',
			'Ramo de visco',
			'Galhadas',
			'Inseto em âmbar',
			'Cadáver de um criptídeo minúsculo',
			'Ábaco de madeira de ent',
			'Pena de roca',
			'Mecha de cabelo que muda de cor',
			'Flauta que ecoa',
			'Nozes de árvore sagrada',
			'Salgueiro dos desejos',
			'Colar de pedras rúnicas',
			'Banana e figos petrificados',
			'Medalhão de lobo',
			'Frasco de água de sereia',
			'Sapato de duende doméstico',
		],
	},
];

export const spellReferences = {
	objectArmor:
		'Armadura de Objetos: 0 para frágeis (tecido, papel, cristal, vidro), 1 para leves (pele, couro, madeira), 2 para médios (osso, cota de malha, pedra, madeira), 3 para metal pesado, 4 para metal denso (+1), 5 para metal titânico (+2) e 6 para metal quase indestrutível (+3). PV por tamanho: Pequeno 1, Médio 4, Grande 16, Enorme 50, Gigante 200, Colossal 1000. Ataques contra Objetos sem estarem equipados acertam automaticamente. Materiais inflamáveis podem ter Fraqueza a fogo e pedra a contusão, por exemplo.',
	difficultTerrain:
		'Terreno Difícil custa 2 pés de Velocidade por pé percorrido e deixa quem o atravessa Vulnerável.',
	silvered:
		'Armas Prateadas ativam a fraqueza de Seres Infernais, Licantropos e Mortos-Vivos. Dano contra uma Fraqueza ignora Armadura e Imunidade e causa um dado de dano a mais.',
};

export const objectSpellRulings = {
	aqua: {
		pt: 'Água cria água doce. O glossário define Objeto pela ausência de senciência. A mesa decide se a água solta conta como um Objeto criado.',
		en: 'Aqua creates fresh water. The glossary defines an Object by lack of sentience. The GM decides whether the water counts as a created Object.',
	},
	sprout: {
		pt: 'Brotar cria plantas que crescem, sem classificá-las como Objetos. A mesa decide se esse crescimento conta como criar um Objeto para Arma instantânea.',
		en: 'Sprout creates growing plants without classing them as Objects. The GM decides whether they count as created Objects for Instant Weapon.',
	},
	terraform: {
		pt: 'Moldar terreno pode formar uma Estrutura ao remodelar terra ou pedra solta. A mesa decide se isso conta como criar um Objeto para Arma instantânea.',
		en: 'Terraform can shape loose earth or stone into a Structure. The GM decides whether this counts as creating an Object for Instant Weapon.',
	},
} as const;

export const castingLimitReference = {
	pt: `${glossary.casting.castMax} indica quanto de Mana se pode gastar numa única conjuração. A mesa pode precisar definir como o limite interage com descontos e pagamentos posteriores, como os de Glifo e Imbuir.`,
	en: 'Max Mana per Spell is the most Mana you can spend on one casting. The GM may need to decide how it interacts with discounts and later payments, such as those for Glyph and Imbue.',
};

export type AlchemyKind =
	| 'Ácido'
	| 'Preparado'
	| 'Explosivo'
	| 'Óleo'
	| 'Veneno'
	| 'Poção'
	| 'Tocha';

export interface AlchemyItem {
	id: string;
	name: string;
	original: string;
	page: number;
	category: 'alchemy';
	kind: AlchemyKind | null;
	price: number;
	slots: number;
	description: string;
	singleUse: boolean;
}

const silver = (amount: number) => 100 * amount;
const gold = (amount: number) => 10_000 * amount;

function alchemical(
	id: string,
	original: string,
	name: string,
	page: number,
	kind: AlchemyKind | null,
	price: number,
	description: string,
	singleUse = true,
): AlchemyItem {
	return {
		id,
		name,
		original,
		page,
		category: 'alchemy',
		kind,
		price,
		slots: 1,
		description,
		singleUse,
	};
}

const candle = 'Emite Luz a distância Imediata por 1 hora.';
const torch = 'Emite Luz a distância Próxima por 1 hora.';
const basicOil =
	'Cubra uma área de 5 pés de lado ou um Alvo Médio ou menor por até 1 semana, a menos que o óleo seja lavado. Enquanto estiver coberto, o Alvo pode ser incendiado, ficando Em Chamas (Cd6, a menos que seja apagado). Outros Seres que toquem as chamas sofrem d6 de dano e ficam Em Chamas (d6) enquanto estiverem em contato. Um frasco cheio alimenta uma lanterna acesa por uma Jornada.';
const oilWeapon =
	'Conserve os usos do óleo básico. Cubra uma Arma e acenda o óleo para ativar o efeito especial. ';
const poison =
	'Afeta quem o ingerir ou for ferido por uma Arma coberta com ele. O Alvo fica Enjoado (dano de Cd4).';
const corrosion =
	'Se o Alvo não for uma Relíquia, destrua um círculo de 1 pé de diâmetro com 1 polegada de profundidade. Se for uma Armadura, reduza a Armadura em 1 e quebre-a caso chegue a 0. Se for uma Arma, diminua seu dado de dano em uma categoria até ser reparada. Se o dado já era d4, a Arma é destruída.';
const controlPotion =
	'Por 1 hora, você pode controlar com Concentração um Ser visível de um tipo indicado abaixo. Escolha o Ser e faça um teste de resistência de Vontade. Em caso de sucesso o Ser fica Enfeitiçado e sob seu controle pela duração. Ele se recusa a seguir ordens que claramente causem dano a si mesmo e se torna Hostil ao final. ';
const polymorphForms =
	'Role dois d6 para formar o d66: o primeiro indica a dezena. 11 sapo, 12 ovelha, 13 galinha, 14 raposa, 15 javali, 16 falcão, 21 cabra, 22 rato, 23 texugo, 24 polvo, 25 coelho, 26 coruja, 31 camelo, 32 cavalo, 33 lhama, 34 gato, 35 crocodilo, 36 vaca, 41 alce, 42 uapiti, 43 aranha gigante, 44 víbora, 45 lobo, 46 símio, 51 golfinho, 52 pombo, 53 tigre, 54 leão, 55 touro, 56 tubarão, 61 águia, 62 urso, 63 elefante, 64 caranguejo, 65 enguia elétrica, 66 tiranossauro.';

export const alchemyItemUse: Record<AlchemyKind, string> = {
	Ácido: 'Substância corrosiva.',
	Preparado:
		'Substância de uso geral. Siga a descrição do Item para aplicar seu efeito.',
	Explosivo:
		'Bomba ou substância combustível. Siga a descrição do Item para aplicar seu efeito.',
	Óleo: 'Cubra uma Arma, até 5 munições, um quadrado de 5 pés de lado ou um Ser de tamanho Pequeno a Grande. A camada dura 1 Jornada ou até outro óleo ser aplicado, salvo a duração específica do Item.',
	Veneno: 'Afeta quem for exposto de uma das formas indicadas no Item. Uma Arma permanece coberta até acertar um ataque ou até passar 1 Jornada, o que ocorrer primeiro.',
	Poção: 'Um preparado com efeito mágico quando consumido. Use a forma de consumo indicada na descrição.',
	Tocha: 'Por padrão emite Luz a distância Próxima por 1 hora. A descrição do Item pode mudar esses parâmetros.',
};

export const alchemyUseRules = [
	'Um item alquímico ocupa 1 espaço e é de uso único, salvo indicação específica. Para atacar, trate-o como arma improvisada com a propriedade Arremessável. Você pode usar Ofício para o teste de ataque. Use o perfil de uma arma comparável e siga o dano e o efeito específicos do item. Armas improvisadas quebram se você rolar 1 no dado de dano. Ao arremessar o item, o recipiente quebra. Arremessável permite alcançar alvos Próximos, ou Distantes com Desvantagem. Você pode sacar o item do inventário como parte do ataque e usar essa propriedade mesmo sem treinamento.',
];

export const alchemyRules = [
	...alchemyUseRules,
	'Normalmente, fabricar custa materiais no valor de pelo menos metade do valor do Item e exige ferramentas ou ambiente adequado. Valor que você pode fabricar por Jornada, pela dificuldade de Ofício: 18–17: 1 prata, 16–15: 20 pratas, 14–13: 50 pratas, 12–11: 2 ouros e 50 pratas, 10–9: 5 ouros, 8–7: 7 ouros e 50 pratas, 6: 10 ouros. Você pode repartir o trabalho em Jornadas que não precisam ser consecutivas ou fazer vários Itens na mesma Jornada até o limite total de valor.',
	`Alquimia de nível 1 ensina 4 fórmulas diferentes com valor de até 50 pratas cada. Para fabricar uma fórmula conhecida, bastam 5 pratas de materiais e ferramentas de alquimia equipadas. ${classFeatureTitles.catalyze} permite fabricar Itens alquímicos com a Ação Usar. Fabricar com uma Ação não conta como gastar uma Jornada na atividade.`,
];

export const alchemyItems: AlchemyItem[] = [
	alchemical(
		'acid-basic',
		'Acid, Basic',
		'Ácido básico',
		83,
		'Ácido',
		silver(50),
		'O Alvo atingido sofre d6 de dano e fica Em Chamas (Cd4).',
	),
	alchemical(
		'acid-defoliator',
		'Acid, Defoliator',
		'Ácido desfolhante',
		83,
		'Ácido',
		silver(50),
		'O Alvo atingido sofre d6 de dano. Se for de madeira ou plantas, também fica Em Chamas (Cd6). Se o Alvo for um ponto, todas as plantas naturais a distância Imediata dele morrem de imediato. ' +
			corrosion,
	),
	alchemical(
		'acid-green-slime',
		'Acid, Green Slime',
		'Ácido de lodo verde',
		83,
		'Ácido',
		gold(5),
		'Contém um lodo verde: Primordial (Lodo) Médio, 2 DV (9 PV), Velocidade 0 pés (Aderência), linha de frente, Moral 12, 1 encontrado, visão às cegas (enxerga mesmo sob a condição Cego), Armadura 0, Imune a ácido e veneno, Fraco a frio e fogo e imune a Cego, Fadiga, Caído e Enjoado. Amorfo: pode entrar em espaço ocupado de apenas 1 polegada sem se espremer. Consumir (Fortitude): Seres em seu espaço ficam Em Chamas (2d8). Se morrerem assim, dissolvem-se e viram outro lodo verde. Doença Viva: luz solar, efeitos que encerram Enjoado e efeitos que matam bactérias matam o lodo.',
	),
	alchemical(
		'acid-oxidizing',
		'Acid, Oxidizing',
		'Ácido oxidante',
		83,
		'Ácido',
		silver(50),
		'O Alvo atingido sofre d6 de dano. Se for de metal, também fica Em Chamas (Cd6). ' +
			corrosion,
	),
	alchemical(
		'adhesive',
		'Adhesive',
		'Adesivo',
		83,
		'Preparado',
		silver(50),
		'Aplique a um Objeto de até 10 libras que esteja solto, sem estar equipado ou preso a uma Estrutura. O adesivo prende esse Objeto a algo que pese pelo menos 10 libras.',
	),
	alchemical(
		'alchemists-fire',
		"Alchemist's fire",
		'Fogo alquímico',
		83,
		'Explosivo',
		silver(50),
		'O líquido inflamável acende ao entrar em contato com oxigênio. O Alvo atingido sofre d6 de dano e fica Em Chamas (Cd4).',
	),
	alchemical(
		'alkahest',
		'Alkahest',
		'Alcaeste',
		83,
		'Preparado',
		silver(50),
		'Derrame sobre ou dentro de um Item alquímico. Em 1 minuto, ele volta a ser seus materiais brutos.',
	),
	alchemical(
		'antitoxin',
		'Antitoxin',
		'Antitoxina',
		83,
		'Preparado',
		silver(50),
		'O consumo encerra a condição Enjoado.',
	),
	alchemical(
		'candle-basic',
		'Candle, Basic',
		'Vela alquímica básica',
		83,
		'Tocha',
		1,
		candle,
	),
	alchemical(
		'candle-calming',
		'Candle, Calming',
		'Vela calmante',
		83,
		'Tocha',
		gold(2) + silver(50),
		candle +
			' Um aroma fresco preenche a área iluminada. Seres na Luz têm Vantagem em testes de resistência contra Em Fúria ou Amedrontado.',
	),
	alchemical(
		'candle-insectbane',
		'Candle, Insectbane',
		'Vela repelente',
		84,
		'Tocha',
		silver(1),
		candle +
			' Insetos agem como se estivessem Amedrontados enquanto estiverem na Luz.',
	),
	alchemical(
		'candle-restful',
		'Candle, Restful',
		'Vela repousante',
		84,
		'Tocha',
		gold(2) + silver(50),
		candle +
			' Um aroma acolhedor se espalha até distância Próxima. Uma vez por Jornada, um Ser que fizer uma Pausa nessa área ganha Vantagem em seu próximo Teste de resistência de Vontade nessa Jornada.',
	),
	alchemical(
		'clearbreath',
		'Clearbreath',
		'Respiração Limpa',
		84,
		'Poção',
		silver(50),
		'Quem inalar este preparado tem Vantagem em testes de resistência contra odores nocivos e gases por 1 hora.',
	),
	alchemical(
		'darksight-powder',
		'Darksight Powder',
		'Pó da Visão no Escuro',
		84,
		'Preparado',
		silver(50),
		'Brilha para quem usa Visão no Escuro a distância Imediata. É invisível à visão normal e além dessa distância. Um frasco contém pó suficiente para escrever cerca de 10 palavras.',
	),
	alchemical(
		'dwarfblind-stone',
		'Dwarfblind Stone',
		'Pedra Ofuscante',
		85,
		'Explosivo',
		gold(2),
		'Um Alvo atingido que tenha Visão no Escuro fica Cego (Cd6).',
	),
	alchemical(
		'frigid-azote',
		'Frigid Azote',
		'Azoto Frígido',
		85,
		'Explosivo',
		silver(50),
		'O Alvo atingido sofre d6 de dano e seu Velocidade cai à metade até o fim do próximo Turno dele.',
	),
	alchemical(
		'gravebane',
		'Gravebane',
		'Fumaça Antimortos',
		85,
		'Preparado',
		gold(2),
		'Encha a área de fumaça até distância Próxima por 1 minuto ou até que vento forte a disperse. Mortos-Vivos na fumaça ficam Atordoados, ignorando imunidades.',
	),
	alchemical(
		'holy-water',
		'Holy Water',
		'Água benta',
		85,
		'Preparado',
		silver(50),
		'Mortos-Vivos e Seres Infernais atingidos sofrem d6 de dano e ficam Em Chamas (Cd4).',
	),
	alchemical(
		'homunculus-soup',
		'Homunculus Soup',
		'Sopa de Homúnculo',
		85,
		'Preparado',
		gold(7) + silver(50),
		'Crie um homúnculo sob o controle do alquimista. Ele usa a perícia Ofício do alquimista em todos os testes. Se outro for criado do sangue do mesmo alquimista, o mais antigo morre. Perfil: Artificial Pequeno, 1 DV (1 PV), Velocidade 10 pés e Voo 40 pés, linha intermediária, Moral 3, 1 encontrado, Visão no Escuro e Ecolocalização, Armadura 0, Imune a veneno, Enfeitiçado e Enjoado. Mordida (ataque corpo a corpo): 1 (d3), e uma vez por dia exige Fortitude para evitar Enjoado (Cd6 Rodadas, Inconsciente até sofrer dano). Cuspir Ácido (ataque à distância, Próxima): 2 (d4) e Em Chamas (Cd4).',
	),
	alchemical(
		'ice-skin',
		'Ice Skin',
		'Pele de Gelo',
		85,
		'Preparado',
		silver(50),
		'Uma dose cobre um Ser Médio ou menor por 1 Jornada. Nesse período, protege-o de Frio Intenso.',
	),
	alchemical(
		'insect-repellent',
		'Insect Repellent',
		'Repelente de insetos',
		85,
		'Preparado',
		silver(50),
		'Cubra um Ser Médio ou menor por 1 Jornada. Durante esse tempo, insetos até distância Próxima dele agem como se estivessem Amedrontados.',
	),
	alchemical(
		'instant-rope',
		'Instant Rope',
		'Corda instantânea',
		85,
		'Preparado',
		gold(2),
		'Ao derramar, o líquido do frasco vira uma corda de 50 pés por 1 minuto e depois se desfaz em pó.',
	),
	alchemical(
		'instant-wall',
		'Instant Wall',
		'Parede instantânea',
		85,
		'Preparado',
		gold(5),
		'Crie uma parede de 10 pés de comprimento e altura e 1 pé de espessura na orientação que escolher. Ela tem 20 PV e Armadura 2. Vira pó após 1 minuto ou ao ser destruída.',
	),
	alchemical(
		'levin-shell',
		'Levin Shell',
		'Cápsula elétrica',
		85,
		'Explosivo',
		silver(50),
		'A massa elétrica solta faíscas ao contato com oxigênio. O Alvo atingido sofre d6 de dano e demais Seres a distância Imediata sofrem metade. Cada Ser que sofrer esse dano fica Atordoado até o fim do próprio próximo Turno.',
	),
	alchemical(
		'longbreath',
		'Longbreath',
		'Fôlego Longo',
		85,
		'Poção',
		silver(50),
		'Por 1 hora após inalar o conteúdo do frasco, o Ser pode prender a respiração indefinidamente enquanto não estiver Incapacitado.',
	),
	alchemical(
		'oil-basic',
		'Oil, Basic',
		'Óleo básico',
		85,
		'Óleo',
		silver(10),
		basicOil,
	),
	alchemical(
		'oil-anointing',
		'Oil, Anointing',
		'Óleo de unção',
		85,
		'Óleo',
		silver(50),
		oilWeapon +
			'A Arma conta como Prateada. ' +
			spellReferences.silvered +
			' ' +
			basicOil,
	),
	alchemical(
		'oil-bladefire',
		'Oil, Bladefire',
		'Óleo de lâmina flamejante',
		85,
		'Óleo',
		silver(50),
		oilWeapon +
			'A Arma emite Luz até distância Próxima e seus ataques deixam o Alvo Em Chamas (Cd4). ' +
			basicOil,
	),
	alchemical(
		'oil-bloodletter',
		'Oil, Bloodletter',
		'Óleo sangrador',
		86,
		'Óleo',
		gold(5),
		oilWeapon +
			'Ao acertar um Ser com metade dos PV ou menos, os dados de dano podem explodir com 1. O Ser sangra profusamente por uma Jornada, concedendo Vantagem em testes de Sobrevivência para rastreá-lo nesse período. ' +
			basicOil,
	),
	alchemical(
		'oil-crones-ire',
		"Oil, Crone's Ire",
		'Óleo da Ira da Bruxa',
		86,
		'Óleo',
		gold(5),
		oilWeapon +
			'Os dados de dano podem explodir com 1 contra um Alvo capaz de conjurar. Se o Alvo estiver mantendo a Concentração e algum dado explodir, ele perde a Concentração. ' +
			basicOil,
	),
	alchemical(
		'oil-ghostflame',
		'Oil, Ghostflame',
		'Óleo de chama espectral',
		86,
		'Óleo',
		gold(5),
		oilWeapon +
			'Seus ataques podem acertar Seres incorpóreos, como fantasmas. ' +
			basicOil,
	),
	alchemical(
		'oil-wyrmwound',
		'Oil, Wyrmwound',
		'Óleo fere-dragão',
		86,
		'Óleo',
		gold(5),
		oilWeapon +
			'Contra Seres com escamas, os dados de dano podem explodir e o dano ignora 2 de Armadura. ' +
			basicOil,
	),
	alchemical(
		'perfume',
		'Perfume (vial)',
		'Perfume (frasco)',
		86,
		'Preparado',
		silver(50),
		'Frasco de líquido em spray com aroma agradável.',
	),
	alchemical(
		'poison-basic',
		'Poison, Basic',
		'Veneno básico',
		86,
		'Veneno',
		silver(20),
		poison,
	),
	alchemical(
		'poison-deadly-nightshade',
		'Poison, Deadly Nightshade',
		'Veneno de beladona',
		86,
		'Veneno',
		gold(2),
		poison + ' Se o Alvo tiver a maldição da Licantropia, remova-a.',
	),
	alchemical(
		'poison-truth-serum',
		'Poison, Truth Serum',
		'Soro da verdade',
		86,
		'Veneno',
		gold(2),
		'O Alvo que o ingerir fica Enjoado (Cd8, incapaz de mentir de propósito).',
	),
	alchemical(
		'potion-anger-i',
		'Potion, Anger I',
		'Poção de Fúria I',
		86,
		'Poção',
		gold(2) + silver(50),
		'Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do dado regressivo (Cd4).',
	),
	alchemical(
		'potion-anger-ii',
		'Potion, Anger II',
		'Poção de Fúria II',
		86,
		'Poção',
		gold(25),
		'Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do dado regressivo (Cd6).',
	),
	alchemical(
		'potion-anger-iii',
		'Potion, Anger III',
		'Poção de Fúria III',
		86,
		'Poção',
		gold(250),
		'Quem a beber fica Em Fúria por um número de Rodadas igual à rolagem do dado regressivo (Cd8).',
	),
	alchemical(
		'potion-clairaudience',
		'Potion, Clairaudience',
		'Poção de Clariaudiência',
		86,
		'Poção',
		gold(50),
		'Por 1 hora, ouça o que Seres à sua escolha até distância Distante ouvem. Pedra densa e metal obstruem esse sentido.',
	),
	alchemical(
		'potion-clairvoyance',
		'Potion, Clairvoyance',
		'Poção de Clarividência',
		86,
		'Poção',
		gold(125),
		'Por 1 hora, veja o que outro Ser à sua escolha até distância Distante vê. Pedra densa e metal obstruem esse sentido.',
	),
	alchemical(
		'potion-control-beast',
		'Potion, Control Beast',
		'Poção de Controle de Fera',
		86,
		'Poção',
		gold(25),
		controlPotion + 'Tipo: Fera.',
	),
	alchemical(
		'potion-control-person',
		'Potion, Control Person',
		'Poção de Controle de Pessoa',
		86,
		'Poção',
		gold(250),
		controlPotion + 'Alvos: Anões, Elfos, Humanos e Goblins.',
	),
	alchemical(
		'potion-control-monster',
		'Potion, Control Monster',
		'Poção de Controle de Monstro',
		86,
		'Poção',
		gold(1250),
		controlPotion + 'Alvos: Dragões, Plantas, Gigantes e Mortos-Vivos.',
	),
	alchemical(
		'potion-esp',
		'Potion, ESP',
		'Poção de Percepção Extrassensorial',
		87,
		'Poção',
		gold(250),
		'Por 1 hora, ganhe Telepatia até distância Distante. Esse sentido permite enxergar qualquer Ser capaz de pensar, exige Concentração e é obstruído por pedra densa e metal. A Concentração termina se você a abandonar, sofrer pelo menos 5 de dano de uma vez ou manter Concentração em outro efeito.',
	),
	alchemical(
		'potion-diminution',
		'Potion, Diminution',
		'Poção de Diminuição',
		87,
		'Poção',
		gold(25),
		'Por 1 hora, seu Tamanho se torna Pequeno e seus dados de dano diminuem uma categoria (mínimo d4).',
	),
	alchemical(
		'potion-flying',
		'Potion, Flying',
		'Poção de Voo',
		87,
		'Poção',
		gold(1250),
		'Por 1 hora, ganhe Velocidade de Voo de 120 pés.',
	),
	alchemical(
		'potion-freedom',
		'Potion, Freedom',
		'Poção de Liberdade',
		87,
		'Poção',
		gold(250),
		'Por 1 hora, ganhe Imunidade a Contido e Paralisado.',
	),
	alchemical(
		'potion-gaseous-form',
		'Potion, Gaseous Form',
		'Poção de Forma Gasosa',
		87,
		'Poção',
		gold(250),
		'Por 1 hora, seu corpo vira uma nuvem de gás. Você derruba de imediato tudo o que tem equipado e fica impossibilitado de equipar Itens. Você pode se mover infiltrando-se em espaços minúsculos. Você fica impossibilitado de atacar ou conjurar e imune a todo dano de ataques que não sejam feitos com Relíquias.',
	),
	alchemical(
		'potion-giant-strength',
		'Potion, Giant Strength',
		'Poção de Força de Gigante',
		87,
		'Poção',
		gold(250),
		'Por 1 hora, seus ataques causam um dado de dano adicional e você trata rochedos como armas brancas com a propriedade Arremessável (3d6 de dano). Um Ser pode se beneficiar de até uma dessas poções por vez.',
	),
	alchemical(
		'potion-growth',
		'Potion, Growth',
		'Poção de Crescimento',
		87,
		'Poção',
		gold(175),
		'Por 1 hora, seu Tamanho aumenta uma categoria e seus ataques causam um dado de dano adicional. Um Ser pode se beneficiar de até uma dessas poções por vez.',
	),
	alchemical(
		'potion-healing-i',
		'Potion, Healing I',
		'Poção de Cura I',
		87,
		'Poção',
		gold(2) + silver(50),
		'Recupere d6 + 1 PV ao beber.',
	),
	alchemical(
		'potion-healing-ii',
		'Potion, Healing II',
		'Poção de Cura II',
		87,
		'Poção',
		gold(25),
		'Recupere 2d6 + 2 PV ao beber.',
	),
	alchemical(
		'potion-healing-iii',
		'Potion, Healing III',
		'Poção de Cura III',
		87,
		'Poção',
		gold(250),
		'Recupere 3d6 + 3 PV ao beber.',
	),
	alchemical(
		'potion-invisibility',
		'Potion, Invisibility',
		'Poção de Invisibilidade',
		87,
		'Poção',
		gold(50),
		'Você e tudo o que estiver vestindo ou carregando ficam Invisíveis por 1 hora. A invisibilidade acaba antes se você tentar ferir outro Ser.',
	),
	alchemical(
		'potion-invulnerability-i',
		'Potion, Invulnerability I',
		'Poção de Invulnerabilidade I',
		87,
		'Poção',
		gold(20),
		'Por 1 minuto, ganhe +1 de Armadura e em testes de resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.',
	),
	alchemical(
		'potion-invulnerability-ii',
		'Potion, Invulnerability II',
		'Poção de Invulnerabilidade II',
		87,
		'Poção',
		gold(500),
		'Por 1 minuto, ganhe +2 de Armadura e em testes de resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.',
	),
	alchemical(
		'potion-invulnerability-iii',
		'Potion, Invulnerability III',
		'Poção de Invulnerabilidade III',
		87,
		'Poção',
		gold(12_500),
		'Por 1 minuto, ganhe +3 de Armadura e em testes de resistência. Depois disso, não pode se beneficiar de outra Poção de Invulnerabilidade por 1 dia.',
	),
	alchemical(
		'potion-levitation',
		'Potion, Levitation',
		'Poção de Levitação',
		87,
		'Poção',
		gold(40),
		'Por 1 hora, mova-se verticalmente no ar como em Voo. É preciso ganhar impulso para mover-se na horizontal.',
	),
	alchemical(
		'potion-mana-i',
		'Potion, Mana I',
		'Poção de Mana I',
		87,
		'Poção',
		gold(7) + silver(50),
		'Recupere d6 + 1 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.',
	),
	alchemical(
		'potion-mana-ii',
		'Potion, Mana II',
		'Poção de Mana II',
		87,
		'Poção',
		gold(15),
		'Recupere 2d6 + 2 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.',
	),
	alchemical(
		'potion-mana-iii',
		'Potion, Mana III',
		'Poção de Mana III',
		87,
		'Poção',
		gold(50),
		'Recupere 3d6 + 3 Mana ao beber. Após recuperar Mana por uma dessas poções, recupere Mana com um Descanso antes de recuperar Mana assim novamente.',
	),
	alchemical(
		'potion-polymorph',
		'Potion, Polymorph',
		'Poção de Metamorfose',
		88,
		'Poção',
		gold(70),
		'Por 1 hora, transforme-se conforme Metamorfose. Use Velocidade, passivos, sentidos, Armadura, imunidades, fraquezas, Ações e habilidades da Fera. Mantenha seus PV e, quando possível, suas Ações e habilidades. Se você não souber que está bebendo a poção ou se não escolher uma forma, determine-a aleatoriamente. ' +
			polymorphForms,
	),
	alchemical(
		'potion-regeneration-i',
		'Potion, Regeneration I',
		'Poção de Regeneração I',
		88,
		'Poção',
		gold(5),
		'Quem consumir a poção recupera PV em quantidade igual à rolagem de um dado regressivo Cd4.',
	),
	alchemical(
		'potion-regeneration-ii',
		'Potion, Regeneration II',
		'Poção de Regeneração II',
		88,
		'Poção',
		gold(10),
		'Quem consumir a poção recupera PV em quantidade igual à rolagem de um dado regressivo Cd6.',
	),
	alchemical(
		'potion-regeneration-iii',
		'Potion, Regeneration III',
		'Poção de Regeneração III',
		88,
		'Poção',
		gold(100),
		'Quem consumir a poção recupera PV em quantidade igual à rolagem de um dado regressivo Cd8.',
	),
	alchemical(
		'potion-cold-resistance',
		'Potion, Cold Resistance',
		'Poção de Resistência a Frio',
		88,
		'Poção',
		gold(25),
		'Por 1 hora, você fica protegido contra o Frio Extremo, seus testes de resistência contra ataques e magia de frio recebem +2 e você reduz dano de frio recebido em 1 por dado de dano.',
	),
	alchemical(
		'potion-fire-resistance',
		'Potion, Fire Resistance',
		'Poção de Resistência a Fogo',
		88,
		'Poção',
		gold(25),
		'Por 1 hora, você fica protegido contra o Calor Sufocante, seus testes de resistência contra ataques e magia de fogo recebem +2 e você reduz dano de fogo recebido em 1 por dado de dano.',
	),
	alchemical(
		'potion-shock-resistance',
		'Potion, Shock Resistance',
		'Poção de Resistência a Choque',
		88,
		'Poção',
		gold(25),
		'Por 1 hora, seus testes de resistência contra Atordoado, Paralisado, ataques e magia de choque recebem +2. Reduza dano de choque recebido em 1 por dado de dano.',
	),
	alchemical(
		'potion-speed-i',
		'Potion, Speed I',
		'Poção de Velocidade I',
		88,
		'Poção',
		gold(2) + silver(50),
		'Por 1 hora, seu Velocidade aumenta em 5 pés.',
	),
	alchemical(
		'potion-speed-ii',
		'Potion, Speed II',
		'Poção de Velocidade II',
		88,
		'Poção',
		gold(7) + silver(50),
		'Por 1 hora, seu Velocidade aumenta em 10 pés.',
	),
	alchemical(
		'potion-speed-iii',
		'Potion, Speed III',
		'Poção de Velocidade III',
		88,
		'Poção',
		gold(25),
		'Por 1 hora, seu Velocidade aumenta em 15 pés.',
	),
	alchemical(
		'shriek-paste',
		'Shriek Paste',
		'Pasta estridente',
		88,
		'Preparado',
		silver(50),
		'Cubra uma área de 5 pés de lado ou um Ser Médio ou menor por até 1 semana. Ao receber Luz até distância Próxima, a pasta se cristaliza rapidamente e solta um grito audível até 300 pés por 1 minuto. Se a luz sair do alcance, o grito cessa no fim do Turno. Depois, a pasta fica inerte.',
	),
	alchemical(
		'smelling-salts',
		'Smelling Salts',
		'Sais aromáticos',
		88,
		'Preparado',
		silver(5),
		'Passe o líquido de cheiro forte sob o nariz de um Ser. Se estiver Inconsciente por sono, ele acorda de imediato.',
	),
	alchemical(
		'smoke-stick',
		'Smokestick',
		'Bastão de fumaça',
		88,
		'Preparado',
		silver(10),
		'Produz por Cd6 uma coluna de fumaça opaca de 10 pés de largura, visível a até 1 milha ao ar livre. Se arremessado em ambiente fechado, preenche uma esfera de até 60 pés.',
	),
	alchemical(
		'soap',
		'Soap',
		'Sabonete',
		88,
		'Preparado',
		2,
		'Barra perfumada de gordura e óleo para banho.',
	),
	alchemical(
		'splash-catalyst',
		'Splash Catalyst',
		'Catalisador de salpicos',
		89,
		'Explosivo',
		gold(2) + silver(50),
		'Combine com outro Item alquímico usado em ataques para aumentar sua volatilidade. Se aquele Item afetaria um único Ser, você pode escolher um ponto no mesmo alcance. Se passar no teste, todos os Seres a distância Imediata do ponto sofrem o efeito do Item como se tivessem sido atingidos por ele.',
	),
	alchemical(
		'sunrod',
		'Sunrod',
		'Bastão solar',
		89,
		'Tocha',
		silver(50),
		'Ao golpear a haste de ferro com ponta de ouro, ela emite Luz até distância Próxima por uma Jornada. A Luz a distância Imediata conta como luz solar.',
	),
	alchemical(
		'tanglefoot-bag',
		'Tanglefoot Bag',
		'Bolsa de Piche',
		89,
		'Explosivo',
		silver(50),
		'A bolsa de piche preto pegajoso estoura com o impacto. O Alvo atingido fica Contido (Cd4 Rodadas). Sem efeito debaixo d’água.',
	),
	alchemical(
		'thunderstone',
		'Thunderstone',
		'Pedra do trovão',
		89,
		'Explosivo',
		silver(50),
		'Arremesse contra um Ser ou um ponto para causar um estrondo ensurdecedor. Quem estiver a distância Próxima do Alvo não consegue ouvir até o fim do próprio próximo Turno.',
	),
	alchemical(
		'toothpaste',
		'Toothpaste',
		'Pasta de dente',
		84,
		null,
		silver(5),
		'O valor é de 5 pratas por unidade e se aplicam as regras gerais dos Itens alquímicos.',
	),
	alchemical(
		'torch-basic',
		'Torch, Basic',
		'Tocha básica',
		83,
		'Tocha',
		silver(1),
		torch,
	),
	alchemical(
		'torch-frigidflame',
		'Torch, Frigidflame',
		'Tocha de chama fria',
		89,
		'Tocha',
		gold(2),
		'Enquanto queimar, emite luz lunar e conta como fonte de gelo em lugar de fogo. ' +
			torch,
	),
	alchemical(
		'torch-repel-beast',
		'Torch, Repel Beast',
		'Tocha de repelir fera',
		89,
		'Tocha',
		gold(2),
		'A chama carmesim inquieta Feras. Enquanto queimar, Feras na Luz ficam Amedrontadas até sofrerem dano. Depois disso, uma Fera não pode ficar Amedrontada desse modo por 1 dia. ' +
			torch,
	),
	alchemical(
		'torch-sentry',
		'Torch, Sentry',
		'Tocha sentinela',
		89,
		'Tocha',
		gold(5),
		'Enquanto queimar, todos os efeitos que causam Invisibilidade ficam suspensos dentro de sua Luz. ' +
			torch,
	),
	alchemical(
		'tindertwig',
		'Torch, Tindertwig',
		'Graveto de ignição',
		89,
		'Tocha',
		silver(50),
		'O graveto de madeira acende ao ser riscado em uma superfície áspera e emite Luz até distância Próxima. Não se consome com o tempo e pode ser reutilizado com a frequência e por quanto tempo desejar.',
		false,
	),
];

export const formulaMaxPrice = silver(50);
export const eligibleFormulas = alchemyItems.filter(
	({ price }) => price <= formulaMaxPrice,
);
