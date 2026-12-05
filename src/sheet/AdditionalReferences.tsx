import type { Ancestry } from '../catalog/people'
import { englishPeopleText } from '../catalog/people-en'
import { describeAncestry } from '../catalog/people-help'
import { englishTypes } from '../catalog/locale'
import type { CharacterGender } from '../domain/choices'
import { BookPages } from './BookPages'
import { displayName, useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

export function AncestryReference({ entry, gender }: { entry: Ancestry; gender?: CharacterGender }) {
  const language = useLanguage()
  const english = language === 'en'
  const t = useT()
  return <article className="reference-entry">
    <p>{describeAncestry(entry.id, gender, english)}</p>
    <dl className="reference-facts">
      <div><dt>{t('Tipo', 'Type')}</dt><dd>{t(entry.type, englishTypes[entry.type])}</dd></div>
      <div><dt>{t('Tamanho', 'Size')}</dt><dd>{t(entry.size, englishTypes[entry.size])}</dd></div>
    </dl>
    <section>
      <h3>{t('Traços ancestrais', 'Ancestry traits')}</h3>
      <dl className="reference-abilities">{entry.features.map((feature) => <div key={feature.id}>
        <dt>{displayName(language, feature)}</dt>
        <dd><MechanicalText text={english ? feature.englishText ?? englishPeopleText[`${feature.page}:${feature.original}`] : feature.text} /></dd>
      </div>)}</dl>
    </section>
    <BookPages pages={[entry.page]} />
  </article>
}
