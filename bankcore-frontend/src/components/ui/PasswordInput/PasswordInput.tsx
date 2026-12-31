import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { Input } from '@/components/ui/Input/Input'

export function PasswordInput(props: Omit<ComponentProps<typeof Input>, 'type' | 'trailing'>) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <Input
      {...props}
      type={isVisible ? 'text' : 'password'}
      trailing={
        <IconButton
          icon={isVisible ? EyeOff : Eye}
          label={isVisible ? 'Ocultar senha' : 'Mostrar senha'}
          onClick={() => setIsVisible(!isVisible)}
        />
      }
    />
  )
}
