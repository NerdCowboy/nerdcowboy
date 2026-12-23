import type { ReactElement } from 'react'

import type { ContactField } from '../lib/contactForm'

import { hasText } from '../lib/contactForm'
import { useContactForm } from './useContactForm'
import styles from './ContactForm.module.css'

const submitLabels = {
  idle: 'Send Message',
  sending: 'Sending…',
} as const

interface FieldErrorProps {
  message: string
  title: string
}

const FieldError = function FieldError({
  message,
  title,
}: FieldErrorProps): ReactElement {
  return (
    <div className={styles.error}>
      <p className={styles.errorTitle}>{title}</p>
      <p>{message}</p>
    </div>
  )
}

export const ContactForm = function ContactForm(): ReactElement {
  const {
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
  } = useContactForm()

  const nameInvalid = isNameDirty && !hasText(name)
  const emailInvalid = isDoneTypingEmail && !isEmailValid
  const messageInvalid = isMessageDirty && !hasText(message)
  // Only the focused field's error is live; on a failed submit focus moves to the
  // first invalid field, which reads its error through aria-describedby.
  const liveFor = (field: ContactField): 'off' | 'polite' => {
    if (focusedField === field) {
      return 'polite'
    }
    return 'off'
  }
  let submitLabel: string = submitLabels.idle
  if (isSubmitting) {
    submitLabel = submitLabels.sending
  }

  return (
    <form
      action="/contact/thanks/"
      className={styles.form}
      data-netlify="true"
      data-netlify-honeypot="bot-field"
      method="post"
      name="contact"
      noValidate={isHydrated}
      onSubmit={handleSubmit}
      ref={formRef}
    >
      <input name="form-name" type="hidden" value="contact" />
      <p hidden>
        <label htmlFor="bot-field">
          Don’t fill this out: <input id="bot-field" name="bot-field" />
        </label>
      </p>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="name">
          Name
        </label>
        <input
          aria-describedby="name-error"
          aria-invalid={nameInvalid}
          autoComplete="name"
          className={styles.input}
          id="name"
          name="name"
          onBlur={handleFieldBlur}
          onChange={handleNameChange}
          onFocus={handleFieldFocus}
          required
          type="text"
          value={name}
        />
        <div aria-live={liveFor('name')} id="name-error">
          {nameInvalid && (
            <FieldError
              message="I’d like to know who I’m talking to."
              title="You got a name there, pardner?"
            />
          )}
        </div>
      </div>

      <div className={styles.field}>
        <div className={styles.labelRow}>
          <label className={styles.label} htmlFor="email">
            Email
          </label>
          <div aria-live="polite">
            {isDoneTypingEmail && isEmailValid && emailSuggestion !== null && (
              <div className={styles.emailSuggestion}>
                <button
                  className={styles.suggestionButton}
                  onClick={applyEmailSuggestion}
                  type="button"
                >
                  Did you mean {emailSuggestion.full}?
                </button>
              </div>
            )}
          </div>
        </div>
        <input
          aria-describedby="email-error"
          aria-invalid={emailInvalid}
          autoComplete="email"
          className={styles.input}
          id="email"
          name="email"
          onBlur={runEmailValidation}
          onChange={handleEmailChange}
          onFocus={handleFieldFocus}
          required
          type="email"
          value={email}
        />
        <div aria-live={liveFor('email')} id="email-error">
          {emailInvalid && (
            <FieldError
              message="You need a valid email address so I can email you back."
              title="Slow down there, pardner!"
            />
          )}
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="message">
          Message
        </label>
        <textarea
          aria-describedby="message-error"
          aria-invalid={messageInvalid}
          className={styles.input}
          id="message"
          name="message"
          onBlur={handleFieldBlur}
          onChange={handleMessageChange}
          onFocus={handleFieldFocus}
          required
          rows={10}
          value={message}
        />
        <div aria-live={liveFor('message')} id="message-error">
          {messageInvalid && (
            <FieldError
              message="If you want to send me a message, you need to write one."
              title="Got something to say?"
            />
          )}
        </div>
      </div>

      {submitError !== null && (
        <div className={styles.error} role="alert">
          <p className={styles.errorTitle}>Whoa there</p>
          <p>{submitError}</p>
        </div>
      )}

      <button
        aria-busy={isSubmitting}
        aria-disabled={isSubmitting}
        className={styles.submit}
        type="submit"
      >
        {submitLabel}
      </button>
    </form>
  )
}
