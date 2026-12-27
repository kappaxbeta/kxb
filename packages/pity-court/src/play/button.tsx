import type { ButtonHTMLAttributes } from 'react'
import styles from './button.module.css'

/** The two buttons of the court: the one thing to do now, and everything else. */
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'big' | 'quiet' }

export function Button({ kind = 'quiet', className = '', ...rest }: Props) {
  return <button type="button" className={`${styles.button} ${styles[kind]} ${className}`} {...rest} />
}
