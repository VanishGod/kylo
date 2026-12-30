import { useRef, useState } from 'react'
import type { AppData } from '../../lib/storage'
import type { LocaleSetting } from '../../lib/prefs'
import { LOCALE_OPTIONS, localeCoverage } from '../../lib/i18n'
import {
  downloadFile,
  exportDataJson,
  exportFoodsCsv,
  hasBackup,
  parseImportedData,
  restoreBackup,
} from '../../lib/backup'
import { usePreferences } from './Preferences'
import {
  IconArrowLeft,
  IconDesktop,
  IconMoon,
  IconSettings,
  IconSun,
  IconCheck,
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
  data: AppData
  onReplaceData: (next: AppData) => void
  onBack: () => void
  onReset: () => void
  hasData: boolean
}

export const Settings = ({
  data,
  onReplaceData,
  onBack,
  onReset,
  hasData,
}: SettingsProps) => {
  const {
    t,
    theme,
    setTheme,
    locale,
    localeSetting,
    setLocale,
    systemLocale,
  } = usePreferences()
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const [dataMessage, setDataMessage] = useState<string | null>(null)
  const [dataError, setDataError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const systemLocaleLabel =
    LOCALE_OPTIONS.find(option => option.code === systemLocale)?.label ?? 'English'

  const themes = [
    { id: 'system' as const, label: t('settings.system'), Icon: IconDesktop },
    { id: 'light' as const, label: t('settings.light'), Icon: IconSun },
    { id: 'dark' as const, label: t('settings.dark'), Icon: IconMoon },
  ]

  const handleExportJson = () => {
    const date = new Date().toISOString().slice(0, 10)
    downloadFile(`kylo-copia-${date}.json`, exportDataJson(data), 'application/json')
    setDataError(null)
    setDataMessage(t('profile.exportDone'))
  }

  const handleExportCsv = () => {
    const date = new Date().toISOString().slice(0, 10)
    downloadFile(`kylo-comidas-${date}.csv`, exportFoodsCsv(data.foods, data.pets), 'text/csv')
    setDataError(null)
    setDataMessage(t('profile.exportDone'))
  }

  const handleImportFile = async (file: File) => {
    try {
      const raw = await file.text()
      const imported = parseImportedData(raw)
      const confirmed =
        typeof window === 'undefined' || window.confirm(t('settings.importConfirm'))
      if (!confirmed) return
      onReplaceData(imported)
      setDataError(null)
      setDataMessage(t('settings.importDone'))
    } catch (error) {
      setDataMessage(null)
      setDataError(
        t('settings.importError', {
          message: error instanceof Error ? error.message : String(error),
        })
      )
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleRestoreBackup = () => {
    if (!hasBackup()) {
      setDataMessage(null)
      setDataError(t('settings.restoreUnavailable'))
      return
    }
    const restored = restoreBackup()
    if (!restored) {
      setDataMessage(null)
      setDataError(t('settings.restoreUnavailable'))
      return
    }
    onReplaceData(restored)
    setDataError(null)
    setDataMessage(t('settings.restoreDone'))
  }

  const coverage = localeCoverage(locale)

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
        <div className='grid grid-cols-1 gap-2 min-[360px]:grid-cols-3' role='group' aria-label={t('settings.theme')}>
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
        <p className='text-xs font-medium text-ink-soft'>
          {t('settings.languageCoverage', { percent: coverage })}
        </p>
      </section>

      {/* Datos y copia de seguridad */}
      <section className={`${CARD} space-y-3 p-4 md:p-5`}>
        <h3 className={SECTION_TITLE}>{t('settings.exportTitle')}</h3>
        <p className='text-xs leading-relaxed text-ink-muted'>{t('settings.storageNote')}</p>
        <p className='text-xs leading-relaxed text-ink-muted'>{t('settings.dataHint')}</p>
        <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
          <button
            type='button'
            onClick={handleExportJson}
            className={`${BTN_SECONDARY} text-xs`}
          >
            {t('settings.exportJson')}
          </button>
          <button
            type='button'
            onClick={handleExportCsv}
            disabled={data.foods.length === 0}
            className={`${BTN_SECONDARY} text-xs disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {t('settings.exportCsv')}
          </button>
          <button
            type='button'
            onClick={() => fileInputRef.current?.click()}
            className={`${BTN_SECONDARY} text-xs`}
          >
            {t('settings.import')}
          </button>
          <button
            type='button'
            onClick={handleRestoreBackup}
            className={`${BTN_SECONDARY} text-xs`}
          >
            {t('settings.restoreBackup')}
          </button>
          <input
            ref={fileInputRef}
            type='file'
            accept='application/json,.json'
            className='hidden'
            onChange={event => {
              const file = event.target.files?.[0]
              if (file) void handleImportFile(file)
            }}
          />
        </div>
        {dataMessage && (
          <p className='flex items-center gap-1.5 text-xs font-medium text-sage-600'>
            <IconCheck /> {dataMessage}
          </p>
        )}
        {dataError && (
          <p className='rounded-[10px] border border-rose-300 bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-600'>
            {dataError}
          </p>
        )}
      </section>

      {/* Datos: restablecer */}
      <section className={`${CARD} space-y-3 p-4 md:p-5`}>
        <h3 className={SECTION_TITLE}>{t('settings.data')}</h3>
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
