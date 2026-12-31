import { useEffect, useMemo, useState } from 'react'
import type { ComponentType, SVGProps } from 'react'
import EntertainmentJson from '../../mocks/entertainment.json'
import { SPECIES_OPTIONS as ALL_SPECIES } from '../../lib/species'
import { localizeCategory, localizeSpecies } from '../../lib/i18n'
import { newId, normalizeSpecies, type AppData, type Pet } from '../../lib/storage'
import { useStoredState } from '../../lib/useStoredState'
import { usePreferences } from './Preferences'
import {
  IconGame,
  IconPuzzle,
  IconNose,
  IconRun,
  IconUsers,
  IconMoon,
  IconBrush,
  IconShuffle,
  IconClock,
  IconShield,
  IconCaretDown,
  IconSparkles,
  IconPaw,
  IconCheck,
} from './icons'
import {
  PAGE,
  PAGE_TITLE,
  CARD,
  INPUT,
  CHIP_BASE,
  CHIP_ACTIVE,
  CHIP_IDLE,
  SCROLL_X,
  EMPTY_STATE,
  SECTION_TITLE,
  BTN_SECONDARY,
} from '../../lib/ui'

type Energy = 'baja' | 'media' | 'alta'

type Activity = {
  id: string
  name: string
  species: string[]
  category: string
  energy: Energy
  duration: number
  materials: string[]
  benefits: string[]
  steps: string[]
  safety: string
}

type EntertainmentProps = {
  data: AppData
  update: (updater: (prev: AppData) => AppData) => void
  activePet?: Pet | null
  initialQuery?: string
  initialSpecies?: string
  onOpenBehaviors?: (species?: string) => void
}

const ACTIVITIES = EntertainmentJson as Activity[]

const SPECIES_OPTIONS = ['Todas', ...ALL_SPECIES] as const
const ENERGY_OPTIONS: { id: 'Todas' | Energy; labelKey: 'entertainment.allEnergy' | 'entertainment.energyLow' | 'entertainment.energyMedium' | 'entertainment.energyHigh' }[] = [
  { id: 'Todas', labelKey: 'entertainment.allEnergy' },
  { id: 'baja', labelKey: 'entertainment.energyLow' },
  { id: 'media', labelKey: 'entertainment.energyMedium' },
  { id: 'alta', labelKey: 'entertainment.energyHigh' },
]

const ENERGY_KEYS: Record<Energy, 'entertainment.energyLow' | 'entertainment.energyMedium' | 'entertainment.energyHigh'> = {
  baja: 'entertainment.energyLow',
  media: 'entertainment.energyMedium',
  alta: 'entertainment.energyHigh',
}

const ENERGY_STYLES: Record<Energy, string> = {
  baja: 'bg-sky-100 border-sky-300 text-sky-600',
  media: 'bg-honey-100 border-honey-300 text-honey-600',
  alta: 'bg-clay-100 border-clay-300 text-clay-700',
}

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

const CATEGORY_ICONS: Record<string, IconComponent> = {
  'Juego mental': IconPuzzle,
  Olfato: IconNose,
  Movimiento: IconRun,
  'Juego social': IconUsers,
  Agilidad: IconRun,
  Relajación: IconMoon,
  Sensorial: IconSparkles,
  DIY: IconBrush,
}

const VISIBLE_PER_PAGE = 18

function displaySpecies(species?: string): (typeof SPECIES_OPTIONS)[number] {
  if (!species) return 'Todas'
  const key = normalizeSpecies(species)
  return SPECIES_OPTIONS.find(option => option !== 'Todas' && normalizeSpecies(option) === key) ?? 'Todas'
}

/**
 * Biblioteca de juegos y actividades agrupada por especie, categoría y nivel
 * de energía. Cada ficha explica materiales, pasos y precauciones.
 */
