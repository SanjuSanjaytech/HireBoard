import { useEffect, useState } from 'react'

export default function ProfileAvatar({ src, name, className = 'h-10 w-10', label }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  const initials = (name || 'HireBoard')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase()

  return src && !failed ? (
    <img
      src={src}
      alt={label || `${name || 'Profile'} photo`}
      className={`${className} shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15`}
      onError={() => setFailed(true)}
    />
  ) : (
    <span
      aria-label={label || `${name || 'Profile'} initials`}
      role="img"
      className={`${className} grid shrink-0 place-items-center rounded-full bg-cobalt-100 text-xs font-bold tracking-wide text-cobalt-900 ring-1 ring-cobalt-200 dark:bg-cobalt-900 dark:text-cobalt-100 dark:ring-cobalt-700`}
    >
      {initials || 'HB'}
    </span>
  )
}
