import { useState } from 'react'
import type { FormEvent } from 'react'
import { statColor, statBgClass, petAgeYears } from '../../lib/storage'
import type { Pet, FoodLog } from '../../lib/storage'
import { averageNutrition } from '../../lib/nutrition'
import { SPECIES_OPTIONS } from '../../lib/species'
import { formatAgeLocalized, speciesKey } from '../../lib/i18n'
import { usePreferences } from './Preferences'
import { AnimalAvatar, IconArrowLeft, IconPlus } from './icons'
import {
  PAGE,
  PAGE_HEADER,
  PAGE_TITLE,
  CARD,
  CARD_HOVER,
  EMPTY_STATE,
  INPUT,
  LABEL,
  BTN_PRIMARY,
  BTN_SECONDARY,
} from '../../lib/ui'

type PetDraft = {
  name: string
  species: string
  age: number
}

type DashboardProps = {
  pets: Pet[]
  foods: FoodLog[]
  onOpenPet: (id: string) => void
  onAddPet: (draft: PetDraft) => void
  onGoHome: () => void
}

export const Dashboard = ({ pets, foods, onOpenPet, onAddPet, onGoHome }: DashboardProps) => {
  const { t } = usePreferences()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [species, setSpecies] = useState<string>(SPECIES_OPTIONS[0])
  const [age, setAge] = useState('')
  const [unit, setUnit] = useState<'years' | 'months'>('years')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const parsedAge = Number(age)
    if (!name.trim()) {
      setError(t('pets.nameError'))
      return
    }
    if (!Number.isFinite(parsedAge) || parsedAge <= 0) {
      setError(t('pets.ageError'))
      return
    }

    onAddPet({
      name: name.trim(),
      species,
      age: Math.round((unit === 'months' ? parsedAge / 12 : parsedAge) * 100) / 100,
    })
    setName('')
    setAge('')
    setError(null)
    setAdding(false)
  }

  return (
    <div className={PAGE}>
      <div className={PAGE_HEADER}>
        <button
          onClick={onGoHome}
          className='flex min-h-10 items-center gap-2 text-sm text-ink-soft hover:text-ink'
        >
          <IconArrowLeft /> {t('nav.home')}
        </button>
        <h1 className={PAGE_TITLE}>{t('pets.title')}</h1>
      </div>

      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-sm text-ink-soft'>{t('pets.intro')}</p>
        <button
          type='button'
          onClick={() => {
            setAdding(open => !open)
            setError(null)
          }}
          className={`${BTN_PRIMARY} shrink-0`}
          aria-expanded={adding}
        >
          <IconPlus />
          {adding ? t('pets.closeForm') : t('pets.new')}
        </button>
      </div>

      {adding && (
        <form onSubmit={handleSubmit} className={`${CARD} space-y-3 p-4 md:p-5`}>
          <div>
            <h2 className='font-serif text-xl font-semibold text-ink'>{t('pets.register')}</h2>
            <p className='mt-1 text-xs text-ink-soft'>{t('pets.registerHint')}</p>
          </div>

          <div>
            <label className={LABEL} htmlFor='new-pet-name'>{t('common.name')}</label>
            <input
              id='new-pet-name'
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder={t('pets.namePlaceholder')}
              className={INPUT}
              autoFocus
            />
          </div>

          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            <div>
              <label className={LABEL} htmlFor='new-pet-species'>{t('common.species')}</label>
              <select
                id='new-pet-species'
                value={species}
                onChange={event => setSpecies(event.target.value)}
                className={INPUT}
              >
                {SPECIES_OPTIONS.map(option => {
                  const key = speciesKey(option)
                  return (
                    <option key={option} value={option}>
                      {key ? t(key) : option}
                    </option>
                  )
                })}
              </select>
            </div>
            <div>
              <label className={LABEL} htmlFor='new-pet-age'>{t('common.age')}</label>
              <div className='flex gap-2'>
                <input
                  id='new-pet-age'
                  type='number'
                  min={0}
                  step={unit === 'months' ? 1 : 0.1}
                  value={age}
                  onChange={event => setAge(event.target.value)}
                  placeholder={unit === 'months' ? t('common.months') : t('common.years')}
                  className={INPUT}
                />
                <button
                  type='button'
                  onClick={() => setUnit(current => (current === 'years' ? 'months' : 'years'))}
                  className='min-h-11 shrink-0 rounded-12px border border-line-strong bg-card px-3 text-xs font-semibold text-ink-soft transition-colors hover:border-clay-300 hover:text-ink'
                  aria-label={t('pets.changeUnit')}
                >
                  {unit === 'years' ? t('common.years') : t('common.months')}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p className='rounded-[10px] border border-rose-300 bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-600'>
              {error}
            </p>
          )}

          <div className='flex flex-col gap-2 sm:flex-row'>
            <button type='submit' className={`${BTN_PRIMARY} flex-1`}>
              <IconPlus /> {t('pets.savePet')}
            </button>
            <button
              type='button'
              onClick={() => {
                setAdding(false)
                setError(null)
              }}
              className={`${BTN_SECONDARY} flex-1`}
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      {pets.length === 0 ? (
        <div className='flex flex-col items-center justify-center py-16 text-center'>
          <p className={EMPTY_STATE}>{t('pets.empty')}</p>
        </div>
      ) : (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {pets.map(pet => (
            <PetCard key={pet.id} pet={pet} foods={foods} onClick={() => onOpenPet(pet.id)} />
          ))}
        </div>
      )}
    </div>
  )
}

