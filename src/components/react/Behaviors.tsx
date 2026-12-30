import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import BehaviorsJson from '../../mocks/behaviors.json'
import SourcesJson from '../../mocks/sources.json'
import { SPECIES_OPTIONS as ALL_SPECIES } from '../../lib/species'
import { normalizeSpecies, type Pet } from '../../lib/storage'
import { useStoredState } from '../../lib/useStoredState'
import { usePreferences } from './Preferences'
import {
  PAGE,
  PAGE_HEADER,
  PAGE_TITLE,
  CARD,
  CARD_SOFT,
  INPUT,
  CHIP_BASE,
  CHIP_ACTIVE,
  CHIP_IDLE,
  SCROLL_X,
  EMPTY_STATE,
  SECTION_TITLE,
  BTN_SECONDARY,
  BTN_GHOST,
} from '../../lib/ui'
import {
  IconMap,
  IconSearch,
  IconCaretDown,
  IconCaretRight,
  IconBrain,
  IconWarning,
  IconInfo,
  IconCheck,
  IconArrowLeft,
  getAnimalIcon,
} from './icons'

type Urgency = 'normal' | 'consulta' | 'urgente'

type Behavior = {
  id: string
  species: string
  category: string
  name: string
  context: string
  signals: string[]
  meaning: string
  response: string
  avoid?: string
  urgency: Urgency
  source?: string
}

type Source = {
  id: string
  title: string
  publisher: string
  url: string
  topics: string[]
  note?: string
}

type BehaviorsProps = {
  activePet?: Pet | null
  initialQuery?: string
  initialSpecies?: string
  onBack: () => void
  onOpenEntertainment?: (species?: string) => void
}

const BEHAVIORS = BehaviorsJson as Behavior[]
const SOURCES = SourcesJson as Source[]
const SOURCE_BY_ID = new Map(SOURCES.map(source => [source.id, source]))

const SPECIES = ['Todas', ...ALL_SPECIES] as const

const CATEGORY_INFO: Record<string, { description: string }> = {
  'Comunicación': { description: 'Señales, posturas y vocalizaciones' },
  'Vínculo': { description: 'Contacto, confianza y apego' },
  'Juego': { description: 'Caza, energía y aprendizaje' },
  'Estrés y miedo': { description: 'Ansiedad, defensa y refugio' },
  'Descanso': { description: 'Sueño, calor y regulación' },
  'Alimentación': { description: 'Comer, beber y apetito' },
  'Aseo': { description: 'Higiene, pelo y plumaje' },
  'Territorio': { description: 'Espacio, recursos y marcaje' },
  'Exploración': { description: 'Curiosidad y búsqueda' },
  'Salud': { description: 'Señales que piden revisión' },
  'Desarrollo': { description: 'Etapas, cría y muda' },
  'Juego y alegría': { description: 'Saltos, carreras y desahogo' },
  'Dolor y urgencia': { description: 'Señales que requieren ayuda hoy' },
  'Bienestar': { description: 'Calma, descanso y equilibrio' },
  'Estrés y aburrimiento': { description: 'Frustración y falta de estímulo' },
  'Digestión': { description: 'Rumen, heces y apetito' },
  'Reproducción': { description: 'Celo, nido y cría' },
}

const URGENCY_STYLE: Record<Urgency, { labelKey: 'behaviors.urgencyNormal' | 'behaviors.urgencyConsult' | 'behaviors.urgencyUrgent'; badge: string; Icon: typeof IconInfo }> = {
  normal: {
    labelKey: 'behaviors.urgencyNormal',
    badge: 'border-sage-300 bg-sage-50 text-sage-700',
    Icon: IconCheck,
  },
  consulta: {
    labelKey: 'behaviors.urgencyConsult',
    badge: 'border-honey-300 bg-honey-100 text-honey-600',
    Icon: IconInfo,
  },
  urgente: {
    labelKey: 'behaviors.urgencyUrgent',
    badge: 'border-rose-300 bg-rose-100 text-rose-600',
    Icon: IconWarning,
  },
}

