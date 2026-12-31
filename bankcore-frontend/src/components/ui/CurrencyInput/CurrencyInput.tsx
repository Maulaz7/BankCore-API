import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/Input/Input'
import { centsToDecimal, formatCurrency } from '@/utils/money'

/** Up to R$ 999.999.999,99. */
const MAX_DIGITS = 11

type CurrencyInputProps = Omit<
  ComponentProps<typeof Input>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode'
> & {
  /** Zero shows the field empty. */
  cents: number
  onCentsChange: (cents: number) => void
}

/** Digits fill in from the cents, as in banking apps: 1, 5, 0 becomes R$ 1,50. */
export function CurrencyInput({ cents, onCentsChange, ...props }: CurrencyInputProps) {
  return (
    <Input
      placeholder="R$ 0,00"
      autoComplete="off"
      {...props}
      type="text"
      inputMode="numeric"
      value={cents === 0 ? '' : formatCurrency(centsToDecimal(cents))}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '').replace(/^0+/, '')
        if (digits.length <= MAX_DIGITS) onCentsChange(Number(digits))
      }}
    />
  )
}
