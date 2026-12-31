import type { ApiError } from '@/services/apiError'

export const PASSWORD_HINT = 'Use pelo menos 8 caracteres. Evite senhas comuns.'

const MIN_LENGTH = 8

type NewPasswordErrors = {
  password?: string
  confirmation?: string
}

/** Quick checks before sending. The API has the final word, including on common passwords. */
export function validateNewPassword(password: string, confirmation: string): NewPasswordErrors {
  if (password.length < MIN_LENGTH) {
    return { password: 'A senha precisa ter pelo menos 8 caracteres.' }
  }
  if (password !== confirmation) return { confirmation: 'As senhas não são iguais.' }
  return {}
}

/** Whether the API refused the new password itself, so the error belongs to that field. */
export function isNewPasswordError({ code }: ApiError): boolean {
  return ['SENHA_CURTA', 'SENHA_LONGA', 'SENHA_COMUM'].includes(code)
}
