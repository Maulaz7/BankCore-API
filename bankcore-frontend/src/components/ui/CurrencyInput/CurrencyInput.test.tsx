import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it } from 'vitest'
import { CurrencyInput } from './CurrencyInput'

function Field() {
  const [cents, setCents] = useState(0)
  return <CurrencyInput aria-label="Valor" cents={cents} onCentsChange={setCents} />
}

it('fills in from the cents and ignores anything but digits', async () => {
  render(<Field />)
  const input = screen.getByLabelText('Valor')

  await userEvent.type(input, '0a150')
  expect(input).toHaveValue('R$\u00a01,50')

  await userEvent.type(input, '{Backspace}')
  expect(input).toHaveValue('R$\u00a00,15')

  await userEvent.type(input, '{Backspace}{Backspace}')
  expect(input).toHaveValue('')
})

it('stops at the maximum amount', async () => {
  render(<Field />)
  const input = screen.getByLabelText('Valor')
  await userEvent.type(input, '999999999991')
  expect(input).toHaveValue('R$\u00a0999.999.999,99')
})
