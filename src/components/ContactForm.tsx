import type { ReactElement } from 'react'
import { motion } from 'framer-motion'

import { Button } from './library/Button'
import { PhoneLink } from './PhoneLink'
import { useContactForm } from './useContactForm'
import styles from '../pages/contact/styles.module.scss'

const animateSuggestion = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
}

const animateInputError = {
  hidden: { opacity: 0, y: -20 },
  visible: { opacity: 1, y: 0 },
}

const gotchaFieldStyle = { display: 'none' } as const
const submitButtonStyle = { display: 'flex', margin: 'auto' } as const

export const ContactForm = function ContactForm(): ReactElement {
  const {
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
  } = useContactForm()

  return (
    <div className="textWidth">
      <form
        action="/contact/thanks/"
        data-netlify="true"
        data-netlify-honeypot="bot-field"
        method="post"
        name="contact"
        onSubmit={handleSubmit}
      >
        <input name="form-name" type="hidden" value="contact" />
        <p hidden>
          <label htmlFor="bot-field">
            Don’t fill this out: <input name="bot-field" />
          </label>
        </p>
        <div className="mbl">
          <label className={styles.label} htmlFor="name">
            Name
            <input
              className={styles.input}
              id="name"
              name="name"
              onChange={handleNameChange}
              type="text"
              value={name}
            />
          </label>
          {isNameDirty && name.length === 0 && (
            <motion.div
              animate="visible"
              className={styles.error}
              initial="hidden"
              variants={animateInputError}
            >
              <h4 className="mbn mts">You got a name there, pardner?</h4>
              <p>I&apos;d like to know who I&apos;m talking to.</p>
            </motion.div>
          )}
        </div>

        <div className="mbl">
          <label className={styles.label} htmlFor="email">
            <div>
              <span>Email</span>
              {isDoneTypingEmail &&
                isEmailValid &&
                emailSuggestion !== null && (
                  <motion.div
                    animate="visible"
                    className={styles.emailSuggestion}
                    initial="hidden"
                    variants={animateSuggestion}
                  >
                    <button
                      className={styles.suggestionButton}
                      onClick={applyEmailSuggestion}
                      type="button"
                    >
                      Did you mean {emailSuggestion.full}?
                    </button>
                  </motion.div>
                )}
            </div>
            <input
              className={styles.input}
              id="email"
              name="email"
              onBlur={runEmailValidation}
              onChange={handleEmailChange}
              type="email"
              value={email}
            />
          </label>
          {isDoneTypingEmail && !isEmailValid && (
            <motion.div
              animate="visible"
              className={styles.error}
              initial="hidden"
              variants={animateInputError}
            >
              <h4 className="mbn mts">Slow down there, pardner!</h4>
              <p>You need a valid email address so I can email you back.</p>
            </motion.div>
          )}
        </div>

        <div className="mbl">
          <label className={styles.label} htmlFor="message">
            Message
            <textarea
              className={styles.input}
              id="message"
              name="message"
              onChange={handleMessageChange}
              rows={10}
              value={message}
            />
          </label>
          {isMessageDirty && message.length === 0 && (
            <motion.div
              animate="visible"
              className={styles.error}
              initial="hidden"
              variants={animateInputError}
            >
              <h4 className="mbn mts">Got something to say?</h4>
              <p>If you want to send me a message, you need to write one.</p>
            </motion.div>
          )}
        </div>

        <input
          name="_subject"
          type="hidden"
          value="New message from NerdCowboy.com"
        />
        <input name="_gotcha" style={gotchaFieldStyle} type="text" />

        {submitError !== null && (
          <div className={styles.error} role="alert">
            <h4 className="mbn mts">Whoa there</h4>
            <p>{submitError}</p>
          </div>
        )}

        <Button style={submitButtonStyle} type="submit" variant="primary">
          Send Message
        </Button>
      </form>

      <p className={styles.phoneCTA}>
        Or text/call me <PhoneLink className={styles.footerPhoneLink} />
      </p>
    </div>
  )
}
