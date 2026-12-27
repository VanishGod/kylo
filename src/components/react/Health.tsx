import { useMemo, useState } from 'react'
import HealthJson from '../../mocks/health.json'
import { SPECIES_OPTIONS as ALL_SPECIES } from '../../lib/species'
import { usePreferences } from './Preferences'
import { IconHealth, IconCaretDown, IconInfo } from './icons'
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

const CONDITIONS = HealthJson as HealthCondition[]

const SPECIES_OPTIONS = ['Todas', ...ALL_SPECIES] as const
const URGENCY_LEVELS = [1, 2, 3, 4] as const
type UrgencyLevel = (typeof URGENCY_LEVELS)[number]

const URGENCY: Record<UrgencyLevel, { label: string; badge: string }> = {
  1: { label: 'Baja', badge: 'bg-clay-100 border-clay-300 text-clay-700' },
  2: { label: 'Media', badge: 'bg-honey-100 border-honey-300 text-honey-600' },
  3: { label: 'Alta', badge: 'bg-rose-100 border-rose-300 text-rose-500' },
  4: { label: 'Emergencia', badge: 'bg-rose-100 border-rose-400 text-rose-600' },
}

const VET: Record<HealthCondition['vetAttention'], { label: string; badge: string }> = {
  no: { label: 'Manejo en casa', badge: 'bg-card-soft border-line-strong text-ink-soft' },
  consulta: { label: 'Consulta veterinaria', badge: 'bg-sky-100 border-sky-300 text-sky-600' },
  urgente: { label: 'Urgente · acudir hoy', badge: 'bg-honey-100 border-honey-300 text-honey-600' },
  emergencia: { label: 'Emergencia · acudir YA', badge: 'bg-rose-100 border-rose-400 text-rose-600' },
}

/**
 * Biblioteca de salud: enfermedades y afecciones de mascotas con búsqueda por
 * nombre, descripción y síntomas, filtros por especie y nivel de urgencia.
 */
export const Health = () => {
  const { t } = usePreferences()
  const [query, setQuery] = useState('')
  const [species, setSpecies] = useState('Todas')
  const [urgency, setUrgency] = useState(0) // 0 = todas
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const categories = useMemo(
    () => Array.from(new Set(CONDITIONS.map(c => c.category))).sort(),
    []
  )
  const [category, setCategory] = useState('Todas')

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

      {/* Búsqueda y filtros */}
      <div className='space-y-3'>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder='Buscar por nombre, descripción o síntomas (ej: vómitos, cojera, picor…)'
          className={INPUT}
          aria-label='Buscar enfermedades y síntomas'
        />

        <div className={SCROLL_X}>
          {SPECIES_OPTIONS.map(sp => (
            <button
              key={sp}
              onClick={() => setSpecies(sp)}
              className={`${CHIP_BASE} ${species === sp ? CHIP_ACTIVE : CHIP_IDLE}`}
              aria-pressed={species === sp}
            >
              {sp}
            </button>
          ))}
        </div>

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
            Toda urgencia
          </button>
          {URGENCY_LEVELS.map(u => (
            <button
              key={u}
              onClick={() => setUrgency(urgency === u ? 0 : u)}
              className={`${CHIP_BASE} ${URGENCY[u].badge} ${
                urgency === u ? 'ring-1 ring-current' : 'opacity-70 hover:opacity-100'
              }`}
              aria-pressed={urgency === u}
            >
              {URGENCY[u].label}
            </button>
          ))}
        </div>

        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          className='w-full min-h-11 rounded-[10px] border border-line bg-card px-3 py-2 text-base text-ink outline-none focus:ring-1 focus:ring-clay-400 md:w-auto'
          aria-label='Filtrar por categoría'
        >
          <option value='Todas'>Todas las categorías</option>
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <p className='text-xs text-ink-muted'>
        {results.length} resultado{results.length !== 1 ? 's' : ''} · ordenados por urgencia
      </p>

      {/* Lista de condiciones */}
      <div className='space-y-3'>
        {results.length === 0 ? (
          <p className={EMPTY_STATE}>
            Sin resultados. Prueba con otros términos (ej: «vómitos», «piel», «respirar»).
          </p>
        ) : (
          results.map(c => {
            const open = expandedId === c.id
            const urg = URGENCY[c.urgency]
            const vet = VET[c.vetAttention]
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
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${urg.badge}`}>
                        <span className='w-1.5 h-1.5 rounded-full bg-current' aria-hidden='true' />
                        {urg.label}
                      </span>
                      <span className='px-2 py-0.5 rounded-full text-[10px] font-medium bg-card-soft border border-line text-ink-soft'>
                        {c.category}
                      </span>
                      {c.species.map(sp => (
                        <span key={sp} className='px-2 py-0.5 rounded-full text-[10px] font-medium bg-card-soft/60 border border-line text-ink-soft'>
                          {sp}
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
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>Síntomas</h3>
                      <div className='flex flex-wrap gap-1.5'>
                        {c.symptoms.map(s => (
                          <span key={s} className='px-2 py-1 rounded-[6px] text-xs bg-card-soft/80 border border-line text-ink-soft'>
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>Qué hacer en casa</h3>
                      <p className='text-sm text-ink-soft leading-relaxed'>{c.homeTreatment}</p>
                    </div>

                    <div>
                      <h3 className={`${SECTION_TITLE} mb-1.5`}>Atención veterinaria</h3>
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${vet.badge}`}>
                        {vet.label}
                      </span>
                    </div>

                    {c.prevention && (
                      <div>
                        <h3 className={`${SECTION_TITLE} mb-1.5`}>Prevención</h3>
                        <p className='text-sm text-ink-soft leading-relaxed'>{c.prevention}</p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>
    </div>
  )
}
