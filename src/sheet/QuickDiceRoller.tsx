import { useEffect, useId, useRef, useState } from 'react'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import { Dice5, Flame, Minus, Plus, X } from 'lucide-react'
import { quickDiceCountLimit, quickDiceExplosionLimit, quickDiceFaces, rollQuickDice } from '../domain/quick-roll'
import type { QuickDiceFace, QuickDiceMode, QuickDieConfig } from '../domain/quick-roll'
import { useT } from './language'
import './quick-dice.css'

type Selection = Partial<Record<QuickDiceFace, Omit<QuickDieConfig, 'sides'>>>
type DiceResult = ReturnType<typeof rollQuickDice>

export function QuickDiceRoller({ historyEnabled = false }: { historyEnabled?: boolean }) {
  const t = useT()
  const id = useId()
  const launcher = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState<Selection>({})
  const [mode, setMode] = useState<QuickDiceMode>('normal')
  const [result, setResult] = useState<DiceResult>()
  const [history, setHistory] = useState<DiceResult[]>([])
  const pool = quickDiceFaces.flatMap((sides) => {
    const config = selection[sides]
    return config ? [{ sides, ...config }] : []
  })
  const modes = { favor: t('Vantagem', 'Favor'), normal: 'Normal', hinder: t('Desvantagem', 'Hinder') }
  const modifier = (bonus: NonNullable<DiceResult['bonus']>) => `${bonus.mode === 'favor' ? '+' : '−'}${bonus.face}`
  const roll = () => {
    const next = rollQuickDice(pool, mode)
    setResult(next)
    if (historyEnabled) setHistory((previous) => [next, ...previous].slice(0, 5))
  }

  useEffect(() => {
    if (open) closeButton.current?.focus({ preventScroll: true })
  }, [open])

  const close = () => {
    setOpen(false)
    launcher.current?.focus({ preventScroll: true })
  }
  const changeDie = (sides: QuickDiceFace, config?: Selection[QuickDiceFace]) => {
    setSelection((previous) => ({ ...previous, [sides]: config }))
    if (sides === 20 && !config) setMode('normal')
    setResult(undefined)
  }

  return <ClickAwayListener onClickAway={() => setOpen(false)}>
    <div className="quick-dice" onKeyDown={(event) => {
      if (!open || event.key !== 'Escape') return
      event.stopPropagation()
      close()
    }} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button ref={launcher} type="button" className="quick-dice-launcher" aria-label={t('Rolador de dados', 'Dice roller')}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => open ? close() : setOpen(true)}>
        <Dice5 size={22} aria-hidden="true" />
      </button>
      {open && <section id={id} role="dialog" aria-labelledby={`${id}-title`} className="quick-dice-panel">
        <header className="quick-dice-heading">
          <h2 id={`${id}-title`}>{t('Rolar dados', 'Roll dice')}</h2>
          <button ref={closeButton} type="button" className="icon-action" aria-label={t('Fechar rolador', 'Close dice roller')} onClick={close}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="quick-dice-options">
          <div className="quick-dice-faces" role="group" aria-label={t('Tipos de dado', 'Die types')}>
            {quickDiceFaces.map((sides) => <button key={sides} type="button" aria-pressed={Boolean(selection[sides])}
              onClick={() => changeDie(sides, selection[sides] ? undefined : { count: 1 })}>d{sides}</button>)}
          </div>
          {pool.length > 0 && <div className="quick-dice-pool">
            {pool.map(({ sides, count, explosion }) => <div key={sides} className="quick-dice-die">
              <div className="quick-dice-die-controls">
                <strong>d{sides}</strong>
                <button type="button" disabled={count <= 1} aria-label={t(`Diminuir quantidade de d${sides}`, `Decrease d${sides} count`)}
                  onClick={() => changeDie(sides, { count: count - 1, explosion })}><Minus size={14} aria-hidden="true" /></button>
                <output aria-label={t(`Quantidade de d${sides}`, `d${sides} count`)}>{count}</output>
                <button type="button" disabled={count >= quickDiceCountLimit} aria-label={t(`Aumentar quantidade de d${sides}`, `Increase d${sides} count`)}
                  onClick={() => changeDie(sides, { count: count + 1, explosion })}><Plus size={14} aria-hidden="true" /></button>
                <button type="button" className="quick-dice-explosion" aria-pressed={Boolean(explosion)}
                  aria-label={t(`Dado explosivo d${sides}`, `Exploding d${sides}`)}
                  onClick={() => changeDie(sides, { count, explosion: explosion ? undefined : { from: sides, to: sides } })}>
                  <Flame size={15} aria-hidden="true" />
                </button>
              </div>
              {explosion && <div className="quick-dice-range">
                <label>{t('Explode de', 'Explodes from')}
                  <select value={explosion.from} aria-label={t(`d${sides} explode de`, `d${sides} explodes from`)}
                    onChange={(event) => {
                      const from = Number(event.currentTarget.value)
                      changeDie(sides, { count, explosion: { from, to: Math.max(from, explosion.to) } })
                    }}>
                    {Array.from({ length: sides }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
                  </select>
                </label>
                <label>{t('até', 'to')}
                  <select value={explosion.to} aria-label={t(`d${sides} explode até`, `d${sides} explodes to`)}
                    onChange={(event) => {
                      const to = Number(event.currentTarget.value)
                      changeDie(sides, { count, explosion: { from: Math.min(to, explosion.from), to } })
                    }}>
                    {Array.from({ length: sides }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
                  </select>
                </label>
              </div>}
            </div>)}
          </div>}
          {selection[20] && <div className="quick-dice-modes" role="group" aria-label={t('Modificador do teste', 'Check modifier')}>
            {(Object.keys(modes) as QuickDiceMode[]).map((value) => <button type="button" key={value} aria-pressed={mode === value}
              onClick={() => { setMode(value); setResult(undefined) }}>{modes[value]}</button>)}
          </div>}
        </div>
        <footer className="quick-dice-footer">
          <button type="button" className="button" disabled={!pool.length} onClick={roll}>
            {t('Rolar', 'Roll')}
          </button>
          <div className="quick-dice-result" role="status" aria-atomic="true">
            {result?.groups.map(({ sides, dice }) => <div key={sides} className="quick-dice-result-row">
              <strong>d{sides}</strong>
              <div>{dice.map((chain, index) => <span className="quick-dice-result-die" key={index}>
                {chain.map((face, link) => link === 0 ? face : <span className="quick-dice-result-explosion" key={link}>{' → '}{face}</span>)}
              </span>)}</div>
            </div>)}
            {result?.bonus && <p>{modes[result.bonus.mode]} <strong>{modifier(result.bonus)}</strong> · d6</p>}
            {result?.capped && <small>{t(`Limite de ${quickDiceExplosionLimit} explosões por dado atingido.`,
              `Limit of ${quickDiceExplosionLimit} explosions per die reached.`)}</small>}
          </div>
          {historyEnabled && history.length > 0 && <details className="quick-dice-history">
            <summary>{t('Últimas rolagens', 'Recent rolls')}</summary>
            <ol>{history.map(({ groups, bonus }, index) => <li key={index}>
              {groups.map(({ sides, dice }) => `${dice.length}d${sides} (${dice.map((chain) => chain.join(' → ')).join(', ')})`).join(' · ')}
              {bonus && ` · ${modes[bonus.mode]} ${modifier(bonus)}`}
            </li>)}</ol>
          </details>}
        </footer>
      </section>}
    </div>
  </ClickAwayListener>
}
