import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
import { Icon, type IconName } from './Icon'

interface Common {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger'
  size?: 'md' | 'sm'
  icon?: IconName
}

export function Button({ variant = 'primary', size = 'md', icon, busy, children, className, disabled, type = 'button', ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button type={type} className={['btn', className].filter(Boolean).join(' ')} data-variant={variant} data-size={size} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {busy ? <span className="spinner" aria-hidden="true" /> : icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  )
}

export function ButtonLink({ variant = 'primary', size = 'md', icon, children, className, ...rest }: Common & LinkProps) {
  return (
    <Link className={['btn', className].filter(Boolean).join(' ')} data-variant={variant} data-size={size} {...rest}>
      {icon && <Icon name={icon} size={16} />}
      {children}
    </Link>
  )
}

export function ExternalButton({ href, variant = 'outline', size = 'md', icon = 'external', children }: Common & { href: string; children: React.ReactNode }) {
  return (
    <a className="btn" data-variant={variant} data-size={size} href={href} target="_blank" rel="noreferrer">
      <Icon name={icon} size={16} />
      {children}
    </a>
  )
}

export function IconButton({ icon, label, tone, ...rest }: { icon: IconName; label: string; tone?: 'danger' } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="icon-button" data-tone={tone} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={16} />
    </button>
  )
}
