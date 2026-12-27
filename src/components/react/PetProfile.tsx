import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { statColor, foodGrams } from '../../lib/storage'
import type { Pet, FoodLog } from '../../lib/storage'
import { averageNutrition } from '../../lib/nutrition'
import { formatAgeLocalized, speciesKey } from '../../lib/i18n'
import { usePreferences } from './Preferences'
import { FoodBreakdown } from './FoodBreakdown'
import {
  IconArrowLeft,
  IconHeart,
  IconLeaf,
  IconFood,
  IconSparkles,
  IconPlus,
  AnimalAvatar,
} from './icons'
import {
  PAGE_NARROW,
  PAGE_HEADER,
  CARD,
  CARD_SOFT,
  INPUT,
  LABEL,
  SECTION_TITLE,
  BTN_PRIMARY,
  BTN_SECONDARY,
  EMPTY_STATE,
} from '../../lib/ui'

type PetProfileProps = {
  pet: Pet
  foods: FoodLog[]
  onBack: () => void
  onGoFood: (petId: string) => void
  onDeleteFood: (foodId: string) => void
  onDeletePet: (petId: string) => void
  onUpdatePet: (updated: Pet) => void
}

export const PetProfile = ({
  pet,
  foods,
  onBack,
  onGoFood,
  onDeleteFood,
  onDeletePet,
  onUpdatePet,
}: PetProfileProps) => {
  const { t, locale } = usePreferences()
  const mealLabel = (count: number) =>
    count === 1 ? t('profile.mealOne') : t('profile.mealMany', { count })
  const nutrition = averageNutrition(pet.id, foods)
  const [edited, setEdited] = useState(false)
  const [name, setName] = useState(pet.name)
  const [age, setAge] = useState(String(pet.age))
  const [target, setTarget] = useState(String(pet.feeding?.targetGrams ?? 0))
  const [meals, setMeals] = useState(String(pet.feeding?.mealsPerDay ?? 2))
  const [feedingSaved, setFeedingSaved] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [confirmDeletePet, setConfirmDeletePet] = useState(false)

  // Mantiene el formulario en sincronía si cambia la mascota o su plan.
  useEffect(() => {
    setName(pet.name)
    setAge(String(pet.age))
  }, [pet.id, pet.name, pet.age])

  useEffect(() => {
    setTarget(String(pet.feeding?.targetGrams ?? 0))
    setMeals(String(pet.feeding?.mealsPerDay ?? 2))
    setFeedingSaved(false)
  }, [pet.id, pet.feeding?.targetGrams, pet.feeding?.mealsPerDay])

  const petFoods = [...foods.filter(f => f.petId === pet.id)].sort((a, b) =>
    b.date.localeCompare(a.date)
  )
  const today = new Date().toDateString()
  const todayFoods = petFoods.filter(f => new Date(f.date).toDateString() === today)
  const todayGrams = todayFoods.reduce((total, food) => total + foodGrams(food), 0)
  const targetGrams = Math.max(0, Number(target) || 0)
  const progress = targetGrams > 0 ? Math.min(100, Math.round((todayGrams / targetGrams) * 100)) : 0
  const speciesTranslation = speciesKey(pet.species)

  const updateStat = (key: keyof Pet['stats'], delta: number) => {
    const updated: Pet = {
      ...pet,
      stats: { ...pet.stats, [key]: Math.min(100, Math.max(0, pet.stats[key] + delta)) },
    }
    onUpdatePet(updated)
  }

  const saveFeeding = () => {
    onUpdatePet({
      ...pet,
      feeding: {
        targetGrams: Math.max(0, Math.round(Number(target) || 0)),
        mealsPerDay: Math.max(1, Math.min(12, Math.round(Number(meals) || 1))),
      },
    })
    setFeedingSaved(true)
  }

  return (
    <div className={PAGE_NARROW}>
      <div className={PAGE_HEADER}>
        <button
          onClick={onBack}
          className='flex min-h-10 items-center gap-2 text-sm text-ink-soft hover:text-ink'
        >
          <IconArrowLeft /> {t('common.back')}
        </button>
        <button
          onClick={() => {
            if (edited) {
              setName(pet.name)
              setAge(String(pet.age))
              setConfirmDeletePet(false)
            }
            setEdited(!edited)
          }}
          className={`${BTN_SECONDARY} px-3 text-sm font-medium`}
        >
          {edited ? t('common.close') : t('common.edit')}
        </button>
      </div>

      <div className='flex flex-col gap-5 md:flex-row md:gap-6'>
        {/* Avatar + nombre */}
        <div className='flex flex-col items-center gap-3'>
          <AnimalAvatar species={pet.species} size='lg' className='border-2' />
          {edited ? (
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              className={`${INPUT} text-center text-xl font-bold`}
              aria-label={t('common.name')}
            />
          ) : (
            <h2 className='text-center text-2xl font-bold text-ink'>{pet.name}</h2>
          )}
          <p className='text-center text-sm text-ink-soft'>
            {speciesTranslation ? t(speciesTranslation) : pet.species} ·{' '}
            {formatAgeLocalized(pet.age, locale)}
          </p>
          {edited && (
            <>
              <input
                type='number'
                value={age}
                onChange={e => setAge(e.target.value)}
                className={`${INPUT} mt-2 text-center text-sm`}
                aria-label={t('common.age')}
              />
              <p className='mt-1 text-xs text-ink-muted'>{t('common.years')}</p>
            </>
          )}
        </div>

        {/* Estadísticas */}
        <div className='flex-1 space-y-3 md:space-y-4'>
          <h3 className={SECTION_TITLE}>{t('profile.stats')}</h3>
          <StatBlock
            label={t('pets.health')}
            value={pet.stats.health}
            icon={<IconHeart />}
          />
          <StatBlock
            label={t('pets.nutrition')}
            value={nutrition}
            icon={<IconLeaf />}
          />
          <StatBlock
            label={t('pets.mood')}
            value={pet.stats.mood}
            icon={null}
          />
        </div>
      </div>

      {/* Acciones rápidas de cuidado */}
      <section className={`${CARD} p-4 md:p-5`}>
        <h3 className='mb-4 text-sm font-semibold text-ink-soft'>{t('profile.quickCare')}</h3>
        <div className='grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3'>
          <QuickAction label={t('profile.pat')} icon={<IconHeart />} onClick={() => updateStat('mood', 5)} />
          <QuickAction
            label={t('profile.checkHealth')}
            icon={<IconHeart />}
            onClick={() => updateStat('health', 5)}
          />
          <QuickAction
            label={t('profile.logFood')}
            icon={<IconFood />}
            onClick={() => onGoFood(pet.id)}
            secondary
          />
        </div>
      </section>

      {/* Administración de la alimentación */}
      <section className={`${CARD} p-4 md:p-5`}>
        <div className='mb-3 flex flex-wrap items-start justify-between gap-2'>
          <div className='min-w-0'>
            <h3 className='flex items-center gap-2 text-sm font-semibold text-ink-soft'>
              <IconFood /> {t('profile.feeding')}
            </h3>
            <p className='mt-1 text-xs leading-relaxed text-ink-muted'>
              {t('profile.feedingHint', { name: pet.name })}
            </p>
          </div>
          <button
            type='button'
            onClick={() => onGoFood(pet.id)}
            className={`${BTN_PRIMARY} shrink-0 px-3 text-xs`}
          >
            <IconPlus /> {t('profile.addMeal')}
          </button>
        </div>

        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <div>
            <label className={LABEL} htmlFor='feeding-target'>{t('profile.target')}</label>
            <input
              id='feeding-target'
              type='number'
              min={0}
              step={10}
              value={target}
              onChange={e => {
                setTarget(e.target.value)
                setFeedingSaved(false)
              }}
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor='feeding-meals'>{t('profile.mealsPerDay')}</label>
            <input
              id='feeding-meals'
              type='number'
              min={1}
              max={12}
              step={1}
              value={meals}
              onChange={e => {
                setMeals(e.target.value)
                setFeedingSaved(false)
              }}
              className={INPUT}
            />
          </div>
        </div>

        <div className='mt-3 rounded-[12px] border border-line/70 bg-card-soft/60 p-3'>
          <div className='flex flex-wrap items-center justify-between gap-2 text-xs'>
            <span className='font-semibold text-ink-soft'>{t('profile.today')}</span>
            <span className='font-mono font-semibold text-ink'>
              {todayGrams} g{' '}
              {targetGrams > 0 ? (
                <span className='font-sans font-normal text-ink-muted'>
                  {t('profile.ofTarget', { target: targetGrams })}
                </span>
              ) : (
                <span className='font-sans font-normal text-ink-muted'>{t('profile.noTarget')}</span>
              )}
            </span>
          </div>
          <div className='mt-2 h-2 overflow-hidden rounded-full bg-paper-deep'>
            <div
              className='h-full rounded-full bg-sage-500 transition-[width]'
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className='mt-1.5 flex justify-between text-[10px] text-ink-muted'>
            <span>{progress}%</span>
            <span>{mealLabel(todayFoods.length)}</span>
          </div>
        </div>

        <div className='mt-3 flex flex-col gap-2 sm:flex-row sm:items-center'>
          <button
            type='button'
            onClick={saveFeeding}
            className={`${BTN_PRIMARY} flex-1 text-xs sm:flex-none`}
          >
            {t('common.save')}
          </button>
          {feedingSaved && (
            <p className='text-xs font-medium text-sage-600'>{t('profile.feedingSaved')}</p>
          )}
        </div>
      </section>

      {/* Historial de comida */}
      <section className={`${CARD} p-4 md:p-5`}>
        <div className='mb-4 flex items-center justify-between gap-2'>
          <h3 className='flex items-center gap-2 text-sm font-semibold text-ink-soft'>
            <IconFood /> {t('profile.recentFoods')}
          </h3>
          <p className='text-xs text-ink-muted'>
            {mealLabel(petFoods.length)}
          </p>
        </div>
        {petFoods.length === 0 ? (
          <p className={EMPTY_STATE}>{t('profile.noFoods', { name: pet.name })}</p>
        ) : (
          <div className='space-y-2'>
            {petFoods.slice(0, 12).map(food => (
              <div
                key={food.id}
                className='rounded-[8px] border border-line/30 bg-card-soft/50 p-2.5'
              >
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='min-w-0 flex-1'>
                    <p className='break-words text-sm font-medium leading-snug text-ink'>
                      {food.name}
                    </p>
                    <p className='text-xs text-ink-soft'>
                      {foodGrams(food)} g · {t('food.protein')} {food.protein}% ·{' '}
                      {t('food.fat')} {food.fat}% · {food.calories} kcal
                    </p>
                    <p className='text-[10px] text-ink-muted'>
                      {new Date(food.date).toLocaleDateString(locale)}
                    </p>
                  </div>
                  <div className='flex shrink-0 items-center gap-2'>
                    <span className={`font-mono text-xs font-semibold ${statColor(food.points)}`}>
                      {food.points} pts
                    </span>
                    {confirmDeleteId === food.id ? (
                      <div className='flex items-center gap-1'>
                        <button
                          type='button'
                          onClick={() => {
                            onDeleteFood(food.id)
                            setConfirmDeleteId(null)
                          }}
                          className='rounded-full border border-rose-400/50 bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-600'
                        >
                          {t('common.delete')}
                        </button>
                        <button
                          type='button'
                          onClick={() => setConfirmDeleteId(null)}
                          className='rounded-full border border-line px-2 py-1 text-[10px] font-medium text-ink-soft'
                        >
                          {t('common.cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type='button'
                        onClick={() => setConfirmDeleteId(food.id)}
                        className='rounded-full border border-line px-2 py-1 text-[10px] font-medium text-ink-muted transition-colors hover:border-rose-400/50 hover:text-rose-500'
                        aria-label={t('profile.removeMeal')}
                        title={t('profile.confirmRemove')}
                      >
                        {t('common.delete')}
                      </button>
                    )}
                  </div>
                </div>
                <FoodBreakdown food={food} />
              </div>
            ))}
          </div>
        )}
      </section>

      {edited && (
        <div className='space-y-3'>
          <div className='flex gap-3'>
            <button
              onClick={() => {
                const updated: Pet = {
                  ...pet,
                  name: name.trim() || pet.name,
                  age: Math.max(0, Number(age) || pet.age),
                }
                onUpdatePet(updated)
                setEdited(false)
                setConfirmDeletePet(false)
              }}
              className={`${BTN_PRIMARY} flex-1 px-4 text-sm font-semibold`}
            >
              {t('profile.saveChanges')}
            </button>
            <button
              onClick={() => {
                setName(pet.name)
                setAge(String(pet.age))
                setEdited(false)
                setConfirmDeletePet(false)
              }}
              className={`${BTN_SECONDARY} flex-1 px-4 text-sm font-semibold`}
            >
              {t('common.cancel')}
            </button>
          </div>

          <section className='rounded-[12px] border border-rose-400/30 bg-rose-500/5 p-4'>
            <h3 className={SECTION_TITLE}>{t('profile.dangerZone')}</h3>
            <p className='mt-1 text-xs leading-relaxed text-ink-muted'>
              {t('profile.removePetHint', { name: pet.name })}
            </p>
            {confirmDeletePet ? (
              <div className='mt-3 rounded-[10px] border border-rose-400/30 bg-rose-500/10 p-3'>
                <p className='text-sm font-semibold text-rose-600'>
                  {t('profile.removePetConfirm', { name: pet.name })}
                </p>
                <div className='mt-3 flex flex-col gap-2 sm:flex-row'>
                  <button
                    type='button'
                    onClick={() => onDeletePet(pet.id)}
                    className='inline-flex min-h-11 flex-1 items-center justify-center rounded-[8px] border border-rose-400/50 bg-rose-500/20 px-4 py-2.5 text-sm font-semibold text-rose-600 transition-all hover:bg-rose-500/30 touch-manipulation'
                  >
                    {t('profile.removePetYes')}
                  </button>
                  <button
                    type='button'
                    onClick={() => setConfirmDeletePet(false)}
                    className={`${BTN_SECONDARY} flex-1 px-4 text-sm font-semibold`}
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type='button'
                onClick={() => setConfirmDeletePet(true)}
                className='mt-3 inline-flex min-h-11 items-center justify-center rounded-[8px] border border-rose-400/50 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-600 transition-all hover:bg-rose-500/25 touch-manipulation'
              >
                {t('profile.removePet')}
              </button>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

type StatBlockProps = {
  label: string
  value: number
  icon: ReactNode | null
}

const StatBlock = ({ label, value, icon }: StatBlockProps) => (
  <div className={`${CARD_SOFT} flex items-center justify-between gap-2 p-3.5 md:p-4`}>
    <div className='flex min-w-0 items-center gap-3'>
      <div className='rounded-[8px] border border-line bg-card p-2'>
        {icon ? icon : <IconSparkles className='text-ink-muted' />}
      </div>
      <div className='min-w-0'>
        <p className='truncate text-xs uppercase tracking-wider text-ink-soft'>{label}</p>
        <p className={`text-xl font-bold ${statColor(value)}`}>{value}</p>
      </div>
    </div>
    <span className={`shrink-0 font-mono text-xs ${statColor(value)}`}>
      {value >= 70 ? 'OK' : value >= 40 ? '~' : '!'}
    </span>
  </div>
)

type QuickActionProps = {
  label: string
  icon: ReactNode
  onClick: () => void
  secondary?: boolean
}

const QuickAction = ({ label, icon, onClick, secondary }: QuickActionProps) => (
  <button
    onClick={onClick}
    className={`flex min-h-14 items-center justify-center gap-2 rounded-[10px] border p-3 transition-all touch-manipulation sm:flex-col ${
      secondary
        ? 'border-line text-ink-soft hover:bg-card-soft hover:text-ink'
        : 'border-line bg-card-soft/50 text-ink hover:bg-paper-deep'
    }`}
  >
    <span className='text-lg'>{icon}</span>
    <span className='text-xs font-medium'>{label}</span>
  </button>
)
