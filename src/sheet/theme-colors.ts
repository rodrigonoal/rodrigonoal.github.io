export type ColorMode = 'light' | 'dark'

const light = {
  background: '#f2eee5', paper: '#fcf8ee', ink: '#2c251f', muted: '#605346',
  evergreen: '#332b24', olive: '#4f6655', accent: '#834620', border: '#80705e', rule: '#d5c7b5',
  panel: '#eee5d5', recess: '#f5eee2', warm: '#eccfb5', warning: '#853d23', error: '#8b3023',
  cover: '#312820', coverInk: '#fff5e3', gold: '#dba779', focus: '#93451f',
  input: '#fffbf2', action: '#332b24', actionInk: '#fcf8ee', elevation: '#fffcf6',
  dialogHeader: '#eee3d2', selection: '#e9d8c4', hover: '#eee5d5', overlay: 'rgba(27, 21, 16, .55)',
  disabledInk: '#74695c', disabledSurface: '#f5eee2', shadow: 'rgba(49, 40, 32, .19)',
  success: '#396239', info: '#365575',
  markerMagic: '#814e89', markerSocial: '#805908', markerFinesse: '#256e98',
  markerAcid: '#42672f', markerShock: '#805908', markerFire: '#95451e',
  markerPoison: '#7c4c84', markerHealing: '#396b49',
  metricHp: '#893b35', metricMana: '#385887', metricStudy: '#695178',
}

// Warm neutrals separate reading surfaces, inset controls, and elevated panels.
const dark: typeof light = {
  background: '#191714', paper: '#23201d', ink: '#f4ebde', muted: '#c6baaa',
  evergreen: '#f8eddd', olive: '#b9c697', accent: '#edb78f', border: '#948472', rule: '#51483e',
  panel: '#332d26', recess: '#2b2621', warm: '#463226', warning: '#f4c184', error: '#ffaba0',
  cover: '#3d342b', coverInk: '#faeddb', gold: '#dfb579', focus: '#ffd2a2',
  input: '#1e1b18', action: '#e8b58c', actionInk: '#251a13', elevation: '#342e27',
  dialogHeader: '#40362c', selection: '#4a3628', hover: '#3a3229', overlay: 'rgba(9, 7, 5, .72)',
  disabledInk: '#a29687', disabledSurface: '#26221e', shadow: 'rgba(0, 0, 0, .48)',
  success: '#b8cba0', info: '#a6cad7',
  markerMagic: '#d7b4e7', markerSocial: '#e4bf87', markerFinesse: '#9dcde6',
  markerAcid: '#c4d994', markerShock: '#f1cb79', markerFire: '#ffad8b',
  markerPoison: '#c7b3db', markerHealing: '#a4cfb5',
  metricHp: '#f2aaa1', metricMana: '#a6c5ed', metricStudy: '#d3b6ea',
}

export const paletteByMode = { light, dark }