const CATEGORIES = Array.from(new Set(BEHAVIORS.map(behavior => behavior.category))).sort(
  (a, b) => a.localeCompare(b, 'es')
)

const SPECIES_ORDER = new Map(SPECIES.map((species, index) => [species, index]))

// 24 fichas por tanda: suficiente para explorar sin llenar la pantalla de golpe.
const VISIBLE_PER_PAGE = 24

function displaySpecies(species?: string): (typeof SPECIES)[number] {
  if (!species) return 'Todas'
  const key = normalizeSpecies(species)
  return SPECIES.find(option => option !== 'Todas' && normalizeSpecies(option) === key) ?? 'Todas'
}

export const Behaviors = ({
  activePet,
  initialQuery,
  initialSpecies,
  onBack,
  onOpenEntertainment,
}: BehaviorsProps) => {
  const { t } = usePreferences()
  const [query, setQuery] = useStoredState('behaviors-query', initialQuery ?? '')
  const [species, setSpecies] = useState<(typeof SPECIES)[number]>(() =>
    initialSpecies ? displaySpecies(initialSpecies) : displaySpecies(activePet?.species)
  )
  const [category, setCategory] = useState('Todas')
  const [visibleCount, setVisibleCount] = useState(VISIBLE_PER_PAGE)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    if (initialQuery !== undefined) setQuery(initialQuery)
  }, [initialQuery, setQuery])

  useEffect(() => {
    if (initialSpecies) setSpecies(displaySpecies(initialSpecies))
  }, [initialSpecies])

  useEffect(() => {
    setVisibleCount(VISIBLE_PER_PAGE)
  }, [query, species, category])

  const speciesCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const behavior of BEHAVIORS) {
      counts.set(behavior.species, (counts.get(behavior.species) ?? 0) + 1)
    }
    return counts
  }, [])

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const behavior of BEHAVIORS) {
      if (species !== 'Todas' && behavior.species !== species) continue
      counts.set(behavior.category, (counts.get(behavior.category) ?? 0) + 1)
    }
    return counts
  }, [species])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = BEHAVIORS.filter(behavior => {
      if (species !== 'Todas' && behavior.species !== species) return false
      if (category !== 'Todas' && behavior.category !== category) return false
      if (!q) return true
      return [
        behavior.name,
        behavior.species,
        behavior.category,
        behavior.context,
        behavior.meaning,
        behavior.response,
        behavior.avoid ?? '',
        ...behavior.signals,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })

    return filtered.sort((a, b) => {
      const speciesDiff =
        (SPECIES_ORDER.get(a.species) ?? 99) - (SPECIES_ORDER.get(b.species) ?? 99)
      if (speciesDiff !== 0) return speciesDiff
      const categoryDiff = a.category.localeCompare(b.category, 'es')
      if (categoryDiff !== 0) return categoryDiff
      return a.name.localeCompare(b.name, 'es')
    })
  }, [query, species, category])

  const visible = results.slice(0, visibleCount)
  const remaining = Math.max(0, results.length - visible.length)
  const hasFilters = query.trim() !== '' || species !== 'Todas' || category !== 'Todas'
  const filteringForActive =
    activePet && species !== 'Todas' && normalizeSpecies(activePet.species) === normalizeSpecies(species)

  const resetFilters = () => {
    setQuery('')
    setSpecies('Todas')
    setCategory('Todas')
    setVisibleCount(VISIBLE_PER_PAGE)
  }

  const selectSpecies = (next: (typeof SPECIES)[number]) => {
    setSpecies(next)
    setCategory('Todas')
    setVisibleCount(VISIBLE_PER_PAGE)
    setOpenId(null)
  }

  const selectCategory = (next: string) => {
    setCategory(current => (current === next ? 'Todas' : next))
    setVisibleCount(VISIBLE_PER_PAGE)
    setOpenId(null)
  }

  return (
    <div className={PAGE}>
      <div className={PAGE_HEADER}>
        <button
          onClick={onBack}
          className='flex min-h-10 items-center gap-2 text-sm text-ink-soft transition-colors hover:text-ink'
        >
          <IconArrowLeft /> {t('common.back')}
        </button>
        <h1 className={PAGE_TITLE}>{t('behaviors.title')}</h1>
      </div>

      <section className={`${CARD} overflow-hidden`}>
        <div className='border-b border-line/70 bg-linear-to-br from-clay-50 via-card to-sage-50 px-4 py-5 sm:px-6'>
          <div className='flex items-start gap-3'>
            <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-clay-200 bg-card text-clay-600'>
              <IconMap className='h-6 w-6' />
            </div>
            <div className='min-w-0'>
              <p className={SECTION_TITLE}>{t('behaviors.map')}</p>
              <h2 className='mt-1 font-serif text-xl font-semibold leading-tight text-ink sm:text-2xl'>
                {t('behaviors.heroTitle')}
              </h2>
              <p className='mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft'>
                {t('behaviors.lead', { count: BEHAVIORS.length })}
              </p>
            </div>
          </div>

          <div className='mt-4 grid grid-cols-3 gap-2'>
            <Stat value={BEHAVIORS.length} label={t('behaviors.cardsStat')} />
            <Stat value={SPECIES.length - 1} label={t('behaviors.speciesStat')} />
            <Stat value={CATEGORIES.length} label={t('behaviors.contextsStat')} />
          </div>
        </div>

        <div className='space-y-4 px-4 py-4 sm:px-6 sm:py-5'>
          <div className='relative'>
            <IconSearch className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted' />
            <input
              value={query}
              onChange={event => {
                setQuery(event.target.value)
                setVisibleCount(VISIBLE_PER_PAGE)
                setOpenId(null)
              }}
              placeholder={t('behaviors.searchPlaceholder')}
              className={`${INPUT} pl-9`}
              aria-label={t('behaviors.searchPlaceholder')}
            />
          </div>

          {filteringForActive && activePet && (
            <p className='text-xs font-medium text-clay-600'>
              {t('behaviors.filteringFor', {
                name: activePet.name,
                species: displaySpecies(activePet.species),
              })}
            </p>
          )}

          <div>
            <p className={`${SECTION_TITLE} mb-2`}>{t('behaviors.speciesLabel')}</p>
            <div className={SCROLL_X}>
              {SPECIES.map(item => {
                const active = species === item
                const count =
                  item === 'Todas' ? BEHAVIORS.length : (speciesCounts.get(item) ?? 0)
                return (
                  <button
                    key={item}
                    type='button'
                    onClick={() => selectSpecies(item)}
                    className={`${CHIP_BASE} ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
                    aria-pressed={active}
                  >
                    {item}
                    <span className={`ml-1.5 text-[10px] ${active ? 'text-clay-600' : 'text-ink-muted'}`}>
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className='mb-2 flex items-end justify-between gap-3'>
              <p className={SECTION_TITLE}>{t('behaviors.contextMap')}</p>
              {category !== 'Todas' && (
                <button
                  type='button'
                  onClick={() => setCategory('Todas')}
                  className='text-[11px] font-semibold text-clay-600 underline decoration-clay-300 underline-offset-2 hover:text-clay-700'
                >
                  {t('common.all')}
                </button>
              )}
            </div>
            <div className='-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0'>
              {CATEGORIES.map(name => {
                const active = category === name
                const count = categoryCounts.get(name) ?? 0
                return (
                  <button
                    key={name}
                    type='button'
                    onClick={() => selectCategory(name)}
                    className={`min-w-[148px] shrink-0 snap-start rounded-[14px] border p-3 text-left transition-all touch-manipulation sm:min-w-0 ${
                      active
                        ? 'border-clay-300 bg-clay-100 shadow-[0_4px_0_rgba(185,111,82,0.12)]'
                        : 'border-line bg-card-soft/70 hover:border-clay-300 hover:bg-card'
                    }`}
                    aria-pressed={active}
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <span className={`text-sm font-semibold ${active ? 'text-clay-700' : 'text-ink'}`}>
                        {name}
                      </span>
                      <span
                        className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          active
                            ? 'border-clay-300 bg-card text-clay-700'
                            : 'border-line bg-card text-ink-muted'
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                    <p className='mt-1 text-[11px] leading-snug text-ink-muted'>
                      {CATEGORY_INFO[name]?.description ?? 'Conducta y contexto'}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          <div className='flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3'>
            <p className='text-xs text-ink-soft'>
              <span className='font-semibold text-ink'>{results.length}</span>{' '}
              <span>
                {t('behaviors.resultCount', { count: results.length }).replace(String(results.length), '').trim()}
              </span>
              {species !== 'Todas' && <span> · {species}</span>}
              {category !== 'Todas' && <span> · {category}</span>}
            </p>
            {hasFilters && (
              <button type='button' onClick={resetFilters} className={`${BTN_GHOST} min-h-8 px-2 text-xs`}>
                {t('behaviors.clearFilters')}
              </button>
            )}
          </div>
        </div>
      </section>

      {results.length === 0 ? (
        <section className={`${CARD_SOFT} p-6`}>
          <p className={EMPTY_STATE}>{t('behaviors.empty')}</p>
          <button type='button' onClick={resetFilters} className={`${BTN_SECONDARY} mx-auto mt-2`}>
            {t('behaviors.showAllBehaviors')}
          </button>
        </section>
      ) : (
        <section className='space-y-2.5'>
          {visible.map(behavior => {
            const open = openId === behavior.id
            const urgency = URGENCY_STYLE[behavior.urgency] ?? URGENCY_STYLE.normal
            const SpeciesIcon = getAnimalIcon(behavior.species)
            const source = behavior.source ? SOURCE_BY_ID.get(behavior.source) : undefined
            return (
              <article
                key={behavior.id}
                className={`overflow-hidden rounded-[16px] border bg-card transition-colors ${
                  open ? 'border-clay-300' : 'border-line hover:border-line-strong'
                }`}
              >
                <button
                  type='button'
                  onClick={() => setOpenId(current => (current === behavior.id ? null : behavior.id))}
                  className='flex w-full items-start gap-3 p-3.5 text-left touch-manipulation sm:p-4'
                  aria-expanded={open}
                  aria-controls={`behavior-${behavior.id}`}
                >
                  <div className='mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-paper-deep text-ink-soft'>
                    <SpeciesIcon className='h-5 w-5' />
                  </div>
                  <div className='min-w-0 flex-1'>
                    <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                      <h3 className='font-serif text-base font-semibold leading-snug text-ink sm:text-lg'>
                        {behavior.name}
                      </h3>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${urgency.badge}`}>
                        <urgency.Icon className='h-3 w-3' />
                        {t(urgency.labelKey)}
                      </span>
                    </div>
                    <div className='mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-muted'>
                      <span className='font-semibold text-ink-soft'>{behavior.species}</span>
                      <span aria-hidden='true'>·</span>
                      <span>{behavior.category}</span>
                    </div>
                    {!open && (
                      <p className='mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-soft'>
                        {behavior.context}
                      </p>
                    )}
                  </div>
                  <span className='mt-1 shrink-0 text-ink-muted'>
                    {open ? <IconCaretDown /> : <IconCaretRight />}
                  </span>
                </button>

                {open && (
                  <div id={`behavior-${behavior.id}`} className='animate-rise border-t border-line/70 px-3.5 pb-4 sm:px-4'>
                    <div className='grid gap-3 pt-3 sm:grid-cols-2'>
                      <Block title={t('behaviors.whenAppears')} Icon={IconInfo}>
                        <p>{behavior.context}</p>
                      </Block>
                      <Block title={t('behaviors.signals')} Icon={IconBrain}>
                        <ul className='space-y-1'>
                          {behavior.signals.map(signal => (
                            <li key={signal} className='flex gap-1.5'>
                              <span className='mt-[7px] h-1 w-1 shrink-0 rounded-full bg-clay-400' aria-hidden='true' />
                              <span>{signal}</span>
                            </li>
                          ))}
                        </ul>
                      </Block>
                      <Block title={t('behaviors.meaning')} Icon={IconBrain}>
                        <p>{behavior.meaning}</p>
                      </Block>
                      <Block title={t('behaviors.whatToDo')} Icon={IconCheck}>
                        <p>{behavior.response}</p>
                      </Block>
                    </div>

                    {behavior.avoid && (
                      <div className='mt-3 rounded-[12px] border border-honey-300 bg-honey-100/70 p-3'>
                        <p className='flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-honey-600'>
                          <IconWarning className='h-3.5 w-3.5' />
                          {t('behaviors.avoid')}
                        </p>
                        <p className='mt-1 text-xs leading-relaxed text-ink-soft'>{behavior.avoid}</p>
                      </div>
                    )}

                    {onOpenEntertainment && (
                      <div className='mt-3'>
                        <button
                          type='button'
                          onClick={() => onOpenEntertainment(behavior.species)}
                          className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                        >
                          {t('behaviors.relatedActivities')}
                        </button>
                      </div>
                    )}

                    <div className='mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2.5 text-[10px] text-ink-muted'>
                      <span className='inline-flex items-center gap-1'>
                        <IconMap className='h-3.5 w-3.5' />
                        {behavior.category}
                      </span>
                      {source && (
                        <a
                          href={source.url}
                          target='_blank'
                          rel='noreferrer'
                          className='underline decoration-line-strong underline-offset-2 transition-colors hover:text-clay-600'
                        >
                          {t('behaviors.source', { publisher: source.publisher })}
                        </a>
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
                {t('behaviors.showing', { shown: visible.length, total: results.length })}
              </p>
              <button
                type='button'
                onClick={() => setVisibleCount(count => count + VISIBLE_PER_PAGE)}
                className={`${BTN_SECONDARY} w-full`}
              >
                {t('behaviors.showMore', { count: remaining })}
              </button>
            </div>
          )}
        </section>
      )}

      <section className={`${CARD_SOFT} p-4 text-xs leading-relaxed text-ink-soft sm:p-5`}>
        <h2 className={`${SECTION_TITLE} mb-2`}>{t('behaviors.guideTitle')}</h2>
        <p>{t('behaviors.guide1')}</p>
        <p className='mt-2'>{t('behaviors.guide2')}</p>
        <p className='mt-3 text-[10px] text-ink-muted'>{t('behaviors.guide3')}</p>
      </section>
    </div>
  )
}

const Stat = ({ value, label }: { value: number; label: string }) => (
  <div className='rounded-[12px] border border-line/80 bg-card/70 px-3 py-2 text-center'>
    <p className='font-serif text-lg font-semibold text-clay-700'>{value}</p>
    <p className='text-[10px] uppercase tracking-wide text-ink-muted'>{label}</p>
  </div>
)

type BlockProps = {
  title: string
  Icon: typeof IconInfo
  children: ReactNode
}

const Block = ({ title, Icon, children }: BlockProps) => (
  <div className='rounded-[12px] border border-line/70 bg-card-soft/60 p-3 text-xs leading-relaxed text-ink-soft'>
    <p className='mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-ink-muted'>
      <Icon className='h-3.5 w-3.5 text-clay-500' />
      {title}
    </p>
    {children}
  </div>
)
