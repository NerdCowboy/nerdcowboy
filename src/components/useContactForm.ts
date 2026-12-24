import type { ChangeEvent, ComponentProps, FocusEvent, RefObject } from 'react'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useMailCheck } from '@qb/use-mailcheck'

import type { ContactField } from '../lib/contactForm'

import {
  encodeFormData,
  isValidEmail,
  NETWORK_ERROR_MESSAGE,
  planSubmit,
  sendContactForm,
  toContactField,
} from '../lib/contactForm'

type FormSubmitHandler = NonNullable<ComponentProps<'form'>['onSubmit']>

const postContactForm = async (body: string): Promise<Response> =>
  await fetch('/', {
    body,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    method: 'POST',
  })

const unsubscribe = (): void => {
  /* nothing to clean up */
}
const subscribeToNothing = (): (() => void) => unsubscribe
const isClient = (): boolean => true
const isServer = (): boolean => false

export interface UseContactFormResult {
  formRef: RefObject<HTMLFormElement | null>
  isHydrated: boolean
  focusedField: ContactField | null
  name: string
  email: string
  message: string
  isNameDirty: boolean
  isMessageDirty: boolean
  isEmailValid: boolean
  isDoneTypingEmail: boolean
  isSubmitting: boolean
  submitError: string | null
  emailSuggestion: ReturnType<typeof useMailCheck>
  handleNameChange: (event: ChangeEvent<HTMLInputElement>) => void
  handleEmailChange: (event: ChangeEvent<HTMLInputElement>) => void
  handleMessageChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
  handleFieldFocus: (
    event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void
  handleFieldBlur: () => void
  applyEmailSuggestion: () => void
  runEmailValidation: () => void
  handleSubmit: FormSubmitHandler
}

export const useContactForm = (): UseContactFormResult => {
  const formRef = useRef<HTMLFormElement>(null)
  const [focusedField, setFocusedField] = useState<ContactField | null>(null)
  const [name, setName] = useState('')
  const [isNameDirty, setIsNameDirty] = useState(false)
  const [email, setEmail] = useState('')
  const [isEmailDirty, setIsEmailDirty] = useState(false)
  const [message, setMessage] = useState('')
  const [isMessageDirty, setIsMessageDirty] = useState(false)
  const [isEmailValid, setIsEmailValid] = useState(false)
  const [validatedEmail, setValidatedEmail] = useState('')
  const [hasValidatedEmail, setHasValidatedEmail] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [invalidSubmitCount, setInvalidSubmitCount] = useState(0)
  const submittingRef = useRef(false)
  const emailSuggestion = useMailCheck({ email })

  const isDoneTypingEmail = hasValidatedEmail && validatedEmail === email

  // False in the server HTML and during hydration, so no-JS visitors keep native validation.
  const isHydrated = useSyncExternalStore(
    subscribeToNothing,
    isClient,
    isServer
  )

  useEffect(() => {
    const form = formRef.current
    if (invalidSubmitCount === 0 || form === null) {
      return
    }
    const firstInvalid = form.querySelector<HTMLElement>(
      '[aria-invalid="true"]'
    )
    if (firstInvalid !== null) {
      firstInvalid.focus()
    }
  }, [invalidSubmitCount])

  const validateEmail = useCallback((value: string): void => {
    setValidatedEmail(value)
    setIsEmailValid(isValidEmail(value))
    setHasValidatedEmail(true)
  }, [])

  const runEmailValidation = useCallback((): void => {
    setFocusedField(null)
    if (isEmailDirty) {
      validateEmail(email)
    }
  }, [email, isEmailDirty, validateEmail])

  const handleFieldFocus = useCallback(
    (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
      setFocusedField(toContactField(event.currentTarget.name))
    },
    []
  )

  const handleFieldBlur = useCallback((): void => {
    setFocusedField(null)
  }, [])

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
      setIsEmailDirty(true)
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
      const plan = planSubmit({ email, message, name }, submittingRef.current)
      if (plan.kind === 'busy') {
        return
      }
      setSubmitError(null)
      setIsEmailDirty(true)
      validateEmail(email)

      if (plan.kind === 'invalid') {
        setIsNameDirty(true)
        setIsMessageDirty(true)
        setInvalidSubmitCount((count) => count + 1)
        return
      }

      const body = encodeFormData(new FormData(event.currentTarget))
      const stopSubmitting = (errorMessage: string): void => {
        submittingRef.current = false
        setIsSubmitting(false)
        setSubmitError(errorMessage)
      }
      const sendMessage = async (): Promise<void> => {
        const error = await sendContactForm(body, postContactForm)
        if (error === null) {
          globalThis.location.assign('/contact/thanks/')
          return
        }
        stopSubmitting(error)
      }

      submittingRef.current = true
      setIsSubmitting(true)
      sendMessage().catch(() => {
        stopSubmitting(NETWORK_ERROR_MESSAGE)
      })
    },
    [email, message, name, validateEmail]
  )

  return {
    applyEmailSuggestion,
    email,
    emailSuggestion,
    focusedField,
    formRef,
    handleEmailChange,
    handleFieldBlur,
    handleFieldFocus,
    handleMessageChange,
    handleNameChange,
    handleSubmit,
    isDoneTypingEmail,
    isEmailValid,
    isHydrated,
    isMessageDirty,
    isNameDirty,
    isSubmitting,
    message,
    name,
    runEmailValidation,
    submitError,
  }
}
