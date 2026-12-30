import type { ReactNode } from 'react'
import { formatAgeLocalized, speciesKey } from '../../lib/i18n'
import { normalizeSpecies, petAgeYears, type Pet, type FoodLog, type Reminder, type WeightEntry } from '../../lib/storage'
import { averageNutrition } from '../../lib/nutrition'
import { reminderStatus, formatReminderDate } from '../../lib/reminders'
import { usePreferences } from './Preferences'
import catalogs from 'virtual:kylo-catalogs'
import {
  IconPaw,
  IconFood,
  IconSparkles,
  IconHeart,
  IconLeaf,
  IconHealth,
  IconGame,
  IconMap,
  IconCaretRight,
  IconClock,
  IconSearch,
  AnimalAvatar,
} from './icons'
import {
  PAGE,
  CARD_SOFT,
  CARD_HOVER,
  SECTION_TITLE,
  BTN_SECONDARY,
  EMPTY_STATE,
} from '../../lib/ui'

type CareView = 'food' | 'health' | 'behaviors' | 'entertainment' | 'reminders'

type HomeProps = {
  pets: Pet[]
  foods: FoodLog[]
  weights: WeightEntry[]
  reminders: Reminder[]
  activePetId: string | null
  onSetActivePet: (id: string | null) => void
  onOpenPet: (id: string) => void
  onOpenPets: () => void
  onOpenCare: (view: CareView, params?: { query?: string; species?: string }) => void
  onOpenReminders: () => void
  onOpenSearch: () => void
}

const CARE_TONE = {
  clay: 'border-clay-200 bg-clay-100 text-clay-700',
  sage: 'border-sage-200 bg-sage-100 text-sage-700',
  sky: 'border-sky-300/70 bg-sky-100 text-sky-600',
  honey: 'border-honey-300 bg-honey-100 text-honey-600',
} as const

