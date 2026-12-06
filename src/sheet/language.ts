import { createContext, useContext } from 'react'
import { nameInLanguage } from '../catalog/editorial-names'

export type Language = 'pt' | 'en'
export const LanguageContext = createContext<Language>('pt')
export const useLanguage = () => useContext(LanguageContext)
const translations = { pt: (pt: string, _en: string) => pt, en: (_pt: string, en: string) => en }
export const translate = (language: Language) => translations[language]
export const useT = () => translate(useLanguage())
export const displayName = (language: Language, entry: Parameters<typeof nameInLanguage>[0]) => nameInLanguage(entry, language === 'en')

export { englishStats, englishSkills, englishElements, englishTypes } from '../catalog/locale'
