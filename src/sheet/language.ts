import { createContext, useContext } from 'react'

export type Language = 'pt' | 'en'
export const LanguageContext = createContext<Language>('pt')
export const useLanguage = () => useContext(LanguageContext)
export const translate = (language: Language) => (pt: string, en: string) => language === 'en' ? en : pt
export const useT = () => translate(useLanguage())
export const displayName = (language: Language, entry: { name: string; original?: string }) => language === 'en' ? entry.original ?? entry.name : entry.name

export { englishStats, englishSkills, englishElements, englishTypes } from '../catalog/locale'
