import { cloneElement, useRef, useState } from 'react'
import type { FocusEventHandler, KeyboardEventHandler, MouseEventHandler, PointerEventHandler, ReactElement, ReactNode } from 'react'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import Tooltip from '@mui/material/Tooltip'

export function HelperText({ text, children, toggle = false }: {
  text: ReactNode
  children: ReactElement<{
    onClick?: MouseEventHandler<HTMLElement>
    onKeyDown?: KeyboardEventHandler<HTMLElement>
    onBlur?: FocusEventHandler<HTMLElement>
    onFocus?: FocusEventHandler<HTMLElement>
    onPointerLeave?: PointerEventHandler<HTMLElement>
  }>
  toggle?: boolean
}) {
  const [active, setActive] = useState(false)
  const [pinned, setPinned] = useState(false)
  const dismissed = useRef(false)
  const close = () => { setActive(false); setPinned(false) }
  const dismiss = () => { dismissed.current = true; close() }
  const trigger = cloneElement(children, {
    onClick: (event: Parameters<MouseEventHandler<HTMLElement>>[0]) => {
      children.props.onClick?.(event)
      if (!toggle) return
      if (pinned) dismiss()
      else { dismissed.current = false; setPinned(true) }
    },
    onKeyDown: (event: Parameters<KeyboardEventHandler<HTMLElement>>[0]) => {
      if (event.key === 'Escape' && (active || pinned)) {
        event.stopPropagation()
        dismiss()
      } else children.props.onKeyDown?.(event)
    },
    onBlur: (event: Parameters<FocusEventHandler<HTMLElement>>[0]) => {
      close()
      children.props.onBlur?.(event)
    },
    onFocus: (event: Parameters<FocusEventHandler<HTMLElement>>[0]) => {
      dismissed.current = false
      setActive(true)
      children.props.onFocus?.(event)
    },
    onPointerLeave: (event: Parameters<PointerEventHandler<HTMLElement>>[0]) => {
      dismissed.current = false
      children.props.onPointerLeave?.(event)
    },
  })

  const help = <Tooltip describeChild title={text && <div className="helper-text-content">{text}</div>}
    open={Boolean(text) && (active || pinned)} onOpen={() => { if (!dismissed.current) setActive(true) }}
    onClose={(event) => {
      if ('key' in event && event.key === 'Escape') dismiss()
      else setActive(false)
    }}
    enterDelay={0} enterTouchDelay={350} placement="bottom"
    slotProps={{ tooltip: { className: 'helper-text' } }}>
    {trigger}
  </Tooltip>
  return toggle ? <ClickAwayListener onClickAway={close}>{help}</ClickAwayListener> : help
}
