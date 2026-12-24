const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/u
const TRIMMED_FIELDS = new Set(['email', 'message', 'name'])

export const SUBMIT_FAILED_MESSAGE =
  'Something went wrong sending your message. Please try again.'
export const NETWORK_ERROR_MESSAGE =
  'Network error. Check your connection and try again.'

export type ContactField = 'email' | 'message' | 'name'

export interface ContactValues {
  email: string
  message: string
  name: string
}

export type SubmitPlan =
  | { kind: 'busy' }
  | { kind: 'invalid'; field: ContactField }
  | { kind: 'send' }

export const toContactField = (fieldName: string): ContactField | null => {
  if (
    fieldName === 'email' ||
    fieldName === 'message' ||
    fieldName === 'name'
  ) {
    return fieldName
  }
  return null
}

export const hasText = (value: string): boolean => value.trim().length > 0

export const isValidEmail = (email: string): boolean =>
  EMAIL_PATTERN.test(email.trim())

/** URL-encode every text field, including form-name and the honeypot. */
export const encodeFormData = (formData: FormData): string => {
  const params = new URLSearchParams()
  for (const [key, value] of formData) {
    if (typeof value === 'string') {
      let encoded = value
      if (TRIMMED_FIELDS.has(key)) {
        encoded = value.trim()
      }
      params.append(key, encoded)
    }
  }
  return params.toString()
}

/** The first field, in form order, that blocks submitting. */
export const firstInvalidField = (
  values: Readonly<ContactValues>
): ContactField | null => {
  if (!hasText(values.name)) {
    return 'name'
  }
  if (!isValidEmail(values.email)) {
    return 'email'
  }
  if (!hasText(values.message)) {
    return 'message'
  }
  return null
}

export const canSubmitContactForm = (
  values: Readonly<ContactValues>
): boolean => firstInvalidField(values) === null

/** Ignore repeat submits while one is in flight; otherwise send or point at the first bad field. */
export const planSubmit = (
  values: Readonly<ContactValues>,
  isSubmitting: boolean
): SubmitPlan => {
  if (isSubmitting) {
    return { kind: 'busy' }
  }
  const field = firstInvalidField(values)
  if (field !== null) {
    return { field, kind: 'invalid' }
  }
  return { kind: 'send' }
}

/** POST the form; resolves to an error message, or null on success. */
export const sendContactForm = async (
  body: string,
  post: (body: string) => Promise<Readonly<{ ok: boolean }>>
): Promise<string | null> => {
  try {
    const response = await post(body)
    if (response.ok) {
      return null
    }
    return SUBMIT_FAILED_MESSAGE
  } catch {
    return NETWORK_ERROR_MESSAGE
  }
}
