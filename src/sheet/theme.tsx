import type { ReactNode } from 'react'
import { Moon } from 'lucide-react'
import CssBaseline from '@mui/material/CssBaseline'
import GlobalStyles from '@mui/material/GlobalStyles'
import IconButton from '@mui/material/IconButton'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { useT } from './language'

const typeface = '"Source Sans 3", "Segoe UI", system-ui, sans-serif'
const c = {
  background: '#f2eee5', paper: '#fcf8ee', ink: '#2c251f', muted: '#65594e',
  evergreen: '#332b24', olive: '#4f6655', accent: '#834620', border: '#8e7d6a', rule: '#dcd0be',
  panel: '#eee5d5', recess: '#f5eee2', warm: '#eccfb5', warning: '#853d23', error: '#8b3023',
  cover: '#312820', coverInk: '#fff5e3', gold: '#dba779', focus: '#93451f',
}
const css = Object.fromEntries(Object.entries(c).map(([token, value]) => [`--${token}`, value]))

const theme = createTheme({
  palette: {
    mode: 'light', primary: { main: c.evergreen }, secondary: { main: c.accent }, error: { main: c.error },
    background: { default: c.background, paper: c.paper }, text: { primary: c.ink, secondary: c.muted },
    divider: c.rule,
  },
  shape: { borderRadius: 5 },
  typography: { fontFamily: typeface, button: { textTransform: 'none', fontWeight: 700 } },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 40 } } },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: c.border } } },
    MuiAutocomplete: {
      styleOverrides: {
        paper: { border: `1px solid ${c.border}` },
        option: {
          minHeight: 40,
          '&[aria-disabled="true"]': { opacity: 1, pointerEvents: 'auto', cursor: 'help' },
        },
      },
    },
  },
})

export function SheetTheme({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme}>
    <CssBaseline />
    <GlobalStyles styles={{ ':root': { ...css, colorScheme: 'light' } }} />
    {children}
  </ThemeProvider>
}

export function ThemeToggle() {
  const t = useT()
  return <IconButton className="theme-toggle" aria-label={t('Tema escuro desativado', 'Dark theme disabled')} disabled size="small">
    <Moon size={20} aria-hidden="true" />
  </IconButton>
}
