import { createContext, use } from 'react'

type FormFieldControlProps = {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: true
}

export const FormFieldContext = createContext<FormFieldControlProps>({})

/** Attributes that tie a control to the label, hint and error of its FormField. */
export function useFormFieldControl(): FormFieldControlProps {
  return use(FormFieldContext)
}
