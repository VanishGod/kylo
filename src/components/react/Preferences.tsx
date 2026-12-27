import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import {
  detectLocale,
  isRtl,
  translate,
  type Locale,
  type TranslationKey,
} from '../../lib/i18n'
import {
  applyTheme,
  loadPrefs,
  savePrefs,
  type LocaleSetting,
  type ResolvedTheme,
  type ThemeMode,
} from '../../lib/prefs'

type PreferencesContextValue = {
  locale: Locale
  localeSetting: LocaleSetting
  systemLocale: Locale
  setLocale: (locale: LocaleSetting) => void
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
  theme: ThemeMode
  resolvedTheme: ResolvedTheme
  setTheme: (theme: ThemeMode) => void
  dir: 'ltr' | 'rtl'
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

export const PreferencesProvider = ({ children }: { children: ReactNode }) => {
  const [localeSetting, setLocaleSetting] = useState<LocaleSetting>('system')
  const [systemLocale, setSystemLocale] = useState<Locale>('es')
  const [theme, setThemeState] = useState<ThemeMode>('system')
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('light')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const prefs = loadPrefs()
    setLocaleSetting(prefs.locale)
    setSystemLocale(detectLocale())
    setThemeState(prefs.theme)
    setResolvedTheme(applyTheme(prefs.theme))
    setReady(true)
  }, [])

  const locale: Locale = localeSetting === 'system' ? systemLocale : localeSetting
  const dir = isRtl(locale) ? 'rtl' : 'ltr'

  // Mantiene <html lang/dir> y la copia persistida en sincronía.
  useEffect(() => {
    if (!ready || typeof document === 'undefined') return
    document.documentElement.lang = locale
    document.documentElement.dir = dir
    savePrefs({ theme, locale: localeSetting })
  }, [ready, locale, dir, theme, localeSetting])

  // Aplica el tema y escucha los cambios del sistema cuando toca.
  useEffect(() => {
    if (!ready) return
    setResolvedTheme(applyTheme(theme))
    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setResolvedTheme(applyTheme('system'))
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [ready, theme])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
    [locale]
  )

  const setLocale = useCallback((next: LocaleSetting) => setLocaleSetting(next), [])
  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), [])

  const value = useMemo<PreferencesContextValue>(
    () => ({
      locale,
      localeSetting,
      systemLocale,
      setLocale,
      t,
      theme,
      resolvedTheme,
      setTheme,
      dir,
    }),
    [locale, localeSetting, systemLocale, setLocale, t, theme, resolvedTheme, setTheme, dir]
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext)
  if (!context) {
    throw new Error('usePreferences debe usarse dentro de <PreferencesProvider>')
  }
  return context
}
