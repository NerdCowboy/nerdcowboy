import type { ChangeEvent, ComponentProps } from 'react'
import { useCallback, useEffect, useState } from 'react'
import { useMailCheck } from '@qb/use-mailcheck'

import {
  canSubmitContactForm,
  encodeFormBody,
  isValidEmail,
} from '../lib/contactForm'

type FormSubmitHandler = NonNullable<ComponentProps<'form'>['onSubmit']>

const SUBMIT_FAILED_MESSAGE =
  'Something went wrong sending your message. Please try again.'
const NETWORK_ERROR_MESSAGE =
  'Network error — check your connection and try again.'

const postContactForm = async (
  payload: Readonly<Record<string, string>>
): Promise<boolean> => {
  const response = await fetch('/', {
    body: encodeFormBody(payload),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    method: 'POST',
  })
  return response.ok
}

export interface UseContactFormResult {
  name: string
  email: string
  message: string
  isNameDirty: boolean
  isMessageDirty: boolean
  isEmailValid: boolean
  isDoneTypingEmail: boolean
  submitError: string | null
  emailSuggestion: ReturnType<typeof useMailCheck>
  handleNameChange: (event: ChangeEvent<HTMLInputElement>) => void
  handleEmailChange: (event: ChangeEvent<HTMLInputElement>) => void
  handleMessageChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
  applyEmailSuggestion: () => void
  runEmailValidation: () => void
  handleSubmit: FormSubmitHandler
}

export const useContactForm = (): UseContactFormResult => {
  const [name, setName] = useState('')
  const [isNameDirty, setIsNameDirty] = useState(false)
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [isMessageDirty, setIsMessageDirty] = useState(false)
  const [isEmailValid, setIsEmailValid] = useState(false)
  const [validatedEmail, setValidatedEmail] = useState('')
  const [hasValidatedEmail, setHasValidatedEmail] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const emailSuggestion = useMailCheck({ email })

  const isDoneTypingEmail = hasValidatedEmail && validatedEmail === email

  const runEmailValidation = useCallback((): void => {
    setValidatedEmail(email)
    setIsEmailValid(isValidEmail(email))
    setHasValidatedEmail(true)
  }, [email])

  useEffect((): (() => void) => {
    let validateTimer: ReturnType<typeof setTimeout> | null = null
    if (email.length > 0) {
      validateTimer = setTimeout(runEmailValidation, 2000)
    }
    return () => {
      if (validateTimer !== null) {
        clearTimeout(validateTimer)
      }
    }
  }, [email, runEmailValidation])

  const handleNameChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>): void => {
      setName(event.target.value)
      setIsNameDirty(true)
    },
    []
  )

  const handleEmailChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>): void => {
      setEmail(event.target.value)
    },
    []
  )

  const handleMessageChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>): void => {
      setMessage(event.target.value)
      setIsMessageDirty(true)
    },
    []
  )

  const applyEmailSuggestion = useCallback((): void => {
    if (emailSuggestion !== null) {
      setEmail(emailSuggestion.full)
    }
  }, [emailSuggestion])

  const handleSubmit = useCallback<FormSubmitHandler>(
    (event) => {
      event.preventDefault()
      setSubmitError(null)

      const emailOk = isValidEmail(email)
      setValidatedEmail(email)
      setIsEmailValid(emailOk)
      setHasValidatedEmail(true)

      if (!canSubmitContactForm({ email, message, name })) {
        setIsNameDirty(true)
        setIsMessageDirty(true)
        return
      }

      const sendMessage = async (): Promise<void> => {
        const ok = await postContactForm({
          email,
          'form-name': 'contact',
          message,
          name,
        })
        if (ok) {
          globalThis.location.assign('/contact/thanks/')
          return
        }
        setSubmitError(SUBMIT_FAILED_MESSAGE)
      }

      sendMessage().catch(() => {
        setSubmitError(NETWORK_ERROR_MESSAGE)
      })
    },
    [email, message, name]
  )

  return {
    applyEmailSuggestion,
    email,
    emailSuggestion,
    handleEmailChange,
    handleMessageChange,
    handleNameChange,
    handleSubmit,
    isDoneTypingEmail,
    isEmailValid,
    isMessageDirty,
    isNameDirty,
    message,
    name,
    runEmailValidation,
    submitError,
  }
}
