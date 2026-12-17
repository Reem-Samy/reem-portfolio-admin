import { REEM_LOGO_COLORS, REEM_LOGO_ORANGE_PATH, REEM_LOGO_PATH, REEM_LOGO_VIEWBOX as BOX } from './reemLogo'

export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`${BOX.x} ${BOX.y} ${BOX.width} ${BOX.height}`} role="img" aria-label="Reem">
      <path d={REEM_LOGO_PATH} fill={REEM_LOGO_COLORS.white} fillRule="evenodd" />
      <path d={REEM_LOGO_ORANGE_PATH} fill={REEM_LOGO_COLORS.orange} fillRule="evenodd" />
    </svg>
  )
}

export function Asterisk({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-40 -40 80 80" aria-hidden="true">
      <path d="M-4.2 0.4L4.2-0.4L0.4-36.2L-7.9-35.4ZM-3.2-2.8L3.2 2.8L24.8-22.1L18.5-27.7ZM-0.1-4.2L0.1 4.2L37.1 2.9L36.8-5.5ZM2.8-3.2L-2.8 3.2L22.9 25.5L28.4 19.1ZM4.2-0.1L-4.2 0.1L-2.9 36.1L5.5 35.8ZM3.1 2.8L-3.1-2.8L-25.2 21.7L-19 27.3ZM-0.1 4.2L0.1-4.2L-34.9-4.8L-35.1 3.6ZM-3 2.9L3-2.9L-20.6-27.4L-26.6-21.5ZM11.5 4.8L4.8 11.5H-4.8L-11.5 4.8V-4.8L-4.8-11.5H4.8L11.5-4.8Z" />
    </svg>
  )
}
