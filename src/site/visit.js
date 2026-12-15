// Per-visit choices for the public site, worked out once when the page loads.
//  - Theme: the same 3-day rotation as the rest of the site.
//  - Homepage: alternates between A and C on each new visit (first visit is random)
//    and stays the same while someone clicks around.
//  - House animations: the door intro and the homepage house rotate through
//    blueprint, brick and silhouette, and are never the same style on one visit.

const store = (get) => ({
  get: (k) => { try { return get().getItem(k) } catch { return null } },
  set: (k, v) => { try { get().setItem(k, String(v)) } catch { /* storage blocked */ } },
})
const LS = store(() => localStorage)
const SS = store(() => sessionStorage)

export const THEMES = ['warmEarth', 'deepForest', 'desertClay']
export const theme = THEMES[Math.floor(Date.now() / 86400000) % 3]

const STYLES = ['blueprint', 'brick', 'silhouette']

function pickHome() {
  const seen = SS.get('site-home')
  if (seen === 'a' || seen === 'c') return seen
  const last = LS.get('site-last-home')
  const next = last === 'a' ? 'c' : last === 'c' ? 'a' : (Math.random() < 0.5 ? 'a' : 'c')
  LS.set('site-last-home', next)
  SS.set('site-home', next)
  return next
}

function pickIntroIndex() {
  const seen = SS.get('site-intro-idx')
  if (seen !== null && STYLES[+seen]) return +seen
  const next = ((+LS.get('site-intro-last') || 0) + 1) % 3
  LS.set('site-intro-last', next)
  SS.set('site-intro-idx', next)
  return next
}

export const home = pickHome()
const idx = pickIntroIndex()

// C's homepage is itself a blueprint drawing, so a C visit never opens with the blueprint door.
export const introStyle = home === 'c' && STYLES[idx] === 'blueprint' ? STYLES[(idx + 1) % 3] : STYLES[idx]
export const heroStyle = STYLES[(STYLES.indexOf(introStyle) + 1) % 3]

const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// The door intro plays once per visit, and only when the visit starts on the homepage,
// so residents going straight to sign-in are never held up by it.
export function shouldPlayIntro(pathname) {
  if (reduceMotion || SS.get('site-intro-seen')) return false
  return pathname === '/' || pathname === '/home'
}
export function markIntroSeen() { SS.set('site-intro-seen', '1') }