export const Entertainment = ({
  data,
  update,
  activePet,
  initialQuery,
  initialSpecies,
  onOpenBehaviors,
}: EntertainmentProps) => {
  const { t } = usePreferences()
  const [query, setQuery] = useStoredState('entertainment-query', initialQuery ?? '')
  const [species, setSpecies] = useState<(typeof SPECIES_OPTIONS)[number]>(() =>
    initialSpecies ? displaySpecies(initialSpecies) : displaySpecies(activePet?.species)
  )
  const [category, setCategory] = useState('Todas')
  const [energy, setEnergy] = useState<'Todas' | Energy>('Todas')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [visibleCount, setVisibleCount] = useState(VISIBLE_PER_PAGE)
  const [loggedMessage, setLoggedMessage] = useState<string | null>(null)

  useEffect(() => {
    if (initialQuery !== undefined) setQuery(initialQuery)
  }, [initialQuery, setQuery])

  useEffect(() => {
    if (initialSpecies) setSpecies(displaySpecies(initialSpecies))
  }, [initialSpecies])

  useEffect(() => {
    setVisibleCount(VISIBLE_PER_PAGE)
  }, [query, species, category, energy])

  const categories = useMemo(
    () => ['Todas', ...Array.from(new Set(ACTIVITIES.map(item => item.category))).sort()],
    []
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ACTIVITIES.filter(item => {
      if (species !== 'Todas' && !item.species.includes(species)) return false
      if (category !== 'Todas' && item.category !== category) return false
      if (energy !== 'Todas' && item.energy !== energy) return false
      if (!q) return true
      const haystack = [
        item.name,
        item.category,
        localizeCategory(item.category, t),
        item.safety,
        ...item.benefits,
        ...item.materials,
        ...item.steps,
        ...item.species,
        ...item.species.map(value => localizeSpecies(value, t)),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [query, species, category, energy, t])

  const visible = results.slice(0, visibleCount)
  const remaining = Math.max(0, results.length - visible.length)
  const hasFilters =
    query.trim() !== '' || species !== 'Todas' || category !== 'Todas' || energy !== 'Todas'
  const filteringForActive =
    activePet && species !== 'Todas' && normalizeSpecies(activePet.species) === normalizeSpecies(species)

  const clearFilters = () => {
    setQuery('')
    setSpecies('Todas')
    setCategory('Todas')
    setEnergy('Todas')
  }

  const surprise = () => {
    const pool = results.length > 0 ? results : ACTIVITIES
    const pick = pool[Math.floor(Math.random() * pool.length)]
    if (!pick) return
    setExpandedId(pick.id)
    requestAnimationFrame(() => {
      document
        .getElementById(`activity-${pick.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  const logActivity = (activity: Activity) => {
    if (!activePet) return
    update(prev => ({
      ...prev,
      activityLogs: [
        ...prev.activityLogs,
        {
          id: newId(),
          petId: activePet.id,
          activityId: activity.id,
          name: activity.name,
          date: new Date().toISOString(),
        },
      ],
    }))
    setLoggedMessage(t('entertainment.logged', { name: activePet.name }))
  }

  return (
    <div className={PAGE}>
      <div className='flex items-start gap-3'>
        <span className='p-2.5 rounded-[12px] bg-clay-500/15 border border-clay-400/40 text-clay-600'>
          <IconGame className='w-6 h-6' />
        </span>
        <div className='min-w-0'>
          <h1 className={PAGE_TITLE}>{t('entertainment.title')}</h1>
          <p className='text-sm text-ink-soft'>
            {t('entertainment.subtitle', { count: ACTIVITIES.length })}
          </p>
        </div>
      </div>

      <div className='p-3 rounded-[10px] border border-clay-400/25 bg-clay-400/10 text-clay-700 text-xs leading-relaxed flex items-start gap-2'>
        <IconSparkles className='shrink-0 mt-0.5 text-clay-600' />
        <span>{t('entertainment.intro')}</span>
      </div>

      <div className='space-y-3'>
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={t('entertainment.searchPlaceholder')}
          className={INPUT}
          aria-label={t('entertainment.searchPlaceholder')}
        />

        {filteringForActive && activePet && (
          <p className='text-xs font-medium text-clay-600'>
            {t('entertainment.filteringFor', {
              name: activePet.name,
              species: localizeSpecies(displaySpecies(activePet.species), t),
            })}
          </p>
        )}

        <div>
          <p className='mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted'>
            {t('entertainment.species')}
          </p>
          <div className={SCROLL_X}>
            {SPECIES_OPTIONS.map(option => (
              <button
                key={option}
                type='button'
                onClick={() => setSpecies(option)}
                className={`${CHIP_BASE} ${species === option ? CHIP_ACTIVE : CHIP_IDLE}`}
                aria-pressed={species === option}
              >
                {option === 'Todas' ? t('common.all') : localizeSpecies(option, t)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className='mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted'>
            {t('entertainment.activityType')}
          </p>
          <div className={SCROLL_X}>
            {categories.map(option => (
              <button
                key={option}
                type='button'
                onClick={() => setCategory(option)}
                className={`${CHIP_BASE} ${category === option ? CHIP_ACTIVE : CHIP_IDLE}`}
                aria-pressed={category === option}
              >
                {option === 'Todas' ? t('common.all') : localizeCategory(option, t)}
              </button>
            ))}
          </div>
        </div>

        <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
          <div className={`${SCROLL_X} flex-1`}>
            {ENERGY_OPTIONS.map(option => (
              <button
                key={option.id}
                type='button'
                onClick={() => setEnergy(option.id)}
                className={`${CHIP_BASE} ${
                  energy === option.id
                    ? option.id === 'Todas'
                      ? 'bg-line-strong/20 border-line-strong/50 text-ink-soft'
                      : ENERGY_STYLES[option.id]
                    : CHIP_IDLE
                }`}
                aria-pressed={energy === option.id}
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>
          <button
            type='button'
            onClick={surprise}
            className='inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-clay-400/40 bg-clay-500/15 px-4 text-xs font-semibold text-clay-600 transition-all hover:bg-clay-500/25 touch-manipulation'
          >
            <IconShuffle />
            {t('entertainment.surprise')}
          </button>
        </div>
      </div>

      {loggedMessage && (
        <p className='rounded-[10px] border border-sage-300 bg-sage-50 px-3 py-2 text-xs font-medium text-sage-700'>
          {loggedMessage}
        </p>
      )}

      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-xs text-ink-muted'>
          {t('entertainment.resultCount', { count: results.length })}
          {hasFilters ? t('entertainment.resultFiltered') : ''}
        </p>
        {hasFilters && (
          <button
            type='button'
            onClick={clearFilters}
            className='-mr-2 inline-flex min-h-9 items-center rounded-[6px] px-2 text-xs font-medium text-clay-600 transition-colors hover:bg-clay-500/10 hover:text-clay-600 touch-manipulation'
          >
            {t('behaviors.clearFilters')}
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <div className='text-center'>
          <p className={EMPTY_STATE}>{t('entertainment.noResults')}</p>
          <button
            type='button'
            onClick={clearFilters}
            className='mt-1 text-xs font-medium text-clay-600 hover:text-clay-600'
          >
            {t('entertainment.allActivities')}
          </button>
        </div>
      ) : (
        <div className='space-y-3'>
          {visible.map(activity => {
            const open = expandedId === activity.id
            const CategoryIcon = CATEGORY_ICONS[activity.category] ?? IconGame
            return (
              <article
                key={activity.id}
                id={`activity-${activity.id}`}
                className={`${CARD} overflow-hidden scroll-mt-4 transition-all ${
                  open ? 'border-clay-400/40 bg-card/70' : 'hover:border-line-strong'
                }`}
              >
                <button
                  type='button'
                  onClick={() => setExpandedId(open ? null : activity.id)}
                  className='flex w-full items-start gap-3 p-3.5 text-left md:p-4'
                  aria-expanded={open}
                >
                  <span className='mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-line bg-card-soft text-clay-600'>
                    <CategoryIcon className='h-5 w-5' />
                  </span>
                  <span className='min-w-0 flex-1'>
                    <span className='block text-sm font-semibold leading-snug text-ink md:text-base'>
                      {activity.name}
                    </span>
                    <span className='mt-1.5 flex flex-wrap items-center gap-1.5'>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${ENERGY_STYLES[activity.energy]}`}
                      >
                        <IconPaw className='h-3 w-3' />
                        {t('entertainment.energy', { level: t(ENERGY_KEYS[activity.energy]).toLowerCase() })}
                      </span>
                      <span className='inline-flex items-center gap-1 rounded-full border border-line bg-card-soft px-2 py-0.5 text-[10px] font-medium text-ink-soft'>
                        <IconClock />
                        {activity.duration} min
                      </span>
                      <span className='rounded-full border border-line bg-card-soft/60 px-2 py-0.5 text-[10px] font-medium text-ink-soft'>
                        {localizeCategory(activity.category, t)}
                      </span>
                      {activity.species.map(itemSpecies => (
                        <span
                          key={itemSpecies}
                          className='rounded-full border border-line bg-card-soft/60 px-2 py-0.5 text-[10px] font-medium text-ink-soft'
                        >
                          {localizeSpecies(itemSpecies, t)}
                        </span>
                      ))}
                    </span>
                  </span>
                  <IconCaretDown
                    className={`mt-1 shrink-0 text-ink-soft transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {open && (
                  <div className='space-y-4 border-t border-line/50 px-3.5 pb-4 pt-3.5 md:px-4'>
                    <div>
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>{t('entertainment.materials')}</h3>
                      <div className='flex flex-wrap gap-1.5'>
                        {activity.materials.map(material => (
                          <span
                            key={material}
                            className='rounded-[6px] border border-line bg-card-soft/80 px-2 py-1 text-xs text-ink-soft'
                          >
                            {material}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>{t('entertainment.howToPlay')}</h3>
                      <ol className='space-y-1.5'>
                        {activity.steps.map((step, index) => (
                          <li key={step} className='flex gap-2 text-sm leading-relaxed text-ink-soft'>
                            <span className='mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-clay-500/15 text-[10px] font-bold text-clay-600'>
                              {index + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div>
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>{t('entertainment.benefits')}</h3>
                      <div className='flex flex-wrap gap-1.5'>
                        {activity.benefits.map(benefit => (
                          <span
                            key={benefit}
                            className='rounded-full border border-clay-400/25 bg-clay-500/10 px-2 py-1 text-xs text-clay-700'
                          >
                            {benefit}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className='flex items-start gap-2 rounded-[8px] border border-honey-300 bg-honey-100/70 p-2.5 text-xs leading-relaxed text-ink-soft'>
                      <IconShield className='mt-0.5 shrink-0 text-honey-600' />
                      <span>
                        <strong className='font-semibold text-honey-600'>{t('entertainment.safety')}</strong>
                        {activity.safety}
                      </span>
                    </div>

                    <div className='flex flex-wrap gap-2'>
                      {activePet && (
                        <button
                          type='button'
                          onClick={() => logActivity(activity)}
                          className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                        >
                          <IconCheck /> {t('entertainment.logDone')} · {activePet.name}
                        </button>
                      )}
                      {onOpenBehaviors && (
                        <button
                          type='button'
                          onClick={() => onOpenBehaviors(activity.species[0])}
                          className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                        >
                          {t('entertainment.relatedBehaviors')}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            )
          })}

          {remaining > 0 && (
            <div className='space-y-1.5 pt-1'>
              <p className='text-center text-[11px] text-ink-muted'>
                {visible.length} / {results.length}
              </p>
              <button
                type='button'
                onClick={() => setVisibleCount(count => count + VISIBLE_PER_PAGE)}
                className={`${BTN_SECONDARY} w-full`}
              >
                {t('entertainment.showMore', { count: remaining })}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
