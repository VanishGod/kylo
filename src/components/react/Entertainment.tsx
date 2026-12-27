import { useMemo, useState } from 'react'
import type { ComponentType, SVGProps } from 'react'
import EntertainmentJson from '../../mocks/entertainment.json'
import { SPECIES_OPTIONS as ALL_SPECIES } from '../../lib/species'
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
} from './icons'
import {
  PAGE,
  PAGE_HEADER,
  PAGE_TITLE,
  CARD,
  INPUT,
  CHIP_BASE,
  CHIP_ACTIVE,
  CHIP_IDLE,
  SCROLL_X,
  EMPTY_STATE,
  SECTION_TITLE,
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

const ACTIVITIES = EntertainmentJson as Activity[]

const SPECIES_OPTIONS = ['Todas', ...ALL_SPECIES] as const
const ENERGY_OPTIONS: { id: 'Todas' | Energy; label: string }[] = [
  { id: 'Todas', label: 'Toda energía' },
  { id: 'baja', label: 'Baja' },
  { id: 'media', label: 'Media' },
  { id: 'alta', label: 'Alta' },
]

const ENERGY_LABEL: Record<Energy, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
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

/**
 * Biblioteca de juegos y actividades agrupada por especie, categoría y nivel
 * de energía. Cada ficha explica materiales, pasos y precauciones.
 */
export const Entertainment = () => {
  const { t } = usePreferences()
  const [query, setQuery] = useState('')
  const [species, setSpecies] = useState<(typeof SPECIES_OPTIONS)[number]>('Todas')
  const [category, setCategory] = useState('Todas')
  const [energy, setEnergy] = useState<'Todas' | Energy>('Todas')
  const [expandedId, setExpandedId] = useState<string | null>(null)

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
        item.safety,
        ...item.benefits,
        ...item.materials,
        ...item.steps,
        ...item.species,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [query, species, category, energy])

  const hasFilters =
    query.trim() !== '' || species !== 'Todas' || category !== 'Todas' || energy !== 'Todas'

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
          placeholder='Buscar juegos, materiales o beneficios (ej: olfato, túnel, relajación…)'
          className={INPUT}
          aria-label='Buscar actividades de entretenimiento'
        />

        <div>
          <p className='mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted'>
            Especie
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
                {option}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className='mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted'>
            Tipo de actividad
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
                {option}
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
                {option.id === 'Todas' ? t('entertainment.allEnergy') : option.label}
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

      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-xs text-ink-muted'>
          {results.length} actividad{results.length !== 1 ? 'es' : ''}
          {hasFilters ? ' con los filtros actuales' : ' disponibles'}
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
          <p className={EMPTY_STATE}>
            {t('entertainment.noResults')}
          </p>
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
          {results.map(activity => {
            const open = expandedId === activity.id
            const CategoryIcon = CATEGORY_ICONS[activity.category] ?? IconGame
            return (
              <article
                key={activity.id}
                id={`activity-${activity.id}`}
                className={`${CARD} overflow-hidden scroll-mt-4 transition-all ${
                  open
                    ? 'border-clay-400/40 bg-card/70'
                    : 'hover:border-line-strong'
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
                        Energía {ENERGY_LABEL[activity.energy].toLowerCase()}
                      </span>
                      <span className='inline-flex items-center gap-1 rounded-full border border-line bg-card-soft px-2 py-0.5 text-[10px] font-medium text-ink-soft'>
                        <IconClock />
                        {activity.duration} min
                      </span>
                      <span className='rounded-full border border-line bg-card-soft/60 px-2 py-0.5 text-[10px] font-medium text-ink-soft'>
                        {activity.category}
                      </span>
                      {activity.species.map(itemSpecies => (
                        <span
                          key={itemSpecies}
                          className='rounded-full border border-line bg-card-soft/60 px-2 py-0.5 text-[10px] font-medium text-ink-soft'
                        >
                          {itemSpecies}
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
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>Materiales</h3>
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
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>Cómo jugar</h3>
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
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>Beneficios</h3>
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
                        <strong className='font-semibold text-honey-600'>Seguridad: </strong>
                        {activity.safety}
                      </span>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
