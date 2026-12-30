import { useEffect, useState } from 'react'
import type { ComponentType, SVGProps } from 'react'
import type { TranslationKey } from '../../lib/i18n'
import { usePreferences } from './Preferences'
import catalogCounts from 'virtual:kylo-catalogs'
import {
  IconHome,
  IconPaw,
  IconFood,
  IconHealth,
  IconSettings,
  IconGame,
  IconCare,
  IconMap,
  IconClose,
  IconClock,
} from './icons'

export type NavView =
  | 'home'
  | 'pets'
  | 'petProfile'
  | 'food'
  | 'health'
  | 'behaviors'
  | 'entertainment'
  | 'reminders'
  | 'search'
  | 'settings'

type NavProps = {
  view: NavView
  onViewChange: (view: NavView) => void
  dueReminders?: number
}

type NavItem = {
  id: NavView
  labelKey: TranslationKey
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

const DESKTOP_NAV_ITEMS: NavItem[] = [
  { id: 'home', labelKey: 'nav.home', Icon: IconHome },
  { id: 'pets', labelKey: 'nav.pets', Icon: IconPaw },
  { id: 'food', labelKey: 'nav.food', Icon: IconFood },
  { id: 'health', labelKey: 'nav.health', Icon: IconHealth },
  { id: 'behaviors', labelKey: 'nav.behaviors', Icon: IconMap },
  { id: 'entertainment', labelKey: 'nav.entertainment', Icon: IconGame },
  { id: 'reminders', labelKey: 'nav.reminders', Icon: IconClock },
  { id: 'settings', labelKey: 'nav.settings', Icon: IconSettings },
]

const MOBILE_NAV_ITEMS: NavItem[] = [
  { id: 'home', labelKey: 'nav.home', Icon: IconHome },
  { id: 'pets', labelKey: 'nav.pets', Icon: IconPaw },
]

const CARE_ITEMS = [
  {
    id: 'food' as const,
    labelKey: 'nav.food' as TranslationKey,
    descriptionKey: 'home.foodDesc' as TranslationKey,
    Icon: IconFood,
  },
  {
    id: 'health' as const,
    labelKey: 'nav.health' as TranslationKey,
    descriptionKey: 'home.healthDesc' as TranslationKey,
    Icon: IconHealth,
  },
  {
    id: 'behaviors' as const,
    labelKey: 'nav.behaviors' as TranslationKey,
    descriptionKey: 'home.behaviorsDesc' as TranslationKey,
    Icon: IconMap,
  },
  {
    id: 'entertainment' as const,
    labelKey: 'nav.entertainment' as TranslationKey,
    descriptionKey: 'home.entertainmentDesc' as TranslationKey,
    Icon: IconGame,
  },
  {
    id: 'reminders' as const,
    labelKey: 'nav.reminders' as TranslationKey,
    descriptionKey: 'reminders.subtitle' as TranslationKey,
    Icon: IconClock,
  },
]

const navItemClass = (active: boolean) =>
  `relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[10px] px-1 py-1.5 text-[10px] font-medium transition-all touch-manipulation md:flex-none md:flex-row md:gap-1.5 md:px-2.5 md:py-2.5 md:text-xs ${
    active
      ? 'border border-clay-300 bg-clay-100 text-clay-700'
      : 'border border-transparent text-ink-soft hover:bg-card-soft hover:text-ink'
  }`

/**
 * Mobile-first: en pantallas pequeñas el nav es una barra fija en la parte
 * inferior con Inicio, Mascotas, Cuidados y Ajustes. "Cuidados" despliega
 * Comida, Salud, Conducta, Entretenimiento y Recordatorios. En md+ se muestra
 * la píldora superior completa con todas las secciones.
 */
export const Nav = ({ view, onViewChange, dueReminders = 0 }: NavProps) => {
  const { t } = usePreferences()
  const [careOpen, setCareOpen] = useState(false)

  const isActive = (id: NavView) =>
    view === id || (id === 'pets' && view === 'petProfile')
  const careActive = CARE_ITEMS.some(item => item.id === view)

  useEffect(() => {
    setCareOpen(false)
  }, [view])

  useEffect(() => {
    if (!careOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCareOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [careOpen])

  const navigate = (next: NavView) => {
    setCareOpen(false)
    onViewChange(next)
  }

  return (
    <>
      {careOpen && (
        <button
          type='button'
          aria-label={t('nav.care')}
          onClick={() => setCareOpen(false)}
          className='fixed inset-0 z-10 bg-ink/20 backdrop-blur-[2px] md:hidden'
        />
      )}

      <nav
        aria-label={t('nav.home')}
        className='fixed inset-x-0 bottom-0 z-20 border-t border-line/60 bg-paper px-2 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 backdrop-blur-md md:static md:inset-auto md:flex md:justify-center md:border-y md:bg-paper md:px-0 md:py-1'
      >
        {careOpen && (
          <div
            id='care-menu'
            className='absolute inset-x-0 bottom-full mb-2 px-3 md:hidden'
          >
            <div
              role='menu'
              aria-label={t('nav.care')}
              className='rounded-[16px] border border-line bg-card p-2 shadow-[0_18px_44px_rgba(90,64,45,0.18)]'
            >
              <div className='flex items-center justify-between px-2 pb-2 pt-1'>
                <p className='text-[10px] font-semibold uppercase tracking-wider text-ink-muted'>
                  {t('nav.care')}
                </p>
                <button
                  type='button'
                  onClick={() => setCareOpen(false)}
                  className='flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-ink-muted transition-colors hover:bg-card-soft hover:text-ink touch-manipulation'
                  aria-label={t('common.close')}
                >
                  <IconClose />
                </button>
              </div>
              <div className='grid grid-cols-2 gap-1.5'>
                {CARE_ITEMS.map(item => {
                  const active = view === item.id
                  const count =
                    item.id === 'health'
                      ? catalogCounts.counts.health
                      : item.id === 'behaviors'
                        ? catalogCounts.counts.behaviors
                        : item.id === 'entertainment'
                          ? catalogCounts.counts.entertainment
                          : item.id === 'reminders'
                            ? dueReminders
                            : 0
                  return (
                    <button
                      key={item.id}
                      type='button'
                      role='menuitem'
                      onClick={() => navigate(item.id)}
                      className={`flex flex-col items-center gap-1 rounded-[12px] border px-2 py-3 text-center transition-all touch-manipulation ${
                        item.id === 'reminders'
                          ? 'col-span-2 w-[calc(50%-0.1875rem)] justify-self-center'
                          : ''
                      } ${
                        active
                          ? 'border-clay-300 bg-clay-100 text-clay-700'
                          : 'border-line bg-card-soft/60 text-ink-soft hover:border-clay-300 hover:bg-card-soft'
                      }`}
                    >
                      <item.Icon className='h-5 w-5' />
                      <span className='text-[11px] font-semibold leading-tight'>
                        {t(item.labelKey)}
                      </span>
                      <span className='hidden text-[9px] leading-tight text-ink-muted min-[360px]:block'>
                        {item.id === 'reminders' && count > 0
                          ? `${count} ${t('home.dueReminder').toLowerCase()}`
                          : t(item.descriptionKey, { count })}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Barra móvil: 4 accesos con Cuidados agrupando las secciones */}
        <div className='flex justify-around gap-0.5 md:hidden'>
          {MOBILE_NAV_ITEMS.map(item => {
            const active = isActive(item.id)
            return (
              <button
                key={item.id}
                type='button'
                onClick={() => navigate(item.id)}
                className={navItemClass(active)}
                aria-pressed={active}
                aria-current={active ? 'page' : undefined}
              >
                <item.Icon
                  className={`h-5 w-5 ${active ? 'text-clay-600' : 'text-ink-muted'}`}
                />
                <span>{t(item.labelKey)}</span>
              </button>
            )
          })}

          <button
            type='button'
            onClick={() => setCareOpen(open => !open)}
            className={navItemClass(careActive)}
            aria-pressed={careActive}
            aria-expanded={careOpen}
            aria-controls='care-menu'
            aria-haspopup='menu'
          >
            <IconCare
              className={`h-5 w-5 ${careActive ? 'text-clay-600' : 'text-ink-muted'}`}
            />
            <span>{t('nav.care')}</span>
            {dueReminders > 0 && (
              <span className='absolute right-1.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white'>
                {dueReminders}
              </span>
            )}
          </button>

          <button
            type='button'
            onClick={() => navigate('settings')}
            className={navItemClass(isActive('settings'))}
            aria-pressed={isActive('settings')}
            aria-current={isActive('settings') ? 'page' : undefined}
          >
            <IconSettings
              className={`h-5 w-5 ${isActive('settings') ? 'text-clay-600' : 'text-ink-muted'}`}
            />
            <span>{t('nav.settings')}</span>
          </button>
        </div>

        {/* Nav de escritorio: todas las secciones en una píldora */}
        <div className='hidden md:flex md:items-center md:gap-0.5 md:rounded-[12px] md:border md:border-line md:bg-card md:px-1 md:py-1 md:shadow-[0_6px_20px_rgba(90,64,45,0.08)]'>
          {DESKTOP_NAV_ITEMS.map(item => {
            const active = isActive(item.id)
            return (
              <button
                key={item.id}
                type='button'
                onClick={() => navigate(item.id)}
                className={`${navItemClass(active)} relative`}
                aria-pressed={active}
                aria-current={active ? 'page' : undefined}
              >
                <item.Icon
                  className={`h-5 w-5 ${active ? 'text-clay-600' : 'text-ink-muted'}`}
                />
                <span>{t(item.labelKey)}</span>
                {item.id === 'reminders' && dueReminders > 0 && (
                  <span className='absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white'>
                    {dueReminders}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}
