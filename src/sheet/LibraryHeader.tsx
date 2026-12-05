import type { ReactNode } from 'react'
import { titleCase } from '../catalog/editorial-names'

export function LibraryHeader({ title, icon, children }: { title: string; icon: ReactNode; children?: ReactNode }) {
  return <header className="library-header">
    <div className="library-heading">
      <span className="library-mark" aria-hidden="true">{icon}</span>
      <h1>{titleCase(title)}</h1>
    </div>
    {children}
  </header>
}
