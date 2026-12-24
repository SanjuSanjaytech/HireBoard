import { useEffect, useState } from 'react'
import { ThemeContext } from './ThemeContextValue'

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => {
    try {
      const stored = window.localStorage.getItem('theme')
      if (stored) return stored === 'dark'
    } catch {
      // Theme remains usable even when browser storage is disabled.
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      window.localStorage.setItem('theme', dark ? 'dark' : 'light')
    } catch {
      // The current tab still receives the selected theme.
    }
  }, [dark])

  return (
    <ThemeContext.Provider value={{ dark, toggle: () => setDark(d => !d) }}>
      {children}
    </ThemeContext.Provider>
  )
}
