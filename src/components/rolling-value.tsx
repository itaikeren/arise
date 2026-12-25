import NumberFlow, { NumberFlowGroup, type Format } from '@number-flow/react'
import { useState } from 'react'

const AMOUNT: Format = { useGrouping: false, maximumFractionDigits: 1 }
const TWO_DIGITS: Format = { minimumIntegerDigits: 2 }
/** The tens digit of minutes and seconds stops at 5, so 59 rolls straight to 00. */
const SIXTY = { 1: { max: 5 } }
/** Quick enough to keep up with repeated taps and a clock that ticks every second. */
const SPIN = { duration: 600, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }

/** An amount whose digits slide to their new value. */
export function RollingAmount({ value }: { value: number }) {
  return <NumberFlow value={value} locales="en-US" format={AMOUNT} transformTiming={SPIN} />
}

/** The same effect for a duration, as m:ss or h:mm:ss. */
export function RollingClock({ seconds }: { seconds: number }) {
  const total = Math.max(0, Math.floor(seconds))
  // Every part rolls the way the whole clock moves; on its own, :59 → :00 would roll back.
  const [last, setLast] = useState({ total, trend: 1 })
  if (last.total !== total) setLast({ total, trend: Math.sign(total - last.total) })

  const hours = Math.floor(total / 3600)
  const shared = { locales: 'en-US', trend: last.trend, transformTiming: SPIN }
  return (
    // With hours the clock is wider, so it shrinks to stay inside the ring.
    <span style={{ display: 'flex', fontSize: hours > 0 ? '0.75em' : undefined }}>
      <NumberFlowGroup>
        {hours > 0 && <NumberFlow {...shared} value={hours} suffix=":" />}
        <NumberFlow
          {...shared}
          key={hours > 0 ? 'mm' : 'm'}
          value={Math.floor((total % 3600) / 60)}
          format={hours > 0 ? TWO_DIGITS : undefined}
          digits={SIXTY}
        />
        <NumberFlow {...shared} value={total % 60} prefix=":" format={TWO_DIGITS} digits={SIXTY} />
      </NumberFlowGroup>
    </span>
  )
}
