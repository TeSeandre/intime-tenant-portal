import { createContext, createElement, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const uid = session?.user?.id ?? null
  useEffect(() => {
    let alive = true
    const timer = setTimeout(() => { if (alive) { setReady(true); setProfileError('Session lookup timed out') } }, 15000)
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!alive) return
      clearTimeout(timer)
      setSession(next); setReady(true)
      if (!next) { setProfile(null); setProfileError(null); setProfileLoading(false) }
    })
    return () => { alive = false; clearTimeout(timer); listener.subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    if (!uid) return
    let alive = true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    async function load() {
      setProfileLoading(true); setProfileError(null)
      try {
        const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).abortSignal(controller.signal).single()
        if (error || !data || !['tenant','admin'].includes(data.role)) throw new Error('Account profile unavailable')
        if (alive) setProfile(data)
      } catch (error) {
        if (alive) { setProfile(null); setProfileError(error.message || 'Account profile unavailable') }
      } finally { clearTimeout(timer); if (alive) setProfileLoading(false) }
    }
    load()
    return () => { alive = false; controller.abort(); clearTimeout(timer) }
  }, [uid, attempt])
  const retryProfile = useCallback(() => { setProfileError(null); setAttempt(x => x + 1) }, [])
  const signIn = useCallback(async (email,password) => {
    const {data,error} = await supabase.auth.signInWithPassword({email,password})
    if (error) throw error
    return data
  }, [])
  const signOut = useCallback(async () => {
    const {error} = await supabase.auth.signOut()
    if (error) throw error
  }, [])
  const activeProfile = uid && profile?.id === uid ? profile : null
  const loading = !ready || (!!uid && (profileLoading || (!activeProfile && !profileError)))
  return createElement(AuthContext.Provider, {value:{session,user:session?.user??null,profile:activeProfile,role:activeProfile?.role??null,isAdmin:activeProfile?.role==='admin',isTenant:activeProfile?.role==='tenant',loading,profileError,retryProfile,signIn,signOut}}, children)
}
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is required')
  return value
}
