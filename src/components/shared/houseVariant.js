const VARIANTS = ["blueprint", "brick", "silhouette"]

export function getSessionVariant() {
  const key = "houseVariantIndex"
  const current = parseInt(sessionStorage.getItem(key) ?? "-1", 10)
  const next = (current + 1) % VARIANTS.length
  sessionStorage.setItem(key, String(next))
  return VARIANTS[next]
}