export const Home = ({
  pets,
  foods,
  weights,
  reminders,
  activePetId,
  onSetActivePet,
  onOpenPet,
  onOpenPets,
  onOpenCare,
  onOpenReminders,
  onOpenSearch,
}: HomeProps) => {
  const { t, locale } = usePreferences()
  const totalPets = pets.length
  const avgNutrition =
    pets.length === 0
      ? 0
      : Math.round(
          pets.reduce((acc, p) => acc + averageNutrition(p.id, foods), 0) / pets.length
        )
  const activePet = pets.find(pet => pet.id === activePetId) ?? pets[0] ?? null
  const activeSpecies = activePet ? normalizeSpecies(activePet.species) : ''
  const daySeed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, '')) || 0
  const suggestionPool = activeSpecies ? catalogs.suggestions[activeSpecies] : undefined
  const suggestedActivity = suggestionPool?.activities.length
    ? suggestionPool.activities[daySeed % suggestionPool.activities.length]
    : null
  const suggestedBehavior = suggestionPool?.behaviors.length
    ? suggestionPool.behaviors[(daySeed + 1) % suggestionPool.behaviors.length]
    : null
  const upcomingReminders = reminders
    .filter(reminder => !reminder.done)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3)
  const activeWeight = activePet
    ? weights
        .filter(entry => entry.petId === activePet.id)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))[0]
    : undefined

  return (
    <div className={PAGE}>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
        <div className='min-w-0'>
          <h1 className='font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl'>Kylo</h1>
          <p className='mt-1 text-sm text-ink-soft'>
            {t('home.tagline')}{' '}
            <IconSparkles className='inline text-clay-500' />
          </p>
        </div>
        <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row'>
          <button
            type='button'
            onClick={onOpenSearch}
            className={`${BTN_SECONDARY} w-full gap-2 justify-start px-4 sm:w-auto`}
          >
            <IconSearch /> <span className='truncate'>{t('home.searchPlaceholder')}</span>
          </button>
          <button
            onClick={onOpenPets}
            disabled={!pets.length}
            className={`${BTN_SECONDARY} w-full gap-2 px-4 sm:w-auto`}
          >
            <IconPaw /> {t('home.viewPets')}
          </button>
        </div>
      </div>

      <div className='grid grid-cols-3 gap-2 sm:gap-4'>
        <StatCard
          label={t('home.statPets')}
          value={totalPets}
          icon={<IconPaw />}
          color='text-sky-600'
        />
        <StatCard
          label={t('home.statNutrition')}
          value={avgNutrition || '—'}
          unit={avgNutrition ? '%' : ''}
          icon={<IconLeaf />}
          color='text-clay-600'
        />
        <StatCard
          label={t('home.statMeals')}
          value={foods.length}
          icon={<IconFood />}
          color='text-honey-600'
        />
      </div>

      {pets.length > 0 && (
        <section className={`${CARD_SOFT} space-y-3 p-4`}>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h2 className={`${SECTION_TITLE} flex items-center gap-2`}>
              <IconPaw /> {t('home.activePet')}
            </h2>
            {activeWeight && activePet && (
              <span className='text-[11px] text-ink-muted'>
                {t('home.weightLatest', { weight: activeWeight.kg })}
              </span>
            )}
          </div>
          <div className='flex flex-wrap gap-1.5'>
            {pets.map(pet => {
              const active = activePet?.id === pet.id
              return (
                <button
                  key={pet.id}
                  type='button'
                  onClick={() => onSetActivePet(pet.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all touch-manipulation ${
                    active
                      ? 'border-clay-300 bg-clay-100 text-clay-700'
                      : 'border-line bg-card/70 text-ink-soft hover:border-clay-300 hover:text-ink'
                  }`}
                >
                  <AnimalAvatar species={pet.species} size='sm' className='!h-6 !w-6 border-0 bg-transparent' />
                  {pet.name}
                </button>
              )
            })}
          </div>
          {activePet ? (
            <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
              <div className='rounded-[12px] border border-line/70 bg-card/70 p-3'>
                <p className='text-[10px] font-semibold uppercase tracking-wider text-ink-muted'>
                  {t('home.recommendations', { name: activePet.name })}
                </p>
                <div className='mt-2 space-y-2 text-xs'>
                  {suggestedActivity && (
                    <button
                      type='button'
                      onClick={() => onOpenCare('entertainment', { query: suggestedActivity.name })}
                      className='flex w-full items-start justify-between gap-2 text-left text-ink-soft hover:text-clay-700'
                    >
                      <span className='min-w-0'>
                        <span className='block text-[10px] uppercase tracking-wide text-ink-muted'>
                          {t('home.suggestedActivity')}
                        </span>
                        <span className='font-medium leading-snug'>{suggestedActivity.name}</span>
                      </span>
                      <IconCaretRight className='mt-2 shrink-0' />
                    </button>
                  )}
                  {suggestedBehavior && (
                    <button
                      type='button'
                      onClick={() => onOpenCare('behaviors', { query: suggestedBehavior.name })}
                      className='flex w-full items-start justify-between gap-2 text-left text-ink-soft hover:text-clay-700'
                    >
                      <span className='min-w-0'>
                        <span className='block text-[10px] uppercase tracking-wide text-ink-muted'>
                          {t('home.suggestedBehavior')}
                        </span>
                        <span className='font-medium leading-snug'>{suggestedBehavior.name}</span>
                      </span>
                      <IconCaretRight className='mt-2 shrink-0' />
                    </button>
                  )}
                  {!suggestedActivity && !suggestedBehavior && (
                    <p className='text-ink-muted'>{t('home.noActivePet')}</p>
                  )}
                </div>
              </div>
              <div className='rounded-[12px] border border-line/70 bg-card/70 p-3'>
                <div className='flex items-center justify-between gap-2'>
                  <p className='text-[10px] font-semibold uppercase tracking-wider text-ink-muted'>
                    {t('home.nextReminders')}
                  </p>
                  <button
                    type='button'
                    onClick={onOpenReminders}
                    className='text-[10px] font-semibold text-clay-600 underline underline-offset-2'
                  >
                    {t('home.openReminders')}
                  </button>
                </div>
                {upcomingReminders.length === 0 ? (
                  <p className='mt-2 text-xs text-ink-muted'>{t('home.noReminders')}</p>
                ) : (
                  <ul className='mt-2 space-y-1.5 text-xs'>
                    {upcomingReminders.map(reminder => {
                      const status = reminderStatus(reminder)
                      return (
                        <li key={reminder.id} className='flex items-start justify-between gap-2'>
                          <span className='min-w-0 truncate text-ink-soft'>{reminder.title}</span>
                          <span
                            className={`shrink-0 text-[10px] font-semibold ${
                              status === 'overdue'
                                ? 'text-rose-500'
                                : status === 'today'
                                  ? 'text-honey-600'
                                  : 'text-ink-muted'
                            }`}
                          >
                            {status === 'overdue'
                              ? t('reminders.overdue')
                              : status === 'today'
                                ? t('reminders.today')
                                : formatReminderDate(reminder.date, locale).split(' ').slice(0, 3).join(' ')}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <p className='text-xs text-ink-muted'>{t('home.noActivePet')}</p>
          )}
        </section>
      )}

      <section className='space-y-3'>
        <h2 className={`${SECTION_TITLE} flex items-center gap-2`}>
          <IconHeart /> {t('home.careTitle')}
        </h2>
        <div className='grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3'>
          <CareCard
            title={t('nav.food')}
            description={t('home.foodDesc')}
            icon={<IconFood />}
            tone='clay'
            onClick={() => onOpenCare('food')}
          />
          <CareCard
            title={t('nav.health')}
            description={t('home.healthDesc', { count: catalogs.counts.health })}
            icon={<IconHealth />}
            tone='sage'
            onClick={() => onOpenCare('health')}
          />
          <CareCard
            title={t('nav.behaviors')}
            description={t('home.behaviorsDesc', { count: catalogs.counts.behaviors })}
            icon={<IconMap />}
            tone='sky'
            onClick={() => onOpenCare('behaviors')}
          />
          <CareCard
            title={t('nav.entertainment')}
            description={t('home.entertainmentDesc', { count: catalogs.counts.entertainment })}
            icon={<IconGame />}
            tone='honey'
            onClick={() => onOpenCare('entertainment')}
          />
          <CareCard
            title={t('nav.reminders')}
            description={t('reminders.subtitle')}
            icon={<IconClock />}
            tone='sage'
            onClick={() => onOpenCare('reminders')}
          />
          <CareCard
            title={t('search.title')}
            description={t('search.hint')}
            icon={<IconSearch />}
            tone='clay'
            onClick={onOpenSearch}
          />
        </div>
      </section>

      <section className={`${CARD_SOFT} p-4 md:p-5`}>
        <h2 className={`${SECTION_TITLE} mb-4 flex items-center gap-2`}>
          <IconHeart /> {t('home.companions')}
        </h2>
        {pets.length === 0 ? (
          <p className={EMPTY_STATE}>{t('home.empty')}</p>
        ) : (
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {pets.map(pet => (
              <PetMiniCard key={pet.id} pet={pet} onClick={() => onOpenPet(pet.id)} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

type StatCardProps = {
  label: string
  value: number | string
  unit?: string
  icon: ReactNode
  color: string
}

const StatCard = ({ label, value, unit, icon, color }: StatCardProps) => (
  <div className='rounded-[10px] border border-line/50 bg-card/60 p-3 sm:p-4'>
    <div className='flex items-center gap-2 sm:gap-3'>
      <div className={`rounded-lg bg-card-soft p-2 ${color}`}>{icon}</div>
      <div className='min-w-0'>
        <p className='truncate text-[10px] text-ink-soft sm:text-xs'>{label}</p>
        <p className='text-xl font-bold text-ink sm:text-2xl'>
          {value}
          {unit}
        </p>
      </div>
    </div>
  </div>
)

type CareCardProps = {
  title: string
  description: string
  icon: ReactNode
  tone: keyof typeof CARE_TONE
  onClick: () => void
}

const CareCard = ({ title, description, icon, tone, onClick }: CareCardProps) => (
  <button
    type='button'
    onClick={onClick}
    className={`${CARD_HOVER} flex min-h-16 items-center gap-3 p-3 text-left sm:flex-col sm:items-start sm:gap-2 sm:p-4`}
  >
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${CARE_TONE[tone]}`}>
      {icon}
    </span>
    <span className='min-w-0 flex-1'>
      <span className='block text-sm font-semibold text-ink'>{title}</span>
      <span className='block text-xs leading-snug text-ink-soft'>{description}</span>
    </span>
    <IconCaretRight className='shrink-0 text-ink-muted' />
  </button>
)

type PetMiniCardProps = {
  pet: Pet
  onClick: () => void
}

const PetMiniCard = ({ pet, onClick }: PetMiniCardProps) => {
  const { t, locale } = usePreferences()
  const speciesTranslation = speciesKey(pet.species)
  return (
    <button
      onClick={onClick}
      className='group flex min-h-16 items-center gap-3 rounded-[10px] border border-line/50 p-3 text-left transition-all hover:border-clay-400 hover:bg-card-soft sm:flex-col sm:gap-2 sm:text-center'
    >
      <AnimalAvatar
        species={pet.species}
        size='sm'
        className='transition-colors group-hover:border-clay-400/60 group-hover:text-clay-600'
      />
      <div className='min-w-0 sm:text-center'>
        <p className='line-clamp-1 text-sm font-semibold text-ink'>{pet.name}</p>
        <p className='truncate text-xs text-ink-soft'>
          {speciesTranslation ? t(speciesTranslation) : pet.species} ·{' '}
          {formatAgeLocalized(petAgeYears(pet), locale)}
        </p>
      </div>
    </button>
  )
}
