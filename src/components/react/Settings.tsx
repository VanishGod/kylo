import { useState } from 'react'
import type { LocaleSetting } from '../../lib/prefs'
import { LOCALE_OPTIONS } from '../../lib/i18n'
import { usePreferences } from './Preferences'
import {
  IconArrowLeft,
  IconDesktop,
  IconGame,
  IconMoon,
  IconSettings,
  IconSun,
} from './icons'
import {
  PAGE_NARROW,
  PAGE_HEADER,
  PAGE_TITLE,
  CARD,
  INPUT,
  LABEL,
  SECTION_TITLE,
  BTN_SECONDARY,
} from '../../lib/ui'

type SettingsProps = {
  onBack: () => void
  onReset: () => void
  hasData: boolean
}

export const Settings = ({ onBack, onReset, hasData }: SettingsProps) => {
  const {
    t,
    theme,
    setTheme,
    localeSetting,
    setLocale,
    systemLocale,
  } = usePreferences()
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetDone, setResetDone] = useState(false)

  const systemLocaleLabel =
    LOCALE_OPTIONS.find(option => option.code === systemLocale)?.label ?? 'English'

  const themes = [
    { id: 'system' as const, label: t('settings.system'), Icon: IconDesktop },
    { id: 'light' as const, label: t('settings.light'), Icon: IconSun },
    { id: 'dark' as const, label: t('settings.dark'), Icon: IconMoon },
    { id: 'pixel' as const, label: t('settings.pixel'), Icon: IconGame },
  ]

  return (
    <div className={PAGE_NARROW}>
      <div className={PAGE_HEADER}>
        <button
          onClick={onBack}
          className='flex min-h-10 items-center gap-2 text-sm text-ink-soft hover:text-ink'
        >
          <IconArrowLeft /> {t('common.back')}
        </button>
        <h2 className={PAGE_TITLE}>{t('settings.title')}</h2>
      </div>
      <p className='text-sm text-ink-soft'>{t('settings.intro')}</p>

      {/* Apariencia */}
      <section className={`${CARD} space-y-3 p-4 md:p-5`}>
        <div className='flex items-center gap-2'>
          <span className='rounded-[8px] border border-line bg-card-soft p-1.5 text-clay-600'>
            <IconSun />
          </span>
          <h3 className={SECTION_TITLE}>{t('settings.appearance')}</h3>
        </div>
        <p className={`${LABEL} mb-0`}>{t('settings.theme')}</p>
        <div className='grid grid-cols-2 gap-2 sm:grid-cols-4' role='group' aria-label={t('settings.theme')}>
          {themes.map(({ id, label, Icon }) => {
            const active = theme === id
            return (
              <button
                key={id}
                type='button'
                onClick={() => setTheme(id)}
                aria-pressed={active}
                className={`flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-[12px] border px-2 text-xs font-semibold transition-all touch-manipulation ${
                  active
                    ? 'border-clay-300 bg-clay-100 text-clay-700'
                    : 'border-line bg-card-soft/60 text-ink-soft hover:border-clay-300 hover:text-ink'
                }`}
              >
                <Icon className='h-5 w-5' />
                {label}
              </button>
            )
          })}
        </div>
        <p className='text-xs leading-relaxed text-ink-muted'>{t('settings.themeHint')}</p>
      </section>

      {/* Idioma */}
      <section className={`${CARD} space-y-3 p-4 md:p-5`}>
        <div className='flex items-center gap-2'>
          <span className='rounded-[8px] border border-line bg-card-soft p-1.5 text-sky-600'>
            <IconSettings />
          </span>
          <h3 className={SECTION_TITLE}>{t('settings.language')}</h3>
        </div>
        <div>
          <label className={LABEL} htmlFor='settings-language'>{t('settings.language')}</label>
          <select
            id='settings-language'
            value={localeSetting}
            onChange={event => setLocale(event.target.value as LocaleSetting)}
            className={INPUT}
          >
            <option value='system'>
              {t('settings.systemLanguage')} · {systemLocaleLabel}
            </option>
            {LOCALE_OPTIONS.map(option => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <p className='text-xs leading-relaxed text-ink-muted'>{t('settings.languageHint')}</p>
      </section>

      {/* Datos */}
      <section className={`${CARD} space-y-3 p-4 md:p-5`}>
        <h3 className={SECTION_TITLE}>{t('settings.data')}</h3>
        <p className='text-xs leading-relaxed text-ink-muted'>{t('settings.storageNote')}</p>
        {confirmReset ? (
          <div className='rounded-[10px] border border-rose-400/30 bg-rose-500/5 p-3'>
            <p className='mb-3 text-sm text-rose-600'>{t('settings.resetConfirm')}</p>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <button
                onClick={() => {
                  setConfirmReset(false)
                  setResetDone(true)
                  onReset()
                }}
                className='inline-flex min-h-11 flex-1 items-center justify-center rounded-[8px] border border-rose-400/50 bg-rose-500/20 px-4 py-2.5 text-sm font-semibold text-rose-600 transition-all hover:bg-rose-500/30 touch-manipulation'
              >
                {t('settings.resetYes')}
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className={`${BTN_SECONDARY} flex-1 px-4 text-sm font-semibold`}
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => {
              setResetDone(false)
              setConfirmReset(true)
            }}
            disabled={!hasData}
            className={`${BTN_SECONDARY} w-full text-rose-600 sm:w-auto ${
              !hasData ? 'cursor-not-allowed opacity-50' : ''
            }`}
          >
            {t('settings.reset')}
          </button>
        )}
        {resetDone && <p className='text-xs font-medium text-sage-600'>{t('settings.resetDone')}</p>}
      </section>

      {/* Acerca de */}
      <section className={`${CARD} space-y-2 p-4 md:p-5`}>
        <h3 className={SECTION_TITLE}>{t('settings.about')}</h3>
        <p className='text-sm leading-relaxed text-ink-soft'>{t('settings.aboutText')}</p>
        <p className='font-mono text-[10px] text-ink-muted'>Kylo · v1.0</p>
      </section>
    </div>
  )
}
