import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  statColor,
  foodGrams,
  petAgeYears,
  newId,
  parseDateOnly,
  type AppData,
  type ActivityLevel,
  type Pet,
} from '../../lib/storage'
import { averageNutrition } from '../../lib/nutrition'
import { estimateDailyKcal, foodKcalPer100g, gramsForKcal } from '../../lib/ration'
import { downloadFile } from '../../lib/backup'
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
  IconTrash,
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
  data: AppData
  update: (updater: (prev: AppData) => AppData) => void
  onBack: () => void
  onGoFood: (petId: string) => void
  onDeletePet: (petId: string) => void
}

type TimelineItem = {
  id: string
  date: string
  kind: 'food' | 'weight' | 'episode' | 'note' | 'activity' | 'care'
  title: string
  detail?: string
}

const TIMELINE_PAGE = 12
const TIMELINE_MAX_PER_TYPE = 30

export const PetProfile = ({
  pet,
  data,
  update,
  onBack,
  onGoFood,
  onDeletePet,
}: PetProfileProps) => {
  const { t, locale } = usePreferences()
  const mealLabel = (count: number) =>
    count === 1 ? t('profile.mealOne') : t('profile.mealMany', { count })
  const age = petAgeYears(pet)
  const nutrition = averageNutrition(pet.id, data.foods)
  const [edited, setEdited] = useState(false)
  const [name, setName] = useState(pet.name)
  const [birthDate, setBirthDate] = useState(pet.birthDate ?? '')
  const [activity, setActivity] = useState<ActivityLevel>(pet.activity ?? 'normal')
  const [neutered, setNeutered] = useState(!!pet.neutered)
  const [vetName, setVetName] = useState(pet.vetName ?? '')
  const [vetPhone, setVetPhone] = useState(pet.vetPhone ?? '')
  const [emergencyPhone, setEmergencyPhone] = useState(pet.emergencyPhone ?? '')
  const [allergies, setAllergies] = useState(pet.allergies ?? '')
  const [medication, setMedication] = useState(pet.medication ?? '')
  const [microchip, setMicrochip] = useState(pet.microchip ?? '')
  const [target, setTarget] = useState(String(pet.feeding?.targetGrams ?? 0))
  const [meals, setMeals] = useState(String(pet.feeding?.mealsPerDay ?? 2))
  const [feedingSaved, setFeedingSaved] = useState(false)
  const [rationApplied, setRationApplied] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [confirmDeletePet, setConfirmDeletePet] = useState(false)

  // Peso
  const [weightKg, setWeightKg] = useState('')
  const [bcs, setBcs] = useState('')
  const [weightNote, setWeightNote] = useState('')
  const [weightSaved, setWeightSaved] = useState(false)

  // Notas
  const [noteText, setNoteText] = useState('')

  // Exportación
  const [exportMessage, setExportMessage] = useState<string | null>(null)

  // Línea de tiempo paginada
  const [timelineLimit, setTimelineLimit] = useState(TIMELINE_PAGE)

  // Mantiene el formulario en sincronía si cambia la mascota o su plan.
  useEffect(() => {
    setName(pet.name)
    setBirthDate(pet.birthDate ?? '')
    setActivity(pet.activity ?? 'normal')
    setNeutered(!!pet.neutered)
    setVetName(pet.vetName ?? '')
    setVetPhone(pet.vetPhone ?? '')
    setEmergencyPhone(pet.emergencyPhone ?? '')
    setAllergies(pet.allergies ?? '')
    setMedication(pet.medication ?? '')
    setMicrochip(pet.microchip ?? '')
  }, [
    pet.id,
    pet.name,
    pet.birthDate,
    pet.activity,
    pet.neutered,
    pet.vetName,
    pet.vetPhone,
    pet.emergencyPhone,
    pet.allergies,
    pet.medication,
    pet.microchip,
  ])

  useEffect(() => {
    setTarget(String(pet.feeding?.targetGrams ?? 0))
    setMeals(String(pet.feeding?.mealsPerDay ?? 2))
    setFeedingSaved(false)
    setRationApplied(false)
  }, [pet.id, pet.feeding?.targetGrams, pet.feeding?.mealsPerDay])

  useEffect(() => {
    setTimelineLimit(TIMELINE_PAGE)
    setWeightSaved(false)
    setExportMessage(null)
  }, [pet.id])

  const petFoods = data.foods
    .filter(food => food.petId === pet.id)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
  const today = new Date().toDateString()
  const todayFoods = petFoods.filter(food => new Date(food.date).toDateString() === today)
  const todayGrams = todayFoods.reduce((total, food) => total + foodGrams(food), 0)
  const targetGrams = Math.max(0, Number(target) || 0)
  const progress = targetGrams > 0 ? Math.min(100, Math.round((todayGrams / targetGrams) * 100)) : 0
  const perMealTarget =
    targetGrams > 0 ? Math.round(targetGrams / Math.max(1, Math.min(12, Number(meals) || 1))) : 0

  const petWeights = data.weights
    .filter(entry => entry.petId === pet.id)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
  const latestWeight = petWeights[0]
  const petEpisodes = data.healthEpisodes
    .filter(episode => episode.petId === pet.id)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
  const petNotes = data.notes
    .filter(note => note.petId === pet.id)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
  const petActivityLogs = data.activityLogs.filter(item => item.petId === pet.id)
  const petCareLogs = data.careLogs.filter(item => item.petId === pet.id)
  const petReminders = data.reminders
    .filter(reminder => reminder.petId === pet.id && !reminder.done)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
  const speciesTranslation = speciesKey(pet.species)

  const timeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [
      ...petFoods.slice(0, TIMELINE_MAX_PER_TYPE).map(food => ({
        id: `food-${food.id}`,
        date: food.date,
        kind: 'food' as const,
        title: food.name,
        detail: `${foodGrams(food)} g · ${food.points} pts`,
      })),
      ...petWeights.slice(0, TIMELINE_MAX_PER_TYPE).map(entry => ({
        id: `weight-${entry.id}`,
        date: entry.date,
        kind: 'weight' as const,
        title: `${entry.kg} kg${entry.bcs ? ` · BCS ${entry.bcs}/9` : ''}`,
        detail: entry.note,
      })),
      ...petEpisodes.slice(0, TIMELINE_MAX_PER_TYPE).map(episode => ({
        id: `episode-${episode.id}`,
        date: episode.date,
        kind: 'episode' as const,
        title: episode.conditionName,
        detail: episode.notes,
      })),
      ...petNotes.slice(0, TIMELINE_MAX_PER_TYPE).map(note => ({
        id: `note-${note.id}`,
        date: note.date,
        kind: 'note' as const,
        title: note.text,
      })),
      ...petActivityLogs.slice(0, TIMELINE_MAX_PER_TYPE).map(item => ({
        id: `activity-${item.id}`,
        date: item.date,
        kind: 'activity' as const,
        title: item.name,
      })),
      ...petCareLogs.slice(0, TIMELINE_MAX_PER_TYPE).map(item => ({
        id: `care-${item.id}`,
        date: item.date,
        kind: 'care' as const,
        title: item.label,
      })),
    ]
    return items.sort((a, b) => b.date.localeCompare(a.date))
  }, [petFoods, petWeights, petEpisodes, petNotes, petActivityLogs, petCareLogs])

  const visibleTimeline = timeline.slice(0, timelineLimit)
  const remainingTimeline = Math.max(0, timeline.length - visibleTimeline.length)

  const weightSeries = petWeights
    .slice(0, 12)
    .slice()
    .reverse()
  const estimate = useMemo(
    () => estimateDailyKcal(pet, latestWeight?.kg),
    [pet, latestWeight?.kg]
  )
  const latestFoodKcal = useMemo(() => {
    for (const food of petFoods) {
      const value = foodKcalPer100g(food)
      if (value) return Math.round(value)
    }
    return null
  }, [petFoods])
  const kcalPer100g = latestFoodKcal ?? 350
  const suggestedGrams = estimate
    ? gramsForKcal(estimate.der, kcalPer100g)
    : null

  const logCare = (kind: string, label: string, stat: keyof Pet['stats'], delta: number) => {
    update(prev => ({
      ...prev,
      pets: prev.pets.map(p =>
        p.id === pet.id
          ? {
              ...p,
              stats: {
                ...p.stats,
                [stat]: Math.min(100, Math.max(0, p.stats[stat] + delta)),
              },
            }
          : p
      ),
      careLogs: [
        ...prev.careLogs,
        { id: newId(), petId: pet.id, kind, label, date: new Date().toISOString() },
      ],
    }))
  }

  const saveFeeding = () => {
    update(prev => ({
      ...prev,
      pets: prev.pets.map(p =>
        p.id === pet.id
          ? {
              ...p,
              feeding: {
                targetGrams: Math.max(0, Math.round(Number(target) || 0)),
                mealsPerDay: Math.max(1, Math.min(12, Math.round(Number(meals) || 1))),
              },
            }
          : p
      ),
    }))
    setFeedingSaved(true)
  }

  const applyRationTarget = () => {
    if (!suggestedGrams) return
    update(prev => ({
      ...prev,
      pets: prev.pets.map(p =>
        p.id === pet.id
          ? {
              ...p,
              feeding: {
                targetGrams: suggestedGrams,
                mealsPerDay: Math.max(1, Math.min(12, Math.round(Number(meals) || 1))),
              },
            }
          : p
      ),
    }))
    setTarget(String(suggestedGrams))
    setRationApplied(true)
    setFeedingSaved(false)
  }

  const saveProfile = () => {
    const parsedBirth = birthDate ? parseDateOnly(birthDate) : null
    const normalizedBirth = parsedBirth ? birthDate : undefined
    const nextAge =
      normalizedBirth ? petAgeYears({ birthDate: normalizedBirth, age: pet.age }) : pet.age
    update(prev => ({
      ...prev,
      pets: prev.pets.map(p =>
        p.id === pet.id
          ? {
              ...p,
              name: name.trim() || p.name,
              age: Math.max(0, Math.round(nextAge * 100) / 100),
              birthDate: normalizedBirth,
              activity,
              neutered,
              vetName: vetName.trim() || undefined,
              vetPhone: vetPhone.trim() || undefined,
              emergencyPhone: emergencyPhone.trim() || undefined,
              allergies: allergies.trim() || undefined,
              medication: medication.trim() || undefined,
              microchip: microchip.trim() || undefined,
            }
          : p
      ),
    }))
    setEdited(false)
    setConfirmDeletePet(false)
  }

  const resetProfileForm = () => {
    setName(pet.name)
    setBirthDate(pet.birthDate ?? '')
    setActivity(pet.activity ?? 'normal')
    setNeutered(!!pet.neutered)
    setVetName(pet.vetName ?? '')
    setVetPhone(pet.vetPhone ?? '')
    setEmergencyPhone(pet.emergencyPhone ?? '')
    setAllergies(pet.allergies ?? '')
    setMedication(pet.medication ?? '')
    setMicrochip(pet.microchip ?? '')
    setEdited(false)
    setConfirmDeletePet(false)
  }

  const addWeight = () => {
    const kg = Number(weightKg)
    if (!Number.isFinite(kg) || kg <= 0) return
    const parsedBcs = Number(bcs)
    update(prev => ({
      ...prev,
      weights: [
        ...prev.weights,
        {
          id: newId(),
          petId: pet.id,
          date: new Date().toISOString(),
          kg: Math.round(kg * 100) / 100,
          bcs:
            Number.isFinite(parsedBcs) && parsedBcs >= 1 && parsedBcs <= 9
              ? Math.round(parsedBcs)
              : undefined,
          note: weightNote.trim() || undefined,
        },
      ],
    }))
    setWeightKg('')
    setBcs('')
    setWeightNote('')
    setWeightSaved(true)
  }

  const deleteWeight = (id: string) => {
    update(prev => ({ ...prev, weights: prev.weights.filter(entry => entry.id !== id) }))
  }

  const addNote = () => {
    const text = noteText.trim()
    if (!text) return
    update(prev => ({
      ...prev,
      notes: [
        ...prev.notes,
        { id: newId(), petId: pet.id, date: new Date().toISOString(), text },
      ],
    }))
    setNoteText('')
  }

  const deleteNote = (id: string) => {
    update(prev => ({ ...prev, notes: prev.notes.filter(note => note.id !== id) }))
  }

  const deleteFood = (foodId: string) => {
    update(prev => ({ ...prev, foods: prev.foods.filter(food => food.id !== foodId) }))
    setConfirmDeleteId(null)
  }

  const toggleEpisode = (episodeId: string) => {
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

  const buildCareSheet = (): string => {
    const speciesLabel = speciesTranslation ? t(speciesTranslation) : pet.species
    const lines = [
      `# ${t('profile.careSheetTitle', { name: pet.name })}`,
      t('profile.reportSpeciesAge', { species: speciesLabel, age: formatAgeLocalized(age, locale) }),
      latestWeight ? t('profile.reportWeight', { weight: latestWeight.kg }) : '',
      pet.feeding
        ? t('profile.reportDailyRation', {
            amount:
              pet.feeding.targetGrams > 0
                ? `${pet.feeding.targetGrams} g`
                : t('profile.reportUndefined'),
            meals: pet.feeding.mealsPerDay,
          })
        : '',
      pet.allergies ? t('profile.reportAllergies', { value: pet.allergies }) : '',
      pet.medication ? t('profile.reportMedication', { value: pet.medication }) : '',
      pet.microchip ? t('profile.reportMicrochip', { value: pet.microchip }) : '',
      pet.vetName || pet.vetPhone
        ? t('profile.reportVet', { value: [pet.vetName, pet.vetPhone].filter(Boolean).join(' · ') })
        : '',
      pet.emergencyPhone ? t('profile.reportEmergencyPhone', { value: pet.emergencyPhone }) : '',
      '',
      `## ${t('profile.reportRecentNotes')}`,
      ...petNotes.slice(0, 5).map(note => `- ${new Date(note.date).toLocaleDateString(locale)}: ${note.text}`),
      '',
      `## ${t('profile.reportPendingReminders')}`,
      ...petReminders.slice(0, 5).map(reminder => `- ${new Date(reminder.date).toLocaleString(locale)}: ${reminder.title}`),
      '',
      `## ${t('profile.reportRecentMeals')}`,
      ...petFoods.slice(0, 5).map(food => `- ${new Date(food.date).toLocaleDateString(locale)}: ${food.name} (${foodGrams(food)} g, ${food.points} pts)`),
    ]
    return lines.filter(line => line !== undefined).join('\n')
  }

  const buildVetReport = (): string => {
    const speciesLabel = speciesTranslation ? t(speciesTranslation) : pet.species
    const activityLabel =
      pet.activity === 'low'
        ? t('pets.activityLow')
        : pet.activity === 'high'
          ? t('pets.activityHigh')
          : t('pets.activityNormal')
    const lines = [
      `# ${t('profile.vetReportTitle', { name: pet.name })}`,
      `${t('profile.reportSpeciesAge', { species: speciesLabel, age: formatAgeLocalized(age, locale) })}${pet.birthDate ? ` ${t('profile.reportBirthDate', { date: pet.birthDate })}` : ''}`,
      t('profile.reportNeutered', {
        value: pet.neutered ? t('profile.reportYes') : t('profile.reportNo'),
      }),
      t('profile.reportActivityLevel', { value: activityLabel }),
      '',
      `## ${t('profile.reportContacts')}`,
      t('profile.reportVet', { value: pet.vetName ?? '—' }),
      t('profile.reportPhone', { value: pet.vetPhone ?? '—' }),
      t('profile.reportEmergencyPhone', { value: pet.emergencyPhone ?? '—' }),
      t('profile.reportAllergies', { value: pet.allergies ?? '—' }),
      t('profile.reportMedication', { value: pet.medication ?? '—' }),
      t('profile.reportMicrochip', { value: pet.microchip ?? '—' }),
      '',
      `## ${t('profile.reportWeightBcs')}`,
      ...petWeights.slice(0, 20).map(entry => `- ${t('profile.reportWeightLine', { date: new Date(entry.date).toLocaleDateString(locale), weight: entry.kg })}${entry.bcs ? ` · BCS ${entry.bcs}/9` : ''}${entry.note ? ` · ${entry.note}` : ''}`),
      '',
      `## ${t('profile.reportFeeding')}`,
      pet.feeding
        ? t('profile.reportGoal', {
            amount:
              pet.feeding.targetGrams > 0
                ? t('profile.reportDailyAmount', { grams: pet.feeding.targetGrams })
                : t('profile.reportUndefined'),
            meals: pet.feeding.mealsPerDay,
          })
        : t('profile.reportNoFeedingPlan'),
      ...petFoods.slice(0, 15).map(food =>
        `- ${t('profile.reportMealLine', {
          date: new Date(food.date).toLocaleDateString(locale),
          name: food.name,
          grams: foodGrams(food),
          kcal: food.calories,
          protein: food.protein,
          fat: food.fat,
          fiber: food.fiber,
          points: food.points,
        })}`
      ),
      '',
      `## ${t('profile.reportHealthEpisodes')}`,
      ...petEpisodes.slice(0, 20).map(episode => `- ${new Date(episode.date).toLocaleDateString(locale)}: ${episode.conditionName}${episode.resolved ? ` (${t('profile.reportResolved')})` : ''}${episode.notes ? ` · ${episode.notes}` : ''}`),
      '',
      `## ${t('profile.reportNotes')}`,
      ...petNotes.slice(0, 20).map(note => `- ${new Date(note.date).toLocaleDateString(locale)}: ${note.text}`),
    ]
    return lines.join('\n')
  }

  const slug = pet.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'pet'

  const handleExportReport = () => {
    downloadFile(`kylo-${slug}-vet-report.md`, buildVetReport(), 'text/markdown')
    setExportMessage(t('profile.exportDone'))
  }

  const handleExportCareSheet = () => {
    downloadFile(`kylo-${slug}-care-sheet.md`, buildCareSheet(), 'text/markdown')
    setExportMessage(t('profile.exportDone'))
  }

  const handleCopyCareSheet = async () => {
    try {
      await navigator.clipboard.writeText(buildCareSheet())
      setExportMessage(t('profile.copied'))
    } catch {
      downloadFile(`${slug}-care-sheet.md`, buildCareSheet(), 'text/markdown')
      setExportMessage(t('profile.exportDone'))
    }
  }

  const timelineLabel: Record<TimelineItem['kind'], string> = {
    food: t('profile.timelineFood'),
    weight: t('profile.timelineWeight'),
    episode: t('profile.timelineEpisode'),
    note: t('profile.timelineNote'),
    activity: t('profile.timelineActivity'),
    care: t('profile.timelineCare'),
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
            if (edited) resetProfileForm()
            else setEdited(true)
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
            {age > 0 ? formatAgeLocalized(age, locale) : t('profile.ageUnknown')}
          </p>
          {edited && (
            <div className='w-full space-y-2'>
              <label className={LABEL} htmlFor='pet-birth-date'>{t('pets.birthDate')}</label>
              <input
                id='pet-birth-date'
                type='date'
                value={birthDate}
                onChange={e => setBirthDate(e.target.value)}
                className={`${INPUT} text-sm`}
              />
              {birthDate && parseDateOnly(birthDate) && (
                <p className='text-center text-xs text-ink-muted'>
                  {t('profile.ageComputed', {
                    age: formatAgeLocalized(
                      petAgeYears({ birthDate, age: pet.age }),
                      locale
                    ),
                  })}
                </p>
              )}
            </div>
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

      {edited && (
        <section className={`${CARD} space-y-4 p-4 md:p-5`}>
          <h2 className={SECTION_TITLE}>{t('pets.medicalInfo')}</h2>
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            <div>
              <label className={LABEL} htmlFor='pet-activity'>{t('pets.activity')}</label>
              <select
                id='pet-activity'
                value={activity}
                onChange={e => setActivity(e.target.value as ActivityLevel)}
                className={INPUT}
              >
                <option value='low'>{t('pets.activityLow')}</option>
                <option value='normal'>{t('pets.activityNormal')}</option>
                <option value='high'>{t('pets.activityHigh')}</option>
              </select>
            </div>
            <label className='flex min-h-11 items-center gap-2 self-end rounded-[12px] border border-line bg-card-soft px-3 text-sm text-ink-soft'>
              <input
                type='checkbox'
                checked={neutered}
                onChange={e => setNeutered(e.target.checked)}
                className='h-4 w-4 accent-clay-500'
              />
              {t('pets.neutered')}
            </label>
            <div>
              <label className={LABEL} htmlFor='pet-vet-name'>{t('pets.vetName')}</label>
              <input id='pet-vet-name' value={vetName} onChange={e => setVetName(e.target.value)} className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor='pet-vet-phone'>{t('pets.vetPhone')}</label>
              <input id='pet-vet-phone' type='tel' value={vetPhone} onChange={e => setVetPhone(e.target.value)} className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor='pet-emergency-phone'>{t('pets.emergencyPhone')}</label>
              <input id='pet-emergency-phone' type='tel' value={emergencyPhone} onChange={e => setEmergencyPhone(e.target.value)} className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor='pet-microchip'>{t('pets.microchip')}</label>
              <input id='pet-microchip' value={microchip} onChange={e => setMicrochip(e.target.value)} className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor='pet-allergies'>{t('pets.allergies')}</label>
              <input id='pet-allergies' value={allergies} onChange={e => setAllergies(e.target.value)} className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor='pet-medication'>{t('pets.medication')}</label>
              <input id='pet-medication' value={medication} onChange={e => setMedication(e.target.value)} className={INPUT} />
            </div>
          </div>
          <button type='button' onClick={saveProfile} className={`${BTN_PRIMARY} w-full text-sm`}>
            {t('profile.saveChanges')}
          </button>
        </section>
      )}

      {/* Acciones rápidas de cuidado */}
      <section className={`${CARD} p-4 md:p-5`}>
        <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
          <h3 className='text-sm font-semibold text-ink-soft'>{t('profile.quickCare')}</h3>
          <div className='flex flex-wrap gap-1.5'>
            <button
              type='button'
              onClick={handleExportReport}
              className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
            >
              {t('profile.exportReport')}
            </button>
            <button
              type='button'
              onClick={handleExportCareSheet}
              className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
            >
              {t('profile.exportCareSheet')}
            </button>
            <button
              type='button'
              onClick={handleCopyCareSheet}
              className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
            >
              {t('profile.copyCareSheet')}
            </button>
          </div>
        </div>
        {exportMessage && (
          <p className='mb-3 text-xs font-medium text-sage-600'>{exportMessage}</p>
        )}
        <div className='grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3'>
          <QuickAction
            label={t('profile.pat')}
            icon={<IconHeart />}
            onClick={() => logCare('affection', t('profile.pat'), 'mood', 5)}
          />
          <QuickAction
            label={t('profile.checkHealth')}
            icon={<IconHeart />}
            onClick={() => logCare('health', t('profile.checkHealth'), 'health', 5)}
          />
          <QuickAction
            label={t('profile.quickGrooming')}
            icon={<IconSparkles />}
            onClick={() => logCare('grooming', t('profile.quickGrooming'), 'mood', 3)}
          />
          <QuickAction
            label={t('profile.quickWalk')}
            icon={<IconLeaf />}
            onClick={() => logCare('play', t('profile.quickWalk'), 'mood', 4)}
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
            <span>
              {mealLabel(todayFoods.length)}
              {perMealTarget > 0 && ` · ${t('food.targetPerMeal', { grams: perMealTarget })}`}
            </span>
          </div>
        </div>

        {/* Calculadora orientativa de ración diaria */}
        <div className='mt-3 rounded-[12px] border border-sage-300/70 bg-sage-50/60 p-3'>
          <p className='text-xs font-semibold text-ink-soft'>{t('profile.rationCalc')}</p>
          {estimate ? (
            <div className='mt-1.5 space-y-1.5 text-xs text-ink-soft'>
              <p className='font-mono'>
                {t('profile.rationCalcResult', {
                  kcal: Math.round(estimate.der),
                  factor: estimate.factor.toFixed(1),
                })}
              </p>
              {suggestedGrams && (
                <p>
                  {t('profile.rationCalcGrams', {
                    kcalPer100g,
                    grams: suggestedGrams,
                  })}
                </p>
              )}
              <p className='text-[10px] text-ink-muted'>{t('profile.rationCalcHint')}</p>
              {suggestedGrams && (
                <button
                  type='button'
                  onClick={applyRationTarget}
                  className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                >
                  {t('profile.rationCalcApply')}
                </button>
              )}
              {rationApplied && (
                <p className='text-[11px] font-medium text-sage-600'>
                  {t('profile.rationCalcApplied')}
                </p>
              )}
            </div>
          ) : (
            <p className='mt-1.5 text-xs text-ink-muted'>{t('profile.rationCalcNeedWeight')}</p>
          )}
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

      {/* Peso y condición corporal */}
      <section className={`${CARD} p-4 md:p-5`}>
        <h3 className={SECTION_TITLE}>{t('profile.weight')}</h3>
        <div className='mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4'>
          <div>
            <label className={LABEL} htmlFor='weight-kg'>{t('profile.weightKg')}</label>
            <input
              id='weight-kg'
              type='number'
              min={0}
              step={0.1}
              value={weightKg}
              onChange={e => {
                setWeightKg(e.target.value)
                setWeightSaved(false)
              }}
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor='weight-bcs'>{t('profile.bcs')}</label>
            <input
              id='weight-bcs'
              type='number'
              min={1}
              max={9}
              step={1}
              value={bcs}
              onChange={e => setBcs(e.target.value)}
              className={INPUT}
            />
          </div>
          <div className='sm:col-span-2'>
            <label className={LABEL} htmlFor='weight-note'>{t('profile.weightNote')}</label>
            <input
              id='weight-note'
              value={weightNote}
              onChange={e => setWeightNote(e.target.value)}
              className={INPUT}
            />
          </div>
        </div>
        <p className='mt-1 text-[10px] text-ink-muted'>{t('profile.bcsHint')}</p>
        <div className='mt-3 flex flex-wrap items-center gap-2'>
          <button
            type='button'
            onClick={addWeight}
            disabled={!weightKg || Number(weightKg) <= 0}
            className={`${BTN_PRIMARY} px-4 text-xs disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <IconPlus /> {t('profile.addWeight')}
          </button>
          {weightSaved && <p className='text-xs font-medium text-sage-600'>{t('profile.weightSaved')}</p>}
        </div>

        {weightSeries.length > 1 && (
          <div className='mt-4'>
            <p className='mb-1 text-[10px] uppercase tracking-wide text-ink-muted'>
              {t('profile.weightChart')}
            </p>
            <WeightChart values={weightSeries.map(entry => entry.kg)} />
          </div>
        )}

        {petWeights.length === 0 ? (
          <p className='mt-3 text-xs text-ink-muted'>{t('profile.noWeights')}</p>
        ) : (
          <ul className='mt-3 space-y-1.5'>
            {petWeights.slice(0, 6).map(entry => (
              <li
                key={entry.id}
                className='flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-line/40 bg-card-soft/50 px-2.5 py-2 text-xs'
              >
                <span className='min-w-0 text-ink-soft'>
                  <b className='font-mono'>{entry.kg} kg</b>
                  {entry.bcs ? ` · BCS ${entry.bcs}/9` : ''}
                  {entry.note ? ` · ${entry.note}` : ''}{' '}
                  <span className='text-[10px] text-ink-muted'>
                    {new Date(entry.date).toLocaleDateString(locale)}
                  </span>
                </span>
                <button
                  type='button'
                  onClick={() => deleteWeight(entry.id)}
                  aria-label={t('profile.deleteWeight')}
                  className='rounded-full p-1 text-ink-muted transition-colors hover:text-rose-500'
                >
                  <IconTrash />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Episodios de salud */}
      <section className={`${CARD} p-4 md:p-5`}>
        <h3 className={SECTION_TITLE}>{t('health.episodes')}</h3>
        {petEpisodes.length === 0 ? (
          <p className='mt-2 text-xs text-ink-muted'>{t('health.noEpisodes')}</p>
        ) : (
          <ul className='mt-3 space-y-2'>
            {petEpisodes.slice(0, 8).map(episode => (
              <li
                key={episode.id}
                className='rounded-[10px] border border-line/40 bg-card-soft/50 p-2.5 text-xs'
              >
                <div className='flex flex-wrap items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='font-semibold text-ink'>{episode.conditionName}</p>
                    <p className='text-[10px] text-ink-muted'>
                      {new Date(episode.date).toLocaleDateString(locale)}
                    </p>
                    {episode.notes && <p className='mt-1 text-ink-soft'>{episode.notes}</p>}
                  </div>
                  <div className='flex shrink-0 items-center gap-1.5'>
                    <button
                      type='button'
                      onClick={() => toggleEpisode(episode.id)}
                      className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${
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
                      className='rounded-full p-1 text-ink-muted transition-colors hover:text-rose-500'
                    >
                      <IconTrash />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Diario y notas */}
      <section className={`${CARD} p-4 md:p-5`}>
        <h3 className={SECTION_TITLE}>{t('profile.notes')}</h3>
        <div className='mt-3 flex flex-col gap-2 sm:flex-row'>
          <textarea
            value={noteText}
            onChange={e => setNoteText(e.target.value)}
            placeholder={t('profile.notePlaceholder', { name: pet.name })}
            rows={2}
            className={`${INPUT} min-h-11 flex-1 resize-y text-sm`}
          />
          <button
            type='button'
            onClick={addNote}
            disabled={!noteText.trim()}
            className={`${BTN_PRIMARY} shrink-0 px-4 text-xs disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <IconPlus /> {t('profile.addNote')}
          </button>
        </div>
        {petNotes.length === 0 ? (
          <p className='mt-3 text-xs text-ink-muted'>{t('profile.noNotes')}</p>
        ) : (
          <ul className='mt-3 space-y-2'>
            {petNotes.slice(0, 8).map(note => (
              <li
                key={note.id}
                className='flex items-start justify-between gap-2 rounded-[10px] border border-line/40 bg-card-soft/50 p-2.5 text-xs'
              >
                <div className='min-w-0'>
                  <p className='whitespace-pre-wrap break-words text-ink-soft'>{note.text}</p>
                  <p className='mt-1 text-[10px] text-ink-muted'>
                    {new Date(note.date).toLocaleString(locale)}
                  </p>
                </div>
                <button
                  type='button'
                  onClick={() => deleteNote(note.id)}
                  aria-label={t('profile.deleteNote')}
                  className='shrink-0 rounded-full p-1 text-ink-muted transition-colors hover:text-rose-500'
                >
                  <IconTrash />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Línea de tiempo */}
      <section className={`${CARD} p-4 md:p-5`}>
        <h3 className={SECTION_TITLE}>{t('profile.timeline')}</h3>
        {timeline.length === 0 ? (
          <p className='mt-2 text-sm text-ink-muted'>{t('profile.noTimeline')}</p>
        ) : (
          <>
            <ol className='mt-3 space-y-2 border-l border-line/70 pl-3'>
              {visibleTimeline.map(item => (
                <li key={item.id} className='relative text-xs'>
                  <span className='absolute -left-[17px] top-1.5 h-2 w-2 rounded-full bg-clay-400' aria-hidden='true' />
                  <div className='flex flex-wrap items-baseline justify-between gap-x-2'>
                    <span className='text-[10px] font-bold uppercase tracking-wide text-clay-600'>
                      {timelineLabel[item.kind]}
                    </span>
                    <span className='text-[10px] text-ink-muted'>
                      {new Date(item.date).toLocaleString(locale)}
                    </span>
                  </div>
                  <p className='break-words text-ink-soft'>{item.title}</p>
                  {item.detail && <p className='text-[10px] text-ink-muted'>{item.detail}</p>}
                </li>
              ))}
            </ol>
            {remainingTimeline > 0 && (
              <button
                type='button'
                onClick={() => setTimelineLimit(count => count + TIMELINE_PAGE)}
                className={`${BTN_SECONDARY} mt-3 w-full text-xs`}
              >
                {t('profile.timelineMore', { count: remainingTimeline })}
              </button>
            )}
          </>
        )}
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
                          onClick={() => deleteFood(food.id)}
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
                <FoodBreakdown food={food} customIngredients={data.customIngredients} />
              </div>
            ))}
          </div>
        )}
      </section>

      {edited && (
        <div className='space-y-3'>
          <div className='flex gap-3'>
            <button
              onClick={saveProfile}
              className={`${BTN_PRIMARY} flex-1 px-4 text-sm font-semibold`}
            >
              {t('profile.saveChanges')}
            </button>
            <button
              onClick={resetProfileForm}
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

const WeightChart = ({ values }: { values: number[] }) => {
  if (values.length === 0) return null
  const width = 300
  const height = 70
  const padding = 8
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const points = values
    .map((value, index) => {
      const x =
        values.length === 1
          ? width / 2
          : padding + (index / (values.length - 1)) * (width - padding * 2)
      const y = height - padding - ((value - min) / range) * (height - padding * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className='h-16 w-full' role='img' aria-label='weight-chart'>
      <polyline
        points={points}
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        className='text-clay-500'
      />
      {values.length === 1 && (
        <circle
          cx={width / 2}
          cy={height / 2}
          r='3'
          className='fill-clay-500'
        />
      )}
    </svg>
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
