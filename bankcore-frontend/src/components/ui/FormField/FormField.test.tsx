import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Input } from '@/components/ui/Input/Input'
import { FormField } from './FormField'

it('ties the label and hint to the control', () => {
  render(
    <FormField label="Valor" hint="Em reais">
      <Input />
    </FormField>,
  )
  const input = screen.getByLabelText('Valor')
  expect(input).toHaveAccessibleDescription('Em reais')
  expect(input).toBeValid()
})

it('replaces the hint with the error and marks the control as invalid', () => {
  render(
    <FormField label="Valor" hint="Em reais" error="Informe um valor">
      <Input />
    </FormField>,
  )
  const input = screen.getByLabelText('Valor')
  expect(input).toHaveAccessibleDescription('Informe um valor')
  expect(input).toBeInvalid()
})
