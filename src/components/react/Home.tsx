import type { ReactNode } from 'react'
import { formatAgeLocalized, speciesKey } from '../../lib/i18n'
import type { Pet, FoodLog } from '../../lib/storage'
import { averageNutrition } from '../../lib/nutrition'
import { usePreferences } from './Preferences'
import HealthJson from '../../mocks/health.json'
import EntertainmentJson from '../../mocks/entertainment.json'
import BehaviorsJson from '../../mocks/behaviors.json'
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

type CareView = 'food' | 'health' | 'behaviors' | 'entertainment'

type HomeProps = {
  pets: Pet[]
  foods: FoodLog[]
  onOpenPet: (id: string) => void
  onOpenPets: () => void
  onOpenCare: (view: CareView) => void
}

export const Home = ({
  pets,
  foods,
  onOpenPet,
  onOpenPets,
  onOpenCare,
}: HomeProps) => {
  const { t, locale } = usePreferences()
  const totalPets = pets.length
  const avgNutrition =
    pets.length === 0
      ? 0
      : Math.round(
          pets.reduce((acc, p) => acc + averageNutrition(p.id, foods), 0) / pets.length
        )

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
        <button
          onClick={onOpenPets}
          disabled={!pets.length}
          className={`${BTN_SECONDARY} w-full gap-2 px-4 sm:w-auto`}
        >
          <IconPaw /> {t('home.viewPets')}
        </button>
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

      <section className='space-y-3'>
        <h2 className={`${SECTION_TITLE} flex items-center gap-2`}>
          <IconHeart /> {t('home.careTitle')}
        </h2>
        <div className='grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4'>
          <CareCard
            title={t('nav.food')}
            description={t('home.foodDesc')}
            icon={<IconFood />}
            tone='clay'
            onClick={() => onOpenCare('food')}
          />
          <CareCard
            title={t('nav.health')}
            description={t('home.healthDesc', { count: HealthJson.length })}
            icon={<IconHealth />}
            tone='sage'
            onClick={() => onOpenCare('health')}
          />
          <CareCard
            title={t('nav.behaviors')}
            description={t('home.behaviorsDesc', { count: BehaviorsJson.length })}
            icon={<IconMap />}
            tone='sky'
            onClick={() => onOpenCare('behaviors')}
          />
          <CareCard
            title={t('nav.entertainment')}
            description={t('home.entertainmentDesc', { count: EntertainmentJson.length })}
            icon={<IconGame />}
            tone='honey'
            onClick={() => onOpenCare('entertainment')}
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
  tone: 'clay' | 'sage' | 'sky' | 'honey'
  onClick: () => void
}

const CARE_TONES = {
  clay: 'border-clay-200 bg-clay-100 text-clay-700',
  sage: 'border-sage-200 bg-sage-100 text-sage-700',
  sky: 'border-sky-300/70 bg-sky-100 text-sky-600',
  honey: 'border-honey-300 bg-honey-100 text-honey-600',
} as const

const CareCard = ({ title, description, icon, tone, onClick }: CareCardProps) => (
  <button
    type='button'
    onClick={onClick}
    className={`${CARD_HOVER} flex min-h-16 items-center gap-3 p-3 text-left sm:flex-col sm:items-start sm:gap-2 sm:p-4`}
  >
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${CARE_TONES[tone]}`}>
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
          {formatAgeLocalized(pet.age, locale)}
        </p>
      </div>
    </button>
  )
}
