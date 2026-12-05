import { createContext, useContext } from 'react'
import { nameInLanguage } from '../catalog/editorial-names'

export type Language = 'pt' | 'en'
export const LanguageContext = createContext<Language>('pt')
export const useLanguage = () => useContext(LanguageContext)
export const translate = (language: Language) => (pt: string, en: string) => language === 'en' ? en : pt
export const useT = () => translate(useLanguage())
export const displayName = (language: Language, entry: Parameters<typeof nameInLanguage>[0]) => nameInLanguage(entry, language === 'en')

export { englishStats, englishSkills, englishElements, englishTypes } from '../catalog/locale'
