import { useEffect, useMemo, useState } from 'react'
import HealthJson from '../../mocks/health.json'
import { SPECIES_OPTIONS as ALL_SPECIES } from '../../lib/species'
import { localizeCategory, localizeSpecies } from '../../lib/i18n'
import {
  newId,
  normalizeSpecies,
  type AppData,
  type HealthEpisode,
} from '../../lib/storage'
import { useStoredState } from '../../lib/useStoredState'
import type { NavView } from './Nav'
import { usePreferences } from './Preferences'
import { IconHealth, IconCaretDown, IconInfo, IconPlus, IconTrash } from './icons'
import {
  PAGE,
  PAGE_TITLE,
  CHIP_BASE,
  CHIP_ACTIVE,
  CHIP_IDLE,
  INPUT,
  SCROLL_X,
  EMPTY_STATE,
  SECTION_TITLE,
  BTN_SECONDARY,
} from '../../lib/ui'

type HealthCondition = {
  id: string
  name: string
  species: string[]
  category: string
  urgency: 1 | 2 | 3 | 4
  description: string
  symptoms: string[]
  homeTreatment: string
  vetAttention: 'no' | 'consulta' | 'urgente' | 'emergencia'
  prevention?: string
}

type HealthProps = {
  data: AppData
  update: (updater: (prev: AppData) => AppData) => void
  activePetId: string | null
  initialQuery?: string
  initialSpecies?: string
  onOpenSection: (view: NavView, opts?: { params?: { query?: string; species?: string } }) => void
  onOpenFood: (petId: string) => void
}

const CONDITIONS = HealthJson as HealthCondition[]

const SPECIES_OPTIONS = ['Todas', ...ALL_SPECIES] as const
const URGENCY_LEVELS = [1, 2, 3, 4] as const
type UrgencyLevel = (typeof URGENCY_LEVELS)[number]

const URGENCY_BADGE: Record<UrgencyLevel, string> = {
  1: 'bg-clay-100 border-clay-300 text-clay-700',
  2: 'bg-honey-100 border-honey-300 text-honey-600',
  3: 'bg-rose-100 border-rose-300 text-rose-500',
  4: 'bg-rose-100 border-rose-400 text-rose-600',
}

const VET_BADGE: Record<HealthCondition['vetAttention'], string> = {
  no: 'bg-card-soft border-line-strong text-ink-soft',
  consulta: 'bg-sky-100 border-sky-300 text-sky-600',
  urgente: 'bg-honey-100 border-honey-300 text-honey-600',
  emergencia: 'bg-rose-100 border-rose-400 text-rose-600',
}

const CONDITIONS_PER_PAGE = 20

function displaySpecies(species: string): string {
  const key = normalizeSpecies(species)
  return SPECIES_OPTIONS.find(option => normalizeSpecies(option) === key) ?? species
}

/**
 * Biblioteca de salud: enfermedades y afecciones de mascotas con búsqueda por
 * nombre, descripción y síntomas, filtros por especie y nivel de urgencia,
 * orientador por síntomas, episodios por mascota y paginación del listado.
 */
