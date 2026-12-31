import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
