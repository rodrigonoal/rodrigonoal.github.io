// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { SpellDeliveryCalculator } from '../src/sheet/SpellDeliveryCalculator'
import { LanguageContext } from '../src/sheet/language'
import { buyer } from './fixtures/purchases'

afterEach(cleanup)

const sheet = deriveCharacter({
  ...buyer,
  heroClass: 'wizard',
  trainings: { 0: 'brawl', 1: 'detect' },
  spells: { 'class-1': 'freeze', 'class-2': 'ward', 'class-3': 'enchant', 'class-4': 'gust' },
})

describe('calculadora de magia na ficha', () => {
  it('mantém a proposta e os recursos na troca de idioma e separa limite de saldo', () => {
    const snapshot = { currentMana: 1, maximumMana: 4, currentHp: 4 }
    const calculator = (language: 'pt' | 'en') => <LanguageContext.Provider value={language}>
      <SpellDeliveryCalculator sheet={sheet} {...snapshot} />
    </LanguageContext.Provider>
    const view = render(calculator('pt'))
    fireEvent.change(view.getByLabelText('Feitiço'), { target: { value: 'freeze' } })
    fireEvent.change(view.getByLabelText('Forma de Entrega'), { target: { value: 'cone' } })
    expect(view.getByRole('status').textContent).toContain('2 Mana')
    expect(view.queryByText('Excede o limite por conjuração.')).toBeNull()
    expect(view.getByRole('alert').textContent).toBe('Excede a Mana disponível.')
    fireEvent.change(view.getByRole('spinbutton', { name: /comprimento/i }), { target: { value: 1 } })
    expect(view.getByRole('alert').textContent).toBe('Excede o limite por conjuração.')
    expect(view.getByRole('status').textContent).toContain('4 Mana')

    view.rerender(calculator('en'))
    expect((view.getByLabelText('Spell') as HTMLSelectElement).value).toBe('freeze')
    expect((view.getByLabelText('Delivery') as HTMLSelectElement).value).toBe('cone')
    expect(view.getByRole('status').textContent).toContain('4 Mana')
    expect(view.getByRole('alert').textContent).toBe('Exceeds the casting limit.')
    expect(view.queryByText('Spell rules')).toBeNull()
    expect(snapshot).toEqual({ currentMana: 1, maximumMana: 4, currentHp: 4 })
    expect(view.queryByRole('button', { name: /confirm|roll|cast the spell|spend Mana/i })).toBeNull()
  })

  it('separa preparo e acionamento e não pede a resolução da conjuração', () => {
    const view = render(<SpellDeliveryCalculator sheet={sheet} currentMana={2} />)
    fireEvent.change(view.getByLabelText('Feitiço'), { target: { value: 'freeze' } })
    fireEvent.change(view.getByLabelText('Forma de Entrega'), { target: { value: 'glyph' } })
    fireEvent.change(view.getByLabelText('Aplicação do feitiço'), { target: { value: 'both' } })
    fireEvent.change(view.getByLabelText('Dados adicionais de dano'), { target: { value: 2 } })
    expect(view.getByText('Preparo', { exact: true })).toBeTruthy()
    expect(view.getByText('Acionamento', { exact: true })).toBeTruthy()
    expect(view.getAllByRole('status').map((element) => element.textContent)).toEqual(['2 Mana', '3 Mana'])
    expect(view.queryByLabelText(/resultado|rolagem|falha|crítico/i)).toBeNull()
  })
})
