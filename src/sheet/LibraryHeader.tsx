import type { ReactNode } from 'react'

export function LibraryHeader({ title, icon, children }: { title: string; icon: ReactNode; children?: ReactNode }) {
  return <header className="library-header">
    <div className="library-heading">
      <span className="library-mark" aria-hidden="true">{icon}</span>
      <h1>{title}</h1>
    </div>
    {children}
  </header>
}
