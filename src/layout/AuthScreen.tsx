import type { ReactNode } from 'react'
import { env } from '../config/env'
import { Asterisk, Logo } from '../ui/Brand'

export function AuthScreen({ title, lede, children }: { title: string; lede: string; children: ReactNode }) {
  return (
    <main className="auth">
      <section className="auth-brand" aria-hidden="true">
        <Logo className="auth-logo" />
        <Asterisk className="auth-asterisk" />
        <p className="auth-headline">
          The studio
          <br />
          behind the
          <br />
          <span className="accent">portfolio.</span>
        </p>
        <p className="eyebrow">Projects · Content · Messages</p>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <Logo className="auth-logo-small" />
          <p className="eyebrow">REEM Admin</p>
          <h1>{title}</h1>
          <p className="page-lede">{lede}</p>
          {children}
          <a className="auth-back" href={env.portfolioUrl}>
            Back to reem-samy.com
          </a>
        </div>
      </section>
    </main>
  )
}
