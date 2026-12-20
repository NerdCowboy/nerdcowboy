export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/u

export const isValidEmail = (email: string): boolean =>
  EMAIL_PATTERN.test(email)

export const encodeFormBody = (
  data: Readonly<Record<string, string>>
): string =>
  Object.keys(data)
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
    .join('&')

export const canSubmitContactForm = ({
  email,
  message,
  name,
}: Readonly<{
  email: string
  message: string
  name: string
}>): boolean => name.length > 0 && message.length > 0 && isValidEmail(email)