export const Health = ({
  data,
  update,
  activePetId,
  initialQuery,
  initialSpecies,
  onOpenSection,
  onOpenFood,
}: HealthProps) => {
  const { t } = usePreferences()
  const activePet = data.pets.find(pet => pet.id === activePetId) ?? null
  const defaultSpecies = initialSpecies
    ? displaySpecies(initialSpecies)
    : activePet
      ? displaySpecies(activePet.species)
      : 'Todas'
  const [query, setQuery] = useStoredState('health-query', initialQuery ?? '')
  const [species, setSpecies] = useState<string>(defaultSpecies)
  const [urgency, setUrgency] = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [mode, setMode] = useState<'library' | 'triage'>('library')
  const [visibleCount, setVisibleCount] = useState(CONDITIONS_PER_PAGE)
  const [category, setCategory] = useState('Todas')
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([])
  const [triageQuery, setTriageQuery] = useState('')
  const [showAllSymptoms, setShowAllSymptoms] = useState(false)
  const [episodeNote, setEpisodeNote] = useState('')
  const [episodeMessage, setEpisodeMessage] = useState<string | null>(null)

  useEffect(() => {
    if (initialQuery !== undefined) setQuery(initialQuery)
  }, [initialQuery, setQuery])

  useEffect(() => {
    if (initialSpecies) setSpecies(displaySpecies(initialSpecies))
  }, [initialSpecies])

  const categories = useMemo(
    () => Array.from(new Set(CONDITIONS.map(c => c.category))).sort(),
    []
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CONDITIONS.filter(c => {
      if (species !== 'Todas' && !c.species.includes(species) && !c.species.includes('Todas')) return false
      if (urgency !== 0 && c.urgency !== urgency) return false
      if (category !== 'Todas' && c.category !== category) return false
      if (!q) return true
      const haystack = [c.name, c.description, c.category, ...c.symptoms].join(' ').toLowerCase()
      return haystack.includes(q)
    }).sort((a, b) => b.urgency - a.urgency || a.name.localeCompare(b.name, 'es'))
  }, [query, species, urgency, category])

  const speciesConditions = useMemo(
    () =>
      CONDITIONS.filter(
        c => species === 'Todas' || c.species.includes(species) || c.species.includes('Todas')
      ),
    [species]
  )

  const symptomCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const condition of speciesConditions) {
      for (const symptom of condition.symptoms) {
        counts.set(symptom, (counts.get(symptom) ?? 0) + 1)
      }
    }
    return Array.from(counts.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')
    )
  }, [speciesConditions])

  const symptomFilter = triageQuery.trim().toLowerCase()
  const filteredSymptoms = symptomFilter
    ? symptomCounts.filter(([symptom]) => symptom.toLowerCase().includes(symptomFilter))
    : symptomCounts
  const shownSymptoms =
    showAllSymptoms || symptomFilter ? filteredSymptoms : filteredSymptoms.slice(0, 36)

  const triageResults = useMemo(() => {
    if (selectedSymptoms.length === 0) return []
    return speciesConditions
      .map(condition => ({
        condition,
        matched: selectedSymptoms.filter(symptom => condition.symptoms.includes(symptom)).length,
      }))
      .filter(item => item.matched > 0)
      .sort(
        (a, b) =>
          b.matched - a.matched ||
          b.condition.urgency - a.condition.urgency ||
          a.condition.name.localeCompare(b.condition.name, 'es')
      )
      .map(item => item.condition)
  }, [selectedSymptoms, speciesConditions])

  const displayedResults = mode === 'triage' ? triageResults : results
  const shownResults = displayedResults.slice(0, visibleCount)
  const remaining = Math.max(0, displayedResults.length - shownResults.length)

  useEffect(() => {
    setVisibleCount(CONDITIONS_PER_PAGE)
  }, [query, species, urgency, category, mode, selectedSymptoms])

  useEffect(() => {
    setEpisodeNote('')
    setEpisodeMessage(null)
  }, [expandedId])

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms(prev =>
      prev.includes(symptom)
        ? prev.filter(item => item !== symptom)
        : prev.length >= 6
          ? prev
          : [...prev, symptom]
    )
  }

  const petEpisodes: HealthEpisode[] = activePet
    ? data.healthEpisodes
        .filter(episode => episode.petId === activePet.id)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
    : []

  const logEpisode = (condition: HealthCondition) => {
    if (!activePet) return
    update(prev => ({
      ...prev,
      healthEpisodes: [
        ...prev.healthEpisodes,
        {
          id: newId(),
          petId: activePet.id,
          conditionId: condition.id,
          conditionName: condition.name,
          date: new Date().toISOString(),
          notes: episodeNote.trim() || undefined,
        },
      ],
    }))
    setEpisodeNote('')
    setEpisodeMessage(t('health.episodeLogged', { name: activePet.name }))
  }

  const toggleEpisodeResolved = (episodeId: string) => {
    update(prev => ({
      ...prev,
      healthEpisodes: prev.healthEpisodes.map(episode =>
        episode.id === episodeId ? { ...episode, resolved: !episode.resolved } : episode
      ),
    }))
  }

  const deleteEpisode = (episodeId: string) => {
    update(prev => ({
      ...prev,
      healthEpisodes: prev.healthEpisodes.filter(episode => episode.id !== episodeId),
    }))
  }

  const linkSpecies = activePet
    ? displaySpecies(activePet.species)
    : species !== 'Todas'
      ? species
      : null
  const linkSpeciesLabel = linkSpecies ? localizeSpecies(linkSpecies, t) : null
  const filteringForActive =
    activePet && normalizeSpecies(activePet.species) === normalizeSpecies(species)

  return (
    <div className={PAGE}>
      <div className='flex items-start gap-3'>
        <span className='rounded-[12px] border border-clay-400/40 bg-clay-500/15 p-2.5 text-clay-600'>
          <IconHealth className='h-6 w-6' />
        </span>
        <div className='min-w-0'>
          <h1 className={PAGE_TITLE}>{t('health.title')}</h1>
          <p className='text-sm text-ink-soft'>
            {t('health.subtitle', { count: CONDITIONS.length })}
          </p>
        </div>
      </div>

      <div className='flex items-start gap-2 rounded-[10px] border border-sky-300 bg-sky-100 p-3 text-xs leading-relaxed text-sky-600'>
        <IconInfo className='mt-0.5 shrink-0' />
        <span>{t('health.disclaimer')}</span>
      </div>

      {/* Modo: biblioteca / orientador de síntomas */}
      <div className='flex flex-wrap gap-1.5'>
        <button
          type='button'
          onClick={() => setMode('library')}
          className={`${CHIP_BASE} ${mode === 'library' ? CHIP_ACTIVE : CHIP_IDLE}`}
          aria-pressed={mode === 'library'}
        >
          {t('health.modeLibrary')}
        </button>
        <button
          type='button'
          onClick={() => setMode('triage')}
          className={`${CHIP_BASE} ${mode === 'triage' ? CHIP_ACTIVE : CHIP_IDLE}`}
          aria-pressed={mode === 'triage'}
        >
          {t('health.modeTriage')}
        </button>
      </div>

      {filteringForActive && activePet && (
        <p className='text-xs font-medium text-clay-600'>
          {t('health.filterByActive', {
            name: activePet.name,
            species: localizeSpecies(displaySpecies(activePet.species), t),
          })}
        </p>
      )}

      {/* Búsqueda y filtros */}
      <div className='space-y-3'>
        {mode === 'library' && (
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('health.searchPlaceholder')}
            className={INPUT}
            aria-label={t('health.searchPlaceholder')}
          />
        )}

        <div className={SCROLL_X}>
          {SPECIES_OPTIONS.map(sp => (
            <button
              key={sp}
              onClick={() => setSpecies(sp)}
              className={`${CHIP_BASE} ${species === sp ? CHIP_ACTIVE : CHIP_IDLE}`}
              aria-pressed={species === sp}
            >
              {sp === 'Todas' ? t('common.all') : localizeSpecies(sp, t)}
            </button>
          ))}
        </div>

        {mode === 'library' && (
          <>
            <div className='flex flex-wrap gap-1.5'>
              <button
                onClick={() => setUrgency(0)}
                className={`${CHIP_BASE} ${
                  urgency === 0
                    ? 'bg-line-strong/20 border-line-strong/50 text-ink-soft'
                    : CHIP_IDLE
                }`}
                aria-pressed={urgency === 0}
              >
                {t('health.allUrgency')}
              </button>
              {URGENCY_LEVELS.map(u => (
                <button
                  key={u}
                  onClick={() => setUrgency(urgency === u ? 0 : u)}
                  className={`${CHIP_BASE} ${URGENCY_BADGE[u]} ${
                    urgency === u ? 'ring-1 ring-current' : 'opacity-70 hover:opacity-100'
                  }`}
                  aria-pressed={urgency === u}
                >
                  {t(`health.urgency.${u}` as 'health.urgency.1')}
                </button>
              ))}
            </div>

            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className='w-full min-h-11 rounded-[10px] border border-line bg-card px-3 py-2 text-base text-ink outline-none focus:ring-1 focus:ring-clay-400 md:w-auto'
              aria-label={t('health.categoryLabel')}
            >
              <option value='Todas'>{t('health.allCategories')}</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{localizeCategory(cat, t)}</option>
              ))}
            </select>
          </>
        )}

        {mode === 'triage' && (
          <div className='space-y-3 rounded-[14px] border border-line bg-card-soft/70 p-3'>
            <p className='text-xs leading-relaxed text-ink-soft'>{t('health.triageIntro')}</p>
            <div>
              <p className={`${SECTION_TITLE} mb-1.5`}>{t('health.triageSymptoms')}</p>
              <input
                value={triageQuery}
                onChange={e => setTriageQuery(e.target.value)}
                placeholder={t('health.triageSearch')}
                className={`${INPUT} mb-2`}
                aria-label={t('health.triageSearch')}
              />
              <div className='flex max-h-48 flex-wrap gap-1.5 overflow-y-auto pr-1'>
                {shownSymptoms.map(([symptom, count]) => {
                  const active = selectedSymptoms.includes(symptom)
                  return (
                    <button
                      key={symptom}
                      type='button'
                      onClick={() => toggleSymptom(symptom)}
                      aria-pressed={active}
                      className={`${CHIP_BASE} ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
                    >
                      {symptom}
                      <span className='ml-1 text-[10px] text-ink-muted'>{count}</span>
                    </button>
                  )
                })}
              </div>
              {!showAllSymptoms && !symptomFilter && filteredSymptoms.length > shownSymptoms.length && (
                <button
                  type='button'
                  onClick={() => setShowAllSymptoms(true)}
                  className='mt-2 text-xs font-semibold text-clay-600 underline underline-offset-2'
                >
                  {t('common.showMore', { count: filteredSymptoms.length - shownSymptoms.length })}
                </button>
              )}
              {selectedSymptoms.length > 0 && (
                <button
                  type='button'
                  onClick={() => setSelectedSymptoms([])}
                  className='mt-2 ml-3 text-xs font-semibold text-ink-muted underline underline-offset-2'
                >
                  {t('health.triageClear')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <p className='text-xs text-ink-muted'>
        {mode === 'triage'
          ? t('health.triageResults', { count: triageResults.length })
          : t('health.results', { count: results.length })}
      </p>

      {/* Episodios de la mascota activa */}
      {activePet && (
        <section className='rounded-[14px] border border-line/70 bg-card-soft/60 p-3.5'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h2 className={SECTION_TITLE}>
              {t('health.episodes')} · {activePet.name}
            </h2>
          </div>
          {episodeMessage && (
            <p className='mt-2 text-xs font-medium text-sage-600'>{episodeMessage}</p>
          )}
          {petEpisodes.length === 0 ? (
            <p className='mt-1.5 text-xs text-ink-muted'>{t('health.noEpisodes')}</p>
          ) : (
            <ul className='mt-2 space-y-1.5'>
              {petEpisodes.slice(0, 6).map(episode => (
                <li
                  key={episode.id}
                  className='flex flex-wrap items-start justify-between gap-2 rounded-[8px] border border-line/40 bg-card/70 px-2.5 py-2 text-xs'
                >
                  <div className='min-w-0'>
                    <p className='font-semibold text-ink'>{episode.conditionName}</p>
                    <p className='text-[10px] text-ink-muted'>
                      {new Date(episode.date).toLocaleDateString()}
                      {episode.notes ? ` · ${episode.notes}` : ''}
                    </p>
                  </div>
                  <div className='flex shrink-0 items-center gap-1.5'>
                    <button
                      type='button'
                      onClick={() => toggleEpisodeResolved(episode.id)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        episode.resolved
                          ? 'border-sage-300 bg-sage-100 text-sage-700'
                          : 'border-honey-300 bg-honey-100 text-honey-600'
                      }`}
                    >
                      {episode.resolved ? t('reminders.done') : t('health.markResolved')}
                    </button>
                    <button
                      type='button'
                      onClick={() => deleteEpisode(episode.id)}
                      aria-label={t('common.delete')}
                      className='rounded-full p-1 text-ink-muted hover:text-rose-500'
                    >
                      <IconTrash className='h-3.5 w-3.5' />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Lista de condiciones */}
      <div className='space-y-3'>
        {displayedResults.length === 0 ? (
          <p className={EMPTY_STATE}>
            {mode === 'triage' ? t('health.triageNoResults') : t('health.empty')}
          </p>
        ) : (
          shownResults.map(c => {
            const open = expandedId === c.id
            const urg = URGENCY_BADGE[c.urgency]
            const vet = VET_BADGE[c.vetAttention]
            return (
              <article
                key={c.id}
                className={`rounded-[12px] border transition-all ${
                  open ? 'border-clay-400/40 bg-card/70' : 'border-line/50 bg-card/40 hover:border-line-strong'
                }`}
              >
                <button
                  onClick={() => setExpandedId(open ? null : c.id)}
                  className='w-full flex items-center justify-between gap-3 p-3.5 md:p-4 text-left'
                  aria-expanded={open}
                >
                  <div className='min-w-0'>
                    <h2 className='text-sm md:text-base font-semibold text-ink leading-snug'>{c.name}</h2>
                    <div className='flex flex-wrap items-center gap-1.5 mt-1.5'>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${urg}`}>
                        <span className='w-1.5 h-1.5 rounded-full bg-current' aria-hidden='true' />
                        {t(`health.urgency.${c.urgency}` as 'health.urgency.1')}
                      </span>
                      <span className='px-2 py-0.5 rounded-full text-[10px] font-medium bg-card-soft border border-line text-ink-soft'>
                        {localizeCategory(c.category, t)}
                      </span>
                      {c.species.map(sp => (
                        <span key={sp} className='px-2 py-0.5 rounded-full text-[10px] font-medium bg-card-soft/60 border border-line text-ink-soft'>
                          {sp === 'Todas' ? t('common.all') : localizeSpecies(sp, t)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <IconCaretDown
                    className={`shrink-0 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`}
                  />
                </button>

                {open && (
                  <div className='px-3.5 md:px-4 pb-4 space-y-3'>
                    <p className='text-sm text-ink-soft leading-relaxed'>{c.description}</p>

                    <div>
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>{t('health.symptoms')}</h3>
                      <div className='flex flex-wrap gap-1.5'>
                        {c.symptoms.map(s => (
                          <span key={s} className='px-2 py-1 rounded-[6px] text-xs bg-card-soft/80 border border-line text-ink-soft'>
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>{t('health.homeCare')}</h3>
                      <p className='text-sm text-ink-soft leading-relaxed'>{c.homeTreatment}</p>
                    </div>

                    <div>
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>{t('health.vetCare')}</h3>
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${vet}`}>
                        {t(`health.vet.${c.vetAttention}` as 'health.vet.no')}
                      </span>
                    </div>

                    {c.prevention && (
                      <div>
                        <h3 className={`${SECTION_TITLE} mb-1.5`}>{t('health.prevention')}</h3>
                        <p className='text-sm text-ink-soft leading-relaxed'>{c.prevention}</p>
                      </div>
                    )}

                    {activePet && (
                      <div className='rounded-[10px] border border-line/70 bg-card-soft/60 p-2.5'>
                        <label className='block text-[11px] font-semibold text-ink-soft' htmlFor={`episode-note-${c.id}`}>
                          {t('health.logEpisode')} · {activePet.name}
                        </label>
                        <div className='mt-1.5 flex flex-col gap-2 sm:flex-row'>
                          <input
                            id={`episode-note-${c.id}`}
                            value={episodeNote}
                            onChange={e => setEpisodeNote(e.target.value)}
                            placeholder={t('health.episodeNotePlaceholder')}
                            className={`${INPUT} min-h-10 flex-1 text-sm`}
                          />
                          <button
                            type='button'
                            onClick={() => logEpisode(c)}
                            className={`${BTN_SECONDARY} min-h-10 shrink-0 px-3 text-xs`}
                          >
                            <IconPlus /> {t('health.logEpisode')}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className='flex flex-wrap gap-2 pt-1'>
                      {linkSpecies && (
                        <>
                          <button
                            type='button'
                            onClick={() => onOpenSection('entertainment', { params: { species: linkSpecies } })}
                            className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                          >
                            {t('health.crossActivities', { species: linkSpeciesLabel ?? linkSpecies })}
                          </button>
                          <button
                            type='button'
                            onClick={() => onOpenSection('behaviors', { params: { species: linkSpecies } })}
                            className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                          >
                            {t('health.crossBehaviors', { species: linkSpeciesLabel ?? linkSpecies })}
                          </button>
                        </>
                      )}
                      {activePet && (
                        <button
                          type='button'
                          onClick={() => onOpenFood(activePet.id)}
                          className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                        >
                          {t('health.crossFood', { name: activePet.name })}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            )
          })
        )}

        {remaining > 0 && (
          <div className='space-y-1.5'>
            <p className='text-center text-[11px] text-ink-muted'>
              {shownResults.length} / {displayedResults.length}
            </p>
            <button
              type='button'
              onClick={() => setVisibleCount(count => count + CONDITIONS_PER_PAGE)}
              className={`${BTN_SECONDARY} w-full text-sm`}
            >
              {t('health.showMore', { count: remaining })}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
