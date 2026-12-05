import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import Popover from '@mui/material/Popover'
import { weaponProperties } from '../catalog/gear'
import { weaponPropertiesEn } from '../catalog/gear-en'
import { glossary } from '../catalog/glossary'
import { titleCase } from '../catalog/editorial-names'
import { playerGuide } from '../catalog/player-guide'
import { englishPlayerGuide } from '../catalog/player-guide-en'
import { statusRules } from '../catalog/status'
import { useLanguage, useT } from './language'
import { distanceText } from './distance'
import { BookPages } from './BookPages'

const byId = (catalog: typeof playerGuide) => new Map(catalog.flatMap(({ topics }) => topics).map((topic) => [topic.id, topic]))
const topics = { pt: byId(playerGuide), en: byId(englishPlayerGuide) }
const help = new Map<string, string>()
const register = (words: string[], topic: string) => words.forEach((word) => help.set(word.toLocaleLowerCase('pt-BR'), topic))

register([glossary.rolls.favor, glossary.rolls.hinder, 'Favor', 'Hinder'], 'modificadores')
register([glossary.casting.focus, 'Focus'], 'foco')
register([glossary.casting.trinket, 'Focos', 'Trinket', 'Trinkets'], 'foco-de-conjuracao')
register([glossary.casting.delivery, 'Formas de entrega', 'Delivery', 'Deliveries'], 'entrega')
register([glossary.casting.castMax, 'Max Mana per Spell'], 'mana')
register([glossary.casting.upcast, 'Amplificar', 'Upcast', 'Upcasting'], 'mana')
register(['dado de Estudo', 'dados de Estudo', 'Studied die', 'Studied dice'], 'estudo')
register(['dados explosivos', 'dado explosivo', 'Exploding dice', 'dado de contagem regressiva',
  'dados de contagem regressiva', 'dado regressivo', 'Countdown die', 'Countdown dice'], 'dados')
for (const [id, rule] of Object.entries(statusRules)) register([rule.pt.name, rule.en.name], `condicao-${id}`)
for (const [id, rule] of Object.entries(weaponProperties)) {
  const en = weaponPropertiesEn[id as keyof typeof weaponPropertiesEn]
  register([rule.name, en.name], `propriedade-${id}`)
}

const reserved = [...help.keys()].sort((a, b) => b.length - a.length).map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
const numbers = String.raw`(?:\d*d\d+!?|Cd\d+!?|[+−-]\s?\d+(?:\s?d\d+)?(?:\s+Mana)?|\d+(?:[,.]\d+)?\s+(?:de\s+)?(?:Mana|Sorte|Luck|PV|HP|metros?|cm|ft|quadrados?|squares?|rodadas?|rounds?|cenas?|scenes?|minutos?|minutes?|jornadas?|shifts?|horas?|hours?))`
const mechanics = String.raw`(?:Ação|Action|Movimento|Move|Rodada|Round|Jornada|Shift|Duração|Duration|Teste|Check|Resistências?|Saves?|Requisitos?|Requirements?|base de dano|Damage Base|Crítico|Crit(?:ical)?|Dificuldade|Difficulty|Mana|uma vez por|once per|até o fim|until the end)`
const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${reserved.join('|')}|${numbers}|${mechanics})(?![\\p{L}\\p{N}])`, 'giu')

export function MechanicalText({ text }: { text: string }) {
  const t = useT()
  const language = useLanguage()
  const id = useId()
  const [active, setActive] = useState<{ word: string; anchor: HTMLButtonElement; index: number }>()
  const selected = active && help.get(active.word.toLocaleLowerCase('pt-BR'))
  const topic = selected ? topics[language].get(selected) : undefined

  return <>
    {distanceText(text, language === 'en').split(pattern).map((part, index) => {
      if (index % 2 === 0) return part
      return help.has(part.toLocaleLowerCase('pt-BR'))
        ? <button type="button" className="mechanic-help" key={index} aria-haspopup="dialog"
          aria-expanded={active?.index === index} aria-controls={active?.index === index ? id : undefined}
          onClick={(event) => setActive({ word: part, anchor: event.currentTarget, index })}>{part}</button>
        : <strong className="mechanic-key" key={index}>{part}</strong>
    })}
    {active && <Popover open anchorEl={active.anchor} onClose={() => setActive(undefined)}
      slotProps={{ paper: { className: 'mechanic-popover', role: 'dialog', id, 'aria-label': active.word } }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: 'left' }}>
      <div className="mechanic-popover-title">
        <h3>{titleCase(topic?.title ?? active.word)}</h3>
        <Button size="small" onClick={() => setActive(undefined)} autoFocus>{t('Fechar', 'Close')}</Button>
      </div>
      {topic?.text.map((paragraph) => <p key={paragraph}>{distanceText(paragraph, language === 'en')}</p>)}
      {topic && <BookPages pages={topic.pages} />}
    </Popover>}
  </>
}
