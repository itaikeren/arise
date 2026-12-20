import { motion } from 'motion/react'
import { useMemo } from 'react'
import { encode } from 'uqr'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

function QrCode({ text }: { text: string }) {
  const { size, data } = useMemo(() => encode(text, { ecc: 'M' }), [text])
  const cells: { x: number; y: number }[] = []
  data.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) cells.push({ x, y })
    }),
  )
  return (
    <svg className="gate-qr" viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={`QR code for ${text}`}>
      <rect x="-2" y="-2" width={size + 4} height={size + 4} rx="3" fill="#fff" />
      {cells.map(({ x, y }) => (
        <rect key={`${x}-${y}`} x={x + 0.06} y={y + 0.06} width="0.88" height="0.88" rx="0.22" fill="#0d1119" />
      ))}
    </svg>
  )
}

export function DesktopGate({ onContinue }: { onContinue: () => void }) {
  const url = `${window.location.origin}${window.location.pathname}`
  const host = window.location.host

  return (
    <div className="gate grid-bg">
      <motion.div
        className="gate-card win"
        initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
      >
        <span className="sys">[ System ]</span>
        <h1 className="gate-title">Open Arise on your phone</h1>
        <p className="gate-text">
          Arise is built for iPhone. Scan this with your camera, then in Safari tap Share → Add to Home Screen.
        </p>
        <QrCode text={url} />
        <span className="gate-url">{host}</span>
        <button type="button" className="btn-text" onClick={onContinue}>
          Open here anyway
        </button>
      </motion.div>
    </div>
  )
}
