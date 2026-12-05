// Divine Grace (p. 53) retains the passive parts of Bless (p. 93) and Exalt (p. 94).
export const holyDiverSaves = {
  bless: { pt: 'Bênção · +d4 na rolagem de resistência.', en: 'Bless · +d4 to the Save roll.' },
  exalt: {
    pt: 'Exaltar · +1 em Vontade contra Amedrontado, ou +2 se a fonte for Infernal ou Morto-Vivo.',
    en: 'Exalt · +1 to Will Saves against Frightened, or +2 if the source is a Hellspawn or Undead.',
  },
}

export const holyDiverSaveInEnglish = (text: string) => Object.values(holyDiverSaves).find(({ pt }) => pt === text)?.en
