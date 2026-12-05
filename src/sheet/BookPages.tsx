import { useT } from './language'

export function BookPages({ pages }: { pages: readonly number[] }) {
  const t = useT()
  return pages.length > 0 && <small className="quiet reference-source">
    {pages.length === 1 ? t('pág.', 'p.') : t('págs.', 'pp.')} {pages.join(', ')}
  </small>
}
