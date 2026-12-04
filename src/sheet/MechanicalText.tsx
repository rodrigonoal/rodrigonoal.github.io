import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import Popover from '@mui/material/Popover'
import { weaponProperties } from '../catalog/gear'
import { weaponPropertiesEn } from '../catalog/gear-en'
import { glossary } from '../catalog/glossary'
import { englishCoreRules } from '../catalog/locale'
import { englishCastingRules } from '../catalog/magic-en'
import { playerGuide } from '../catalog/player-guide'
import { statusRules } from '../catalog/status'
import { useLanguage, useT } from './language'
import { distanceText } from './distance'

const topics = new Map(playerGuide.flatMap(({ topics }) => topics).map((topic) => [topic.id, topic]))
const help = new Map<string, { topic: string; english?: string }>()
const register = (words: string[], topic: string, english?: string) =>
  words.forEach((word) => help.set(word.toLocaleLowerCase('pt-BR'), { topic, english }))

register([glossary.rolls.favor, glossary.rolls.hinder, 'Favor', 'Hinder'], 'modificadores', englishCoreRules[1].text)
register([glossary.casting.focus, 'Focus'], 'foco', englishCastingRules.slice(3, 6).join(' '))
register([glossary.casting.delivery, 'Delivery', 'Deliveries'], 'entrega', englishCastingRules[0])
register(['dados explosivos', 'dado explosivo', 'Exploding dice', 'dado de contagem regressiva',
  'dados de contagem regressiva', 'dado regressivo', 'Countdown die', 'Countdown dice'], 'dados', englishCoreRules[3].text)
for (const [id, rule] of Object.entries(statusRules)) register([rule.pt.name, rule.en.name], `condicao-${id}`, rule.en.text)
for (const [id, rule] of Object.entries(weaponProperties)) {
  const en = weaponPropertiesEn[id as keyof typeof weaponPropertiesEn]
  register([rule.name, en.name], `propriedade-${id}`, en.description)
}

const reserved = [...help.keys()].sort((a, b) => b.length - a.length)
const numbers = String.raw`(?:\d*d\d+!?|Cd\d+!?|[+−-]\s?\d+(?:\s?d\d+)?|\d+\s+(?:de\s+)?(?:Mana|Sorte|Luck|PV|HP|metros?|ft|rodadas?|rounds?|cenas?|scenes?|minutos?|minutes?|jornadas?|shifts?|horas?|hours?))`
const mechanics = String.raw`(?:Ação|Action|Movimento|Move|Rodada|Round|Jornada|Shift|Duração|Duration|Teste|Check|Resistências?|Saves?|Requisitos?|Requirements?|uma vez por|once per|até o fim|until the end)`
const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${reserved.join('|')}|${numbers}|${mechanics})(?![\\p{L}\\p{N}])`, 'giu')

export function MechanicalText({ text }: { text: string }) {
  const t = useT()
  const language = useLanguage()
  const id = useId()
  const [active, setActive] = useState<{ word: string; anchor: HTMLButtonElement }>()
  const selected = active && help.get(active.word.toLocaleLowerCase('pt-BR'))
  const topic = selected && topics.get(selected.topic)
  const paragraphs = language === 'en' && selected?.english ? [selected.english] : topic?.text

  return <>
    {distanceText(text, language === 'en').split(pattern).map((part, index) => {
      if (index % 2 === 0) return part
      return help.has(part.toLocaleLowerCase('pt-BR'))
        ? <button type="button" className="mechanic-help" key={index} aria-haspopup="dialog"
          aria-expanded={active?.word === part} aria-controls={active?.word === part ? id : undefined}
          onClick={(event) => setActive({ word: part, anchor: event.currentTarget })}>{part}</button>
        : <strong className="mechanic-key" key={index}>{part}</strong>
    })}
    {active && <Popover open anchorEl={active.anchor} onClose={() => setActive(undefined)}
      slotProps={{ paper: { className: 'mechanic-popover', role: 'dialog', id, 'aria-label': active.word } }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: 'left' }}>
      <div className="mechanic-popover-title">
        <h3>{language === 'pt' ? topic?.title ?? active.word : active.word}</h3>
        <Button size="small" onClick={() => setActive(undefined)} autoFocus>{t('Fechar', 'Close')}</Button>
      </div>
      {paragraphs?.map((paragraph) => <p key={paragraph}>{distanceText(paragraph, language === 'en')}</p>)}
    </Popover>}
  </>
}
