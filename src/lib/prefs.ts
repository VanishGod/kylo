import type { Locale } from './i18n'

export type ThemeMode = 'system' | 'light' | 'dark' | 'pixel'
export type ResolvedTheme = 'light' | 'dark' | 'pixel'
export type LocaleSetting = 'system' | Locale

export type Prefs = {
  theme: ThemeMode
  locale: LocaleSetting
}

export const PREFS_KEY = 'kylo_prefs_v1'
export const PREFS_EVENT = 'kylo:prefs'

export const DEFAULT_PREFS: Prefs = { theme: 'system', locale: 'system' }

export function loadPrefs(): Prefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<Prefs>
    const theme: ThemeMode =
      parsed.theme === 'light' ||
      parsed.theme === 'dark' ||
      parsed.theme === 'pixel' ||
      parsed.theme === 'system'
        ? parsed.theme
        : 'system'
    const locale: LocaleSetting =
      typeof parsed.locale === 'string' && parsed.locale.length > 0
        ? (parsed.locale as LocaleSetting)
        : 'system'
    return { theme, locale }
  } catch {
    return DEFAULT_PREFS
  }
}

export function savePrefs(prefs: Prefs): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    window.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail: prefs }))
  } catch {
    // Almacenamiento lleno o bloqueado: la app sigue funcionando en memoria.
  }
}

/** Resuelve el tema efectivo aplicando la preferencia del sistema. */
export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'light') return 'light'
  if (mode === 'dark') return 'dark'
  if (mode === 'pixel') return 'pixel'
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * Aplica el tema al documento y devuelve el tema efectivo. También ajusta
 * `color-scheme` para que los controles nativos (selects, scrollbars) y la
 * barra del navegador acompañen a la paleta.
 */
export function applyTheme(mode: ThemeMode): ResolvedTheme {
  if (typeof document === 'undefined') return 'light'
  const resolved = resolveTheme(mode)
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.classList.toggle('pixel', resolved === 'pixel')
  root.dataset.theme = resolved
  root.style.colorScheme = resolved === 'light' ? 'light' : 'dark'

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute(
      'content',
      resolved === 'pixel' ? '#10101f' : resolved === 'dark' ? '#211a15' : '#f7efe2'
    )
  }
  return resolved
}
