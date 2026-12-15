import { createContext, useContext } from 'react'

export const EMAIL = 'intimer.e@gmail.com'
export const SLOGAN = 'Where timing meets opportunity'

// `ready` turns true once the door intro is done (or skipped), which starts the hero animations.
export const SiteContext = createContext({ ready: true })
export const useSite = () => useContext(SiteContext)
