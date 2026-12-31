import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { FormEvent } from 'react'
import { expect, it, vi } from 'vitest'
import { Button } from './Button'

it('ignores clicks while loading', async () => {
  const onClick = vi.fn()
  const { rerender } = render(<Button onClick={onClick}>Enviar</Button>)
  await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

  rerender(
    <Button onClick={onClick} loading>
      Enviar
    </Button>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

  expect(onClick).toHaveBeenCalledTimes(1)
})

it('keeps focus and does not submit the form again while loading', async () => {
  const onSubmit = vi.fn((event: FormEvent) => event.preventDefault())
  const form = (loading: boolean) => (
    <form onSubmit={onSubmit}>
      <input aria-label="Valor" />
      <Button type="submit" loading={loading}>
        Enviar
      </Button>
    </form>
  )
  const { rerender } = render(form(false))
  const button = screen.getByRole('button', { name: 'Enviar' })
  await userEvent.click(button)

  rerender(form(true))
  expect(button).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await userEvent.type(screen.getByLabelText('Valor'), '{Enter}')

  expect(onSubmit).toHaveBeenCalledTimes(1)
})
