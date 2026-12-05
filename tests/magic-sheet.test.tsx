// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { deriveCharacter } from '../src/domain/character'
import { initialDecisions } from '../src/domain/choices'
import type { Decisions } from '../src/domain/choices'
import { exportMagic } from '../src/export/magic'
import { LanguageContext } from '../src/sheet/language'
import { Alchemy, Magic } from '../src/sheet/MagicSheet'

afterEach(cleanup)

function showSheet(initial: Partial<Decisions>, isEnglish = false) {
  function TestSheet() {
    const [state, setState] = useState({ ...initialDecisions, ...initial })
    const sheet = deriveCharacter(state)
    const change = (patch: Partial<Decisions>) => setState((previous) => ({ ...previous, ...patch }))
    const { magic, alchemy } = exportMagic(sheet, isEnglish)
    return <LanguageContext.Provider value={isEnglish ? 'en' : 'pt'}>
      <Magic state={state} sheet={sheet} change={change} />
      <Alchemy state={state} sheet={sheet} change={change} />
      <output data-testid="export-preview">{JSON.stringify({ magia: magic, alquimia: alchemy })}</output>
    </LanguageContext.Provider>
  }
  return render(<TestSheet />)
}

function openPicker(container: HTMLElement, id: string) {
  const element = container.querySelector<HTMLElement>(`#${id}`)
  if (!element) throw new Error(`Missing picker ${id}`)
  const picker = within(element)
  return { picker, input: picker.getByRole('combobox') }
}

describe('escolhas de magia e fórmulas na ficha', () => {
  it('permite consultar feitiço conhecido, mas impede duplicar uma escolha comum', () => {
    const view = showSheet({ heroClass: 'wizard', spells: { 'class-1': 'animate' } })
    const { picker, input } = openPicker(view.container, 'spell-class-2')
    expect(input).toBeInstanceOf(HTMLSelectElement)
    expect(input.hasAttribute('multiple')).toBe(false)
    expect(picker.queryByRole('option', { name: /^Animar/ })).toBeNull()
    const knownSpell = view.getByText('Animar objetos', { selector: 'summary strong' }).closest<HTMLDetailsElement>('details')
    expect(knownSpell).not.toBeNull()
    knownSpell!.open = true
    expect(knownSpell!.textContent).toContain('Armadura de Objetos: 0 para frágeis')
    expect(view.container.querySelector('#spell-class-2')?.getAttribute('data-selected-id')).toBe('')

    fireEvent.change(input, { target: { value: 'life' } })
    const { magia } = JSON.parse(view.getByTestId('export-preview').textContent ?? '{}')
    expect(magia.feiticos).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'animate', name: 'Animar objetos' }),
      expect.objectContaining({ id: 'life', name: 'Reviver' }),
    ]))
  })

  it('apresenta a escolha redundante de um feitiço élfico obrigatório para decisão da mesa', () => {
    const view = showSheet({ ancestry: 'elf', heroClass: 'druid' })
    const { input } = openPicker(view.container, 'spell-elf')
    fireEvent.change(input, { target: { value: 'polymorph' } })
    expect(view.getByLabelText('Substituição de feitiço · decisão da mesa')).toBeTruthy()
  })

  it('seleciona uma fórmula elegível por vaga, sem duplicatas ou deslocar outras escolhas', () => {
    const view = showSheet({ heroClass: 'alchemist' }, true)
    const { picker, input } = openPicker(view.container, 'formula-0')
    const later = openPicker(view.container, 'formula-2')
    expect(input).toBeInstanceOf(HTMLSelectElement)
    expect(input.hasAttribute('multiple')).toBe(false)
    expect(picker.queryByRole('option', { name: /^Potion, Invulnerability III/ })).toBeNull()
    fireEvent.change(later.input, { target: { value: 'acid-basic' } })
    expect((input as HTMLSelectElement).value).toBe('')
    expect(picker.queryByRole('option', { name: /^Acid, Basic/ })).toBeNull()
    fireEvent.click(picker.getByRole('button', { name: 'Randomize formula' }))
    const randomized = (input as HTMLSelectElement).value
    expect(randomized).toBeTruthy()
    expect(randomized).not.toBe('acid-basic')
    expect(picker.queryByRole('option', { name: /^Potion, Invulnerability III/ })).toBeNull()
    fireEvent.change(input, { target: { value: '' } })
    expect((later.input as HTMLSelectElement).value).toBe('acid-basic')
    const { alquimia } = JSON.parse(view.getByTestId('export-preview').textContent ?? '{}')
    expect(alquimia.formulas).toEqual([
      expect.objectContaining({ id: 'acid-basic', name: 'Acid, Basic', price: 5000, custoEmMateriaisCobre: 500, kind: 'Acid' }),
    ])
    expect(alquimia.formulas[0]).not.toHaveProperty('page')
    expect(alquimia.formulas[0]).not.toHaveProperty('original')
  })
})
