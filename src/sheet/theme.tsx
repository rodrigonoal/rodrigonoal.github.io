import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import CssBaseline from '@mui/material/CssBaseline'
import GlobalStyles from '@mui/material/GlobalStyles'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { paletteByMode } from './theme-colors'
import type { ColorMode } from './theme-colors'

const typeface = '"Source Sans 3", "Segoe UI", system-ui, sans-serif'
const modeKey = 'vagabond-color-mode'
const SheetColorMode = createContext<{ mode: ColorMode; toggleMode: () => void }>({
  mode: 'light', toggleMode: () => {},
})

function storedMode(): ColorMode {
  try {
    if (window.localStorage.getItem(modeKey) === 'dark') return 'dark'
  } catch { /* Storage can be unavailable in some browsing contexts. */ }
  return 'light'
}

function globalColors(mode: ColorMode) {
  return Object.fromEntries(Object.entries(paletteByMode[mode]).map(([token, value]) => [`--${token}`, value]))
}

function makeTheme(mode: ColorMode) {
  const c = paletteByMode[mode]
  const elevated = { backgroundColor: c.elevation, backgroundImage: 'none' }
  const alertTone = (tone: string) => ({
    color: c.ink,
    backgroundColor: `color-mix(in srgb, ${tone} 13%, ${c.elevation})`,
    border: `1px solid ${tone}`,
    '& .MuiAlert-icon': { color: tone, opacity: 1 },
  })

  return createTheme({
    palette: {
      mode,
      primary: { main: c.action, contrastText: c.actionInk }, secondary: { main: c.accent },
      error: { main: c.error }, warning: { main: c.warning }, success: { main: c.success }, info: { main: c.info },
      background: { default: c.background, paper: c.paper },
      text: { primary: c.ink, secondary: c.muted, disabled: c.disabledInk },
      divider: c.rule,
      action: { active: c.ink, hover: c.hover, selected: c.selection, disabled: c.disabledInk, disabledBackground: c.disabledSurface },
    },
    shape: { borderRadius: 5 },
    typography: { fontFamily: typeface, button: { textTransform: 'none', fontWeight: 700 } },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: {
          minHeight: 40,
          '&.Mui-focusVisible, &:focus-visible': { outline: `2px solid ${c.focus}`, outlineOffset: 3 },
        } },
      },
      MuiTextField: { defaultProps: { size: 'small' } },
      MuiDialog: { styleOverrides: { paper: elevated } },
      MuiPopover: { styleOverrides: { paper: elevated } },
      MuiMenu: { styleOverrides: { paper: elevated } },
      MuiBackdrop: { styleOverrides: { root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: c.overlay } } } },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            '&:hover, &.Mui-focusVisible': { backgroundColor: c.hover },
            '&.Mui-selected': {
              backgroundColor: c.selection,
              boxShadow: `inset 3px 0 0 ${c.accent}`,
              '&:hover, &.Mui-focusVisible': { backgroundColor: `color-mix(in srgb, ${c.selection}, ${c.hover})` },
            },
            '&.Mui-focusVisible': { outline: `2px solid ${c.focus}`, outlineOffset: -2 },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            minHeight: '2.75rem',
            backgroundColor: c.input,
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: c.ink },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: c.focus },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: c.error },
            '&.Mui-disabled': {
              backgroundColor: c.disabledSurface,
              '& .MuiOutlinedInput-notchedOutline': { borderColor: c.border, borderStyle: 'dashed' },
            },
          },
          input: { '&::placeholder': { color: c.muted, opacity: 1 } },
          notchedOutline: { borderColor: c.border },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            '&.MuiAlert-standard.MuiAlert-colorError': alertTone(c.error),
            '&.MuiAlert-standard.MuiAlert-colorWarning': alertTone(c.warning),
            '&.MuiAlert-standard.MuiAlert-colorSuccess': alertTone(c.success),
            '&.MuiAlert-standard.MuiAlert-colorInfo': alertTone(c.info),
          },
        },
      },
    },
  })
}

const themes = { light: makeTheme('light'), dark: makeTheme('dark') }
const colors = { light: globalColors('light'), dark: globalColors('dark') }

export function useSheetColorMode() {
  return useContext(SheetColorMode)
}

export function SheetTheme({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState(storedMode)

  useLayoutEffect(() => {
    document.documentElement.dataset.colorMode = mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paletteByMode[mode].background)
  }, [mode])

  useEffect(() => {
    const syncPreference = (event: StorageEvent) => {
      if (event.key === modeKey || event.key === null) setMode(storedMode())
    }
    window.addEventListener('storage', syncPreference)
    return () => window.removeEventListener('storage', syncPreference)
  }, [])

  const toggleMode = () => {
    const nextMode = mode === 'light' ? 'dark' : 'light'
    setMode(nextMode)
    try { window.localStorage.setItem(modeKey, nextMode) } catch { /* The preference still applies for this session. */ }
  }

  return <SheetColorMode.Provider value={{ mode, toggleMode }}>
    <ThemeProvider theme={themes[mode]}>
      <CssBaseline />
      <GlobalStyles styles={{ ':root': { ...colors[mode], colorScheme: mode } }} />
      {children}
    </ThemeProvider>
  </SheetColorMode.Provider>
}
