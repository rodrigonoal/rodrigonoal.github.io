import { Info } from 'lucide-react'
import { LibraryHeader } from './LibraryHeader'
import { useT } from './language'

export function About({ title }: { title: string }) {
  const t = useT()
  return <main className="library-page" id="sobre" tabIndex={-1}>
    <LibraryHeader title={title} icon={<Info size={23} />} />
    <div className="about-copy">
      <p>{t('Vagabond é um RPG de mesa de fantasia pulp criado por', 'Vagabond is a pulp fantasy tabletop RPG by')}{' '}
        <strong>Taron “Indestructoboy” Pounds</strong>.{' '}
        {t('É feito pra viver aventuras perigosas, explorar masmorras e encarar vilões em combates rápidos.',
          'It’s built for dangerous adventures, dungeon exploration, and fast fights against villains.')}
      </p>
      <section aria-labelledby="sobre-como-jogar">
        <h2 id="sobre-como-jogar">{t('Como se joga?', 'How do you play?')}</h2>
        <p>{t('Simples pra cacete. Quando há risco e o resultado é incerto, role 1d20 e iguale ou supere a dificuldade da ficha. Vantagem soma 1d6 e Desvantagem subtrai 1d6. Um 20 natural é um crítico e pode render dano extra, Sorte ou uma ação ao se defender. Gaste Sorte pra ganhar Vantagem ou rolar de novo um dado seu ainda não resolvido.',
          'Simple as hell. When the stakes are real and the outcome is uncertain, roll 1d20 and meet or beat the Difficulty on your sheet. Favor adds 1d6 and Hinder subtracts 1d6. A natural 20 is a Crit and can earn extra damage, Luck, or an Action on a successful Save. Spend Luck for Favor or to reroll one of your unresolved dice.')}</p>
        <p>{t('Os jogadores rolam pra atacar e pra se defender, então o turno do mestre flui rápido. Os heróis compartilham um turno e podem combinar a ação e o movimento de cada um.',
          'Players roll both to attack and to defend, so the GM’s turn moves quickly. The heroes share a turn and can coordinate their Actions and Moves.')}</p>
      </section>
      <section aria-labelledby="sobre-magia-livre">
        <h2 id="sobre-magia-livre">{t('Magia livre', 'Flexible magic')}</h2>
        <p>{t('Minha parte favorita. O mesmo feitiço pode sair por toque, à distância, em cone, por uma arma ou por um glifo. Com Mana, dá pra ampliar o alcance, o dano ou o efeito, conforme o feitiço.',
          'My favorite part. The same spell can be delivered by touch, at a distance, in a cone, through a weapon, or from a glyph. Spend Mana to increase its range, damage, or effect, depending on the spell.')}</p>
        <p>{t('Já no nível 1 dá pra improvisar uma adaga de gelo, mandar uma cadeira voadora atacar ou, com o talento certo, reanimar um inimigo como zumbi explosivo. Algumas conjurações básicas custam zero Mana. Guarde a reserva pra hora de tentar algo mais absurdo.',
          'Even at level 1, you can improvise an ice dagger, send a flying chair into battle, or, with the right perk, raise an enemy as an exploding zombie. Some basic casts cost zero Mana. Save your pool for the moment you want to try something ridiculous.')}</p>
      </section>
      <div className="about-footer">
        <p>{t('Esse é o espírito de Vagabond. Use o cenário e o que seu herói sabe fazer. Às vezes a melhor jogada é conversar, contornar um inimigo ou ter uma ideia que resolve a cena antes de pegar os dados.',
          'That’s the spirit of Vagabond. Use the scene and what your hero knows how to do. Sometimes the best move is to talk, get around an enemy, or come up with an idea that solves the scene before you reach for the dice.')}</p>
        <a href="https://landoftheblind.myshopify.com/">{t('Livro oficial na Land of the Blind', 'Official rulebook at Land of the Blind')}</a>
        <p className="quiet">{t('Edição consultada pela ficha', 'Ruleset used by this sheet')} · Core Rulebook v3 Alpha 4</p>
      </div>
    </div>
  </main>
}
