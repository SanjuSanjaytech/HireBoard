import { useContext } from 'react'
import { ProfileContext } from '../context/ProfileContextValue'

export function useProfile() {
  const profile = useContext(ProfileContext)
  if (!profile) throw new Error('useProfile must be used inside ProfileProvider.')
  return profile
}