type PetCardProps = {
  pet: Pet
  foods: FoodLog[]
  onClick: () => void
}

const PetCard = ({ pet, foods, onClick }: PetCardProps) => {
  const { t, locale } = usePreferences()
  const nutrition = averageNutrition(pet.id, foods)
  const speciesTranslation = speciesKey(pet.species)
  return (
    <button
      onClick={onClick}
      className={`${CARD_HOVER} group flex w-full items-center gap-3 p-3.5 text-left sm:flex-col sm:items-stretch sm:p-4`}
    >
      <div className='order-2 flex min-w-0 flex-1 flex-col sm:order-0'>
        <div className='mb-2 flex items-center justify-between gap-2'>
          <span className='text-[10px] font-mono text-ink-muted'>#{pet.id.slice(0, 4)}</span>
          <span className='text-xs font-semibold text-ink-soft'>
            {speciesTranslation ? t(speciesTranslation) : pet.species}
          </span>
        </div>
        <h3 className='mb-1 truncate font-serif text-lg font-semibold text-ink'>{pet.name}</h3>
        <p className='mb-3 text-xs text-ink-soft'>{formatAgeLocalized(petAgeYears(pet), locale)}</p>

        <div className='space-y-1.5 text-xs'>
          <StatRow label={t('pets.health')} value={pet.stats.health} />
          <StatRow label={t('pets.nutrition')} value={nutrition} />
          <StatRow label={t('pets.mood')} value={pet.stats.mood} />
        </div>
      </div>
      <AnimalAvatar
        species={pet.species}
        size='md'
        className='order-1 shrink-0 transition-colors group-hover:border-clay-400/60 group-hover:text-clay-600 sm:order-0 sm:mb-3'
      />
    </button>
  )
}

type StatRowProps = { label: string; value: number }
const StatRow = ({ label, value }: StatRowProps) => (
  <div className='grid grid-cols-[4.25rem_2rem_minmax(0,1fr)] items-center gap-2'>
    <span className='truncate text-ink-soft'>{label}</span>
    <span className={`text-right font-mono font-semibold tabular-nums ${statColor(value)}`}>
      {value}
    </span>
    <div className='h-1.5 min-w-0 overflow-hidden rounded-full bg-paper-deep'>
      <div
        className={`h-full rounded-full ${statBgClass(value)}`}
        style={{ width: `${Math.min(100, value)}%` }}
      ></div>
    </div>
  </div>
)
