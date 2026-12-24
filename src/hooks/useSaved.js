import { useContext } from 'react'
import { SavedContext } from '../context/SavedContextValue'

export const useSaved = () => useContext(SavedContext)
