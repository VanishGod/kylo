import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  newId,
  scoreBadge,
  scoreTier,
  statColor,
  isUnsafeForSpecies,
  isCautionForSpecies,
  foodGrams,
  petAgeYears,
  type AppData,
  type Ingredient,
  type IngredientSelection,
  type FoodLog,
} from '../../lib/storage'
import {
  evaluateFood,
  averageNutrition,
  getSpeciesRequirements,
  plateProfile,
  type NutrientRange,
} from '../../lib/nutrition'
import {
  foodRecommendationScore,
  RECOMMENDED_LIMIT,
  RECOMMENDED_MIN_SCORE,
} from '../../lib/recommendation'
import { formatAgeLocalized, localizeCategory, speciesKey } from '../../lib/i18n'
import { useStoredState } from '../../lib/useStoredState'
import { usePreferences } from './Preferences'
import { FoodBreakdown } from './FoodBreakdown'
import FoodsJson from '../../mocks/foods.json'
import {
  IconArrowLeft,
  IconLeaf,
  IconFood,
  IconCheck,
  IconInfo,
  IconWarning,
  IconPlus,
  IconTrash,
} from './icons'
import {
  CARD,
  CARD_SOFT,
  INPUT,
  LABEL,
  SECTION_TITLE,
  CHIP_BASE,
  CHIP_ACTIVE,
  CHIP_IDLE,
  BTN_PRIMARY,
  BTN_SECONDARY,
  PAGE,
  PAGE_HEADER,
  PAGE_TITLE,
  SCROLL_X,
  EMPTY_STATE,
} from '../../lib/ui'

// Base de datos masiva de alimentos (valores nutricionales reales por 100 g)
const BASE_FOODS = FoodsJson as Ingredient[]

// La lista se revela por tandas para no saturar la pantalla, sobre todo en móvil.
const FOODS_PER_PAGE = 10

type FoodMenuProps = {
  data: AppData
  update: (updater: (prev: AppData) => AppData) => void
  initialPetId?: string | null
  initialQuery?: string
  onBack: () => void
}

export const FoodMenu = ({
  data,
  update,
  initialPetId,
  initialQuery,
  onBack,
}: FoodMenuProps) => {
  const { t, locale } = usePreferences()
  const pets = data.pets
  const foods = data.foods
  const customIngredients = data.customIngredients ?? []
  const rations = data.rations ?? []
  const [selectedPetId, setSelectedPetId] = useState<string | null>(
    initialPetId ?? data.activePetId ?? pets[0]?.id ?? null
  )
  const [name, setName] = useState('')
  // Ingredientes seleccionados: mapa ingredientId -> gramos
  const [selections, setSelections] = useState<Record<string, number>>({})
  const [query, setQuery] = useState(initialQuery ?? '')
  const [category, setCategory] = useStoredState('food-category', 'Todas')
  const [visibleCount, setVisibleCount] = useState(FOODS_PER_PAGE)
  const [message, setMessage] = useState<{ text: string; kind: 'ok' | 'warn' | 'error' } | null>(null)
  const [showCustom, setShowCustom] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customCategory, setCustomCategory] = useState('Personalizado')
  const [customProtein, setCustomProtein] = useState('')
  const [customFat, setCustomFat] = useState('')
  const [customCarbs, setCustomCarbs] = useState('')
  const [customFiber, setCustomFiber] = useState('')
  const [customWater, setCustomWater] = useState('')
  const [customCalories, setCustomCalories] = useState('')
  const [customNote, setCustomNote] = useState('')

  useEffect(() => {
    if (initialPetId) setSelectedPetId(initialPetId)
  }, [initialPetId])

  useEffect(() => {
    if (initialQuery !== undefined) {
      setQuery(initialQuery)
      setVisibleCount(FOODS_PER_PAGE)
    }
  }, [initialQuery])

  const pet = selectedPetId ? pets.find(p => p.id === selectedPetId) : undefined
  const petAge = pet ? petAgeYears(pet) : 0

  const FOOD_DATABASE = useMemo(
    () => [...BASE_FOODS, ...customIngredients],
    [customIngredients]
  )

  const categories = useMemo(
    () => ['Todas', ...Array.from(new Set(FOOD_DATABASE.map(i => i.category))).sort()],
    [FOOD_DATABASE]
  )

  // Ranking global por especie: ordena todo el catálogo de más a menos
  // recomendado y reserva la etiqueta verde para los 25 mejores.
  const ranking = useMemo(() => {
    const scored = FOOD_DATABASE.map(ing => ({
      ing,
      score: foodRecommendationScore(ing, pet?.species),
    }))
    scored.sort(
      (a, b) => b.score - a.score || a.ing.name.localeCompare(b.ing.name, 'es')
    )

    const byId = new Map<string, { score: number; position: number; recommended: boolean }>()
    let recommendedCount = 0
    scored.forEach(({ ing, score }, position) => {
      const recommended = score >= RECOMMENDED_MIN_SCORE && recommendedCount < RECOMMENDED_LIMIT
      if (recommended) recommendedCount++
      byId.set(ing.id, { score, position, recommended })
    })

    return { byId, recommendedCount }
  }, [pet?.species, FOOD_DATABASE])

  // Filtro por texto (nombre/categoría) y por categoría, siempre en el orden
  // de recomendación calculado para la especie seleccionada.
  const visibleIngredients = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FOOD_DATABASE.filter(ing => {
      if (category !== 'Todas' && ing.category !== category) return false
      if (!q) return true
      return (
        ing.name.toLowerCase().includes(q) ||
        ing.category.toLowerCase().includes(q) ||
        localizeCategory(ing.category, t).toLowerCase().includes(q) ||
        (ing.note ?? '').toLowerCase().includes(q)
      )
    }).sort((a, b) => {
      const rankA = ranking.byId.get(a.id)?.position ?? Number.MAX_SAFE_INTEGER
      const rankB = ranking.byId.get(b.id)?.position ?? Number.MAX_SAFE_INTEGER
      return rankA - rankB
    })
  }, [query, category, ranking, FOOD_DATABASE, t])

  const shownIngredients = useMemo(
    () => visibleIngredients.slice(0, visibleCount),
    [visibleIngredients, visibleCount]
  )
  const remainingIngredients = Math.max(0, visibleIngredients.length - shownIngredients.length)

  const isUnsafeForPet = (ing: Ingredient) =>
    !!pet && isUnsafeForSpecies(ing.unsafeFor, pet.species)
  const isCautionForPet = (ing: Ingredient) =>
    !!pet && isCautionForSpecies(ing.cautionFor, pet.species)

  const handleToggleIngredient = (ingredientId: string) => {
    setSelections(prev => {
      const next = { ...prev }
      if (next[ingredientId]) {
        delete next[ingredientId]
      } else {
        next[ingredientId] = 50 // cantidad por defecto 50g
      }
      return next
    })
  }

  const handleAmountChange = (ingredientId: string, value: string) => {
    const grams = Number(value) || 0
    setSelections(prev => ({ ...prev, [ingredientId]: grams }))
  }

  // Totales nutricionales reales por gramo (datos por 100 g / 100 * gramos)
  const totals = useMemo(() => {
    let proteinGrams = 0
    let fatGrams = 0
    let carbGrams = 0
    let fiberGrams = 0
    let waterGrams = 0
    let calories = 0
    let totalGrams = 0
    const unsafe: string[] = []
    const caution: string[] = []

    Object.entries(selections).forEach(([ingredientId, grams]) => {
      if (grams <= 0) return
      const ing = FOOD_DATABASE.find(i => i.id === ingredientId)
      if (!ing) return
      const factor = grams / 100
      proteinGrams += ing.protein * factor
      fatGrams += ing.fat * factor
      carbGrams += (ing.carbs ?? 0) * factor
      fiberGrams += ing.fiber * factor
      waterGrams += (ing.water ?? 0) * factor
      calories += ing.calories * factor
      totalGrams += grams
      if (pet && isUnsafeForSpecies(ing.unsafeFor, pet.species)) unsafe.push(ing.name)
      else if (pet && isCautionForSpecies(ing.cautionFor, pet.species)) caution.push(ing.name)
    })

    const pct = (g: number) => (totalGrams > 0 ? (g / totalGrams) * 100 : 0)

    return {
      totalGrams,
      proteinGrams,
      fatGrams,
      carbGrams,
      fiberGrams,
      waterGrams,
      calories,
      unsafe,
      caution,
      protein: pct(proteinGrams),
      fat: pct(fatGrams),
      carbs: pct(carbGrams),
      fiber: pct(fiberGrams),
    }
  }, [selections, pet, FOOD_DATABASE])

  // Requisitos concretos de la especie y etapa de vida de la mascota
  const requirements = useMemo(
    () => (pet ? getSpeciesRequirements(pet.species, petAge) : null),
    [pet, petAge]
  )

  // Evaluación en vivo contra los requerimientos reales de la mascota
  const liveEval = useMemo(() => {
    if (!pet || totals.totalGrams <= 0) return null
    return evaluateFood(pet.species, petAge, {
      totalGrams: totals.totalGrams,
      proteinGrams: totals.proteinGrams,
      fatGrams: totals.fatGrams,
      carbGrams: totals.carbGrams,
      fiberGrams: totals.fiberGrams,
      waterGrams: totals.waterGrams,
      calories: totals.calories,
      unsafe: totals.unsafe,
    })
  }, [pet, petAge, totals])

  // Perfil en materia seca: es la base real de la puntuación
  const liveProfile = useMemo(() => {
    if (totals.totalGrams <= 0) return null
    return plateProfile({
      totalGrams: totals.totalGrams,
      proteinGrams: totals.proteinGrams,
      fatGrams: totals.fatGrams,
      carbGrams: totals.carbGrams,
      fiberGrams: totals.fiberGrams,
      waterGrams: totals.waterGrams,
      calories: totals.calories,
      unsafe: totals.unsafe,
    })
  }, [totals])

  const hasSelection = Object.keys(selections).some(id => (selections[id] ?? 0) > 0)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!pet) return
    if (!name.trim()) {
      setMessage({ text: t('food.addNameError'), kind: 'error' })
      return
    }
    const selectedIds = Object.keys(selections).filter(id => (selections[id] ?? 0) > 0)
    if (selectedIds.length === 0) {
      setMessage({ text: t('food.addIngredientError'), kind: 'error' })
      return
    }

    const { points } = evaluateFood(pet.species, petAge, {
      totalGrams: totals.totalGrams,
      proteinGrams: totals.proteinGrams,
      fatGrams: totals.fatGrams,
      carbGrams: totals.carbGrams,
      fiberGrams: totals.fiberGrams,
      waterGrams: totals.waterGrams,
      calories: totals.calories,
      unsafe: totals.unsafe,
    })

    const ingredientSelections: IngredientSelection[] = selectedIds.map(id => ({
      ingredientId: id,
      amountGrams: selections[id] ?? 0,
    }))

    const food: FoodLog = {
      id: newId(),
      petId: pet.id,
      name: name.trim(),
      protein: Math.round(totals.protein * 10) / 10,
      fat: Math.round(totals.fat * 10) / 10,
      fiber: Math.round(totals.fiber * 10) / 10,
      calories: Math.round(totals.calories),
      points,
      date: new Date().toISOString(),
      ingredients: ingredientSelections,
    }

    update(prev => {
      const nextFoods = [...prev.foods, food]
      return {
        ...prev,
        foods: nextFoods,
        pets: prev.pets.map(pp => {
          if (pp.id !== pet.id) return pp
          const nutr = averageNutrition(pp.id, nextFoods)
          return { ...pp, stats: { ...pp.stats, nutrition: nutr } }
        }),
      }
    })
    setName('')
    setSelections({})
    const adviceKey =
      totals.unsafe.length > 0
        ? 'food.adviceUnsafe'
        : points >= 70
          ? 'food.adviceGood'
          : points >= 40
            ? 'food.adviceRegular'
            : 'food.adviceBad'
    setMessage({
      text: `${t('food.registered', { points })} ${t(adviceKey)}`,
      kind: points >= 70 ? 'ok' : points >= 40 ? 'warn' : 'error',
    })
  }

  const loadSelections = (items: IngredientSelection[], rationName: string) => {
    const next: Record<string, number> = {}
    for (const item of items) next[item.ingredientId] = item.amountGrams
    setSelections(next)
    setName(rationName)
    setMessage(null)
  }

  const saveTemplate = () => {
    if (!name.trim()) {
      setMessage({ text: t('food.addNameError'), kind: 'error' })
      return
    }
    const selected = Object.keys(selections)
      .filter(id => (selections[id] ?? 0) > 0)
      .map(id => ({ ingredientId: id, amountGrams: selections[id] ?? 0 }))
    if (selected.length === 0) {
      setMessage({ text: t('food.addIngredientError'), kind: 'error' })
      return
    }
    const template = {
      id: newId(),
      petId: pet?.id,
      name: name.trim(),
      ingredients: selected,
    }
    update(prev => ({ ...prev, rations: [...(prev.rations ?? []), template] }))
    setMessage({ text: t('food.templateSaved'), kind: 'ok' })
  }

  const deleteTemplate = (id: string) => {
    update(prev => ({ ...prev, rations: (prev.rations ?? []).filter(item => item.id !== id) }))
  }

  const addCustomFood = () => {
    if (!customName.trim()) return
    const calories = Number(customCalories)
    if (!Number.isFinite(calories) || calories <= 0) return
    const custom: Ingredient = {
      id: `custom-${newId()}`,
      name: customName.trim(),
      category: customCategory.trim() || 'Personalizado',
      protein: Math.max(0, Number(customProtein) || 0),
      fat: Math.max(0, Number(customFat) || 0),
      carbs: Math.max(0, Number(customCarbs) || 0),
      fiber: Math.max(0, Number(customFiber) || 0),
      water: Math.max(0, Number(customWater) || 0),
      calories,
      note: customNote.trim() || undefined,
      custom: true,
    }
    update(prev => ({
      ...prev,
      customIngredients: [...(prev.customIngredients ?? []), custom],
    }))
    setCustomName('')
    setCustomProtein('')
    setCustomFat('')
    setCustomCarbs('')
    setCustomFiber('')
    setCustomWater('')
    setCustomCalories('')
    setCustomNote('')
    setShowCustom(false)
    setMessage({ text: t('food.customSaved'), kind: 'ok' })
  }

  const deleteCustomFood = (id: string) => {
    update(prev => ({
      ...prev,
      customIngredients: (prev.customIngredients ?? []).filter(item => item.id !== id),
    }))
    setSelections(prev => {
      if (!prev[id]) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  const petFoods = selectedPetId
    ? foods.filter(f => f.petId === selectedPetId).sort((a, b) => b.date.localeCompare(a.date))
    : []
  const avg = petFoods.length > 0 ? Math.round(petFoods.reduce((a, f) => a + f.points, 0) / petFoods.length) : 0

  const tierLabel = (points: number) => {
    const tier = scoreTier(points)
    return tier === 'good' ? t('food.good') : tier === 'regular' ? t('food.regular') : t('food.bad')
  }
  const speciesTranslation = pet ? speciesKey(pet.species) : null
  const speciesLabel = speciesTranslation ? t(speciesTranslation) : pet?.species ?? ''
  const petTemplates = rations.filter(item => !item.petId || item.petId === pet?.id)
  const perMealTarget =
    pet && (pet.feeding?.targetGrams ?? 0) > 0
      ? Math.round((pet.feeding?.targetGrams ?? 0) / Math.max(1, pet.feeding?.mealsPerDay ?? 1))
      : 0

  return (
    <div className={PAGE}>
      <div className={PAGE_HEADER}>
        <button
          onClick={onBack}
          className='flex min-h-10 items-center gap-2 text-sm text-ink-soft hover:text-ink'
        >
          <IconArrowLeft /> {t('common.back')}
        </button>
        <h1 className={PAGE_TITLE}>{t('food.title')}</h1>
      </div>

      {message && (
        <div
          className={`flex items-start gap-2 rounded-[12px] border p-3 text-sm ${
            message.kind === 'ok'
              ? 'border-sage-300 bg-sage-50 text-sage-700'
              : message.kind === 'error'
                ? 'border-rose-300 bg-rose-100 text-rose-600'
                : 'border-honey-300 bg-honey-100 text-honey-600'
          }`}
        >
          {message.kind === 'ok' ? (
            <IconLeaf className='mt-0.5 h-4 w-4 shrink-0' />
          ) : (
            <IconWarning className='mt-0.5 h-4 w-4 shrink-0' />
          )}
          <span className='min-w-0'>{message.text}</span>
        </div>
      )}

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
        {/* Selector de mascota + formulario */}
        <div className='lg:col-span-5 space-y-4'>
          {pets.length > 0 && (
            <div className={`${CARD} p-3`}>
              <label className='block text-xs text-ink-soft mb-2'>{t('food.pet')}</label>
              <select
                value={selectedPetId ?? ''}
                onChange={e => {
                  const next = e.target.value || null
                  setSelectedPetId(next)
                  if (next) update(prev => ({ ...prev, activePetId: next }))
                }}
                className={INPUT}
              >
                <option value=''>{t('food.selectPet')}</option>
                {pets.map(p => {
                  const key = speciesKey(p.species)
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} ({key ? t(key) : p.species})
                    </option>
                  )
                })}
              </select>
              {perMealTarget > 0 && (
                <p className='mt-2 text-[11px] text-ink-muted'>
                  {t('food.targetPerMeal', { grams: perMealTarget })}
                </p>
              )}
            </div>
          )}

          <section className={`${CARD} p-4 md:p-5 space-y-4`}>
            <h2 className={SECTION_TITLE}>{t('food.newRation')}</h2>
            <form onSubmit={handleSubmit} className='space-y-4'>
              <div>
                <label className={LABEL}>{t('food.rationName')}</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder={t('food.rationPlaceholder')}
                  className={INPUT}
                />
              </div>

              {/* Raciones guardadas */}
              <div className='rounded-[12px] border border-line/70 bg-card-soft/60 p-2.5'>
                <div className='flex items-center justify-between gap-2'>
                  <p className='text-[11px] font-semibold text-ink-soft'>
                    {t('food.templates')} ({petTemplates.length})
                  </p>
                  <button
                    type='button'
                    onClick={saveTemplate}
                    className='rounded-full border border-line bg-card px-2.5 py-1 text-[10px] font-semibold text-clay-600 transition-colors hover:border-clay-300'
                  >
                    {t('food.saveTemplate')}
                  </button>
                </div>
                {petTemplates.length === 0 ? (
                  <p className='mt-1.5 text-[11px] text-ink-muted'>{t('food.noTemplates')}</p>
                ) : (
                  <ul className='mt-2 space-y-1'>
                    {petTemplates.map(template => (
                      <li
                        key={template.id}
                        className='flex items-center justify-between gap-2 rounded-[8px] border border-line/50 bg-card px-2 py-1.5 text-[11px]'
                      >
                        <button
                          type='button'
                          onClick={() => loadSelections(template.ingredients, template.name)}
                          className='min-w-0 flex-1 truncate text-left font-medium text-ink-soft hover:text-clay-700'
                        >
                          {template.name}
                        </button>
                        <span className='shrink-0 text-[10px] text-ink-muted'>
                          {template.ingredients.length} ing.
                        </span>
                        <button
                          type='button'
                          onClick={() => deleteTemplate(template.id)}
                          aria-label={t('common.delete')}
                          className='shrink-0 rounded-full p-1 text-ink-muted hover:text-rose-500'
                        >
                          <IconTrash className='h-3 w-3' />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Alimentos personalizados */}
              <div className='rounded-[12px] border border-line/70 bg-card-soft/60 p-2.5'>
                <div className='flex items-center justify-between gap-2'>
                  <p className='text-[11px] font-semibold text-ink-soft'>
                    {t('food.customFoods')} ({customIngredients.length})
                  </p>
                  <button
                    type='button'
                    onClick={() => setShowCustom(open => !open)}
                    aria-expanded={showCustom}
                    className='rounded-full border border-line bg-card px-2.5 py-1 text-[10px] font-semibold text-clay-600 transition-colors hover:border-clay-300'
                  >
                    {showCustom ? t('common.close') : `+ ${t('food.addCustomFood')}`}
                  </button>
                </div>
                {showCustom && (
                  <div className='mt-2 space-y-2'>
                    <p className='text-[10px] leading-snug text-ink-muted'>{t('food.customHint')}</p>
                    <div className='grid grid-cols-2 gap-2'>
                      <div className='col-span-2'>
                        <label className={LABEL}>{t('food.customName')}</label>
                        <input value={customName} onChange={e => setCustomName(e.target.value)} className={`${INPUT} min-h-9 text-sm`} />
                      </div>
                      <div>
                        <label className={LABEL}>{t('food.customCategory')}</label>
                        <input value={customCategory} onChange={e => setCustomCategory(e.target.value)} className={`${INPUT} min-h-9 text-sm`} />
                      </div>
                      <div>
                        <label className={LABEL}>{t('food.customNote')}</label>
                        <input value={customNote} onChange={e => setCustomNote(e.target.value)} className={`${INPUT} min-h-9 text-sm`} />
                      </div>
                    </div>
                    <p className='text-[10px] font-semibold uppercase tracking-wide text-ink-muted'>
                      {t('food.valuesPer100g')}
                    </p>
                    <div className='grid grid-cols-3 gap-2'>
                      {[
                        [t('food.protein'), customProtein, setCustomProtein],
                        [t('food.fat'), customFat, setCustomFat],
                        [t('food.carbs'), customCarbs, setCustomCarbs],
                        [t('food.fiber'), customFiber, setCustomFiber],
                        ['Agua', customWater, setCustomWater],
                        [t('food.calories'), customCalories, setCustomCalories],
                      ].map(([label, value, setter]) => (
                        <label key={String(label)} className='block text-[10px] text-ink-soft'>
                          {label}
                          <input
                            type='number'
                            min={0}
                            step='any'
                            value={String(value)}
                            onChange={e => (setter as (v: string) => void)(e.target.value)}
                            className={`${INPUT} mt-0.5 min-h-9 px-2 text-sm`}
                          />
                        </label>
                      ))}
                    </div>
                    <button
                      type='button'
                      onClick={addCustomFood}
                      disabled={!customName.trim() || !(Number(customCalories) > 0)}
                      className={`${BTN_PRIMARY} w-full min-h-9 text-xs disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      {t('food.addCustomFood')}
                    </button>
                  </div>
                )}
                {customIngredients.length > 0 && (
                  <ul className='mt-2 space-y-1'>
                    {customIngredients.map(item => (
                      <li key={item.id} className='flex items-center justify-between gap-2 text-[11px] text-ink-soft'>
                        <span className='min-w-0 truncate'>{item.name}</span>
                        <button
                          type='button'
                          onClick={() => deleteCustomFood(item.id)}
                          aria-label={t('food.customDelete')}
                          className='shrink-0 rounded-full p-1 text-ink-muted hover:text-rose-500'
                        >
                          <IconTrash className='h-3 w-3' />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className='space-y-3'>
                <div>
                  <label className='block text-xs text-ink-soft mb-2'>
                    {t('food.ingredients')} · {visibleIngredients.length}/{FOOD_DATABASE.length}
                  </label>
                  <div className='mb-2 flex flex-wrap items-center gap-2 rounded-[10px] border border-sage-300 bg-sage-50 px-2.5 py-2 text-[11px] leading-snug text-sage-700'>
                    <IconLeaf className='h-3.5 w-3.5 shrink-0' />
                    <span className='min-w-0 flex-1'>
                      {pet
                        ? t('food.ordered', { species: speciesLabel, limit: RECOMMENDED_LIMIT })
                        : t('food.orderedGeneral', { limit: RECOMMENDED_LIMIT })}
                    </span>
                    <span className='shrink-0 rounded-full border border-sage-300 bg-card px-1.5 py-0.5 font-mono text-[10px] font-bold'>
                      {ranking.recommendedCount}
                    </span>
                  </div>
                </div>

                {/* Búsqueda y filtro por categoría */}
                <input
                  value={query}
                  onChange={e => {
                    setQuery(e.target.value)
                    setVisibleCount(FOODS_PER_PAGE)
                  }}
                  placeholder={t('food.searchPlaceholder')}
                  className={INPUT}
                  aria-label={t('food.searchPlaceholder')}
                />
                <div className={SCROLL_X}>
                  {categories.map(cat => (
                    <button
                      key={cat}
                      type='button'
                      onClick={() => {
                        setCategory(cat)
                        setVisibleCount(FOODS_PER_PAGE)
                      }}
                      className={`${CHIP_BASE} ${
                        category === cat ? CHIP_ACTIVE : CHIP_IDLE
                      }`}
                      aria-pressed={category === cat}
                    >
                      {cat === 'Todas' ? t('food.allCategories') : localizeCategory(cat, t)}
                    </button>
                  ))}
                </div>

                <div className='max-h-[45vh] space-y-2 overflow-y-auto pr-1 sm:max-h-[320px] sm:pr-2'>
                  {visibleIngredients.length === 0 ? (
                    <p className={EMPTY_STATE}>{t('food.noResults')}</p>
                  ) : (
                    shownIngredients.map(ing => {
                      const grams = selections[ing.id] ?? 0
                      const selected = grams > 0
                      const unsafe = isUnsafeForPet(ing)
                      const caution = !unsafe && isCautionForPet(ing)
                      const rankInfo = ranking.byId.get(ing.id)
                      const recommended = rankInfo?.recommended ?? false
                      return (
                        <div
                          key={ing.id}
                          className={`flex flex-wrap items-center gap-2 rounded-[12px] border p-2.5 sm:flex-nowrap sm:gap-3 ${
                            unsafe
                              ? 'border-rose-300 bg-rose-100/70'
                              : caution
                                ? 'border-honey-300 bg-honey-100/60'
                                : selected
                                  ? 'border-clay-300 bg-clay-50'
                                  : 'border-line bg-card-soft/60 hover:border-line-strong'
                          } transition-all`}
                        >
                          <button
                            type='button'
                            onClick={() => handleToggleIngredient(ing.id)}
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border text-xs font-bold transition-all touch-manipulation ${
                              selected
                                ? 'border-clay-500 bg-clay-500 text-cream-50'
                                : unsafe
                                  ? 'border-rose-400 bg-rose-400 text-cream-50 hover:bg-rose-500'
                                  : caution
                                    ? 'border-honey-300 bg-honey-200 text-honey-600 hover:bg-honey-300'
                                    : 'border-line-strong bg-card text-ink-soft hover:border-clay-300'
                            }`}
                            aria-pressed={selected}
                            aria-label={
                              selected
                                ? t('food.removeIngredient', { name: ing.name })
                                : t('food.addIngredient', { name: ing.name })
                            }
                          >
                            {selected ? <IconCheck /> : unsafe ? <IconWarning /> : caution ? <IconInfo /> : <IconPlus />}
                          </button>
                          <div className='min-w-0 flex-1 basis-[calc(100%-2.75rem)] sm:basis-auto'>
                            <div className='flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-sm'>
                              <span className='min-w-0 flex-1 break-words leading-snug text-ink'>
                                {ing.name}
                              </span>
                              <span className='shrink-0 text-[10px] text-ink-soft'>
                                {localizeCategory(ing.category, t)}
                              </span>
                            </div>
                            <div className='mt-0.5 flex flex-wrap justify-between gap-x-3 text-[10px] text-ink-muted'>
                              <span>P {ing.protein}g · G {ing.fat}g · HC {(ing.carbs ?? 0)}g</span>
                              <span>F {ing.fiber}g · {ing.calories} kcal/100g</span>
                            </div>
                            {recommended && (
                              <div className='mt-1 flex flex-wrap items-center gap-1.5'>
                                <span className='inline-flex items-center gap-1 rounded-full border border-sage-300 bg-sage-100 px-2 py-0.5 text-[10px] font-bold text-sage-700'>
                                  <IconLeaf className='h-3 w-3' />
                                  {t('food.recommended')}
                                </span>
                                <span className='text-[10px] text-sage-700'>
                                  {rankInfo?.score}/100
                                </span>
                              </div>
                            )}
                            {unsafe && (
                              <p className='mt-0.5 flex items-start gap-1 text-[10px] font-semibold text-rose-600'>
                                <IconWarning className='mt-0.5 shrink-0' />
                                <span>
                                  {t('food.toxicFor', { species: speciesLabel })}
                                  {ing.note ? ` — ${ing.note}` : ''}
                                </span>
                              </p>
                            )}
                            {caution && (
                              <p className='mt-0.5 flex items-start gap-1 text-[10px] font-semibold text-honey-600'>
                                <IconInfo className='mt-0.5 shrink-0' />
                                <span>
                                  {t('food.cautionFor', { species: speciesLabel })}
                                  {ing.note ? ` — ${ing.note}` : ''}
                                </span>
                              </p>
                            )}
                          </div>
                          {selected && (
                            <div className='ml-auto flex shrink-0 items-center gap-1.5'>
                              <input
                                type='number'
                                min={0}
                                step={5}
                                value={grams}
                                onChange={e => handleAmountChange(ing.id, e.target.value)}
                                placeholder='0'
                                className='min-h-10 w-20 rounded-[6px] border border-line bg-card px-2 py-1.5 text-right text-base text-ink outline-none focus:ring-1 focus:ring-clay-400'
                                aria-label={t('food.gramsOf', { name: ing.name })}
                              />
                              <span className='text-xs text-ink-soft'>g</span>
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>

                {remainingIngredients > 0 && (
                  <div className='space-y-1.5'>
                    <p className='text-center text-[11px] text-ink-muted'>
                      {t('food.showing', {
                        shown: shownIngredients.length,
                        total: visibleIngredients.length,
                      })}
                    </p>
                    <button
                      type='button'
                      onClick={() => setVisibleCount(count => count + FOODS_PER_PAGE)}
                      className={`${BTN_SECONDARY} w-full text-sm font-medium`}
                    >
                      {t('food.showMore', { count: remainingIngredients })}
                    </button>
                  </div>
                )}

                {/* Resumen nutricional en tiempo real + puntuación prevista */}
                {hasSelection && (
                  <div className='rounded-[14px] border border-line bg-card-soft/70 p-3'>
                    <div className='mb-2 flex justify-between text-xs text-ink-soft'>
                      <span>{t('food.totals')}</span>
                      <span>{Math.round(totals.totalGrams)} g</span>
                    </div>
                    <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
                      <MacroCard label={t('food.protein')} value={totals.protein} color='text-clay-600' />
                      <MacroCard label={t('food.fat')} value={totals.fat} color='text-honey-600' />
                      <MacroCard label={t('food.carbs')} value={totals.carbs} color='text-sky-600' />
                      <MacroCard label={t('food.fiber')} value={totals.fiber} color='text-rose-500' />
                    </div>
                    <div className='mt-2 flex justify-between text-[10px] text-ink-soft'>
                      <span>{t('food.calories')}</span>
                      <span className='font-mono font-bold'>{Math.round(totals.calories)} kcal</span>
                    </div>
                    {liveProfile && (
                      <div className='mt-2 rounded-[10px] border border-line/70 bg-card/60 p-2'>
                        <p className='text-[10px] uppercase tracking-wide text-ink-muted'>
                          {t('food.dryMatter')}
                        </p>
                        <div className='mt-1 grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-0.5 text-[10px] text-ink-soft'>
                          <span>P <b>{liveProfile.protein.toFixed(0)}%</b></span>
                          <span>G <b>{liveProfile.fat.toFixed(0)}%</b></span>
                          <span>HC <b>{liveProfile.carbs.toFixed(0)}%</b></span>
                          <span>F <b>{liveProfile.fiber.toFixed(0)}%</b></span>
                        </div>
                      </div>
                    )}

                    {pet && liveEval && (
                      <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border p-2.5 ${scoreBadge(liveEval.points)}`}>
                        <span className='min-w-0 text-xs font-medium'>
                          {pet.name} · {speciesLabel} · {formatAgeLocalized(petAge, locale)}
                        </span>
                        <span className='shrink-0 font-mono text-lg font-bold'>
                          {liveEval.points}
                          <span className='ml-1 font-sans text-[10px] font-medium'>
                            {tierLabel(liveEval.points)}
                          </span>
                        </span>
                      </div>
                    )}
                    {totals.unsafe.length > 0 && (
                      <p className='mt-2 flex items-start gap-1 text-[11px] font-semibold text-rose-600'>
                        <IconWarning className='mt-0.5 shrink-0' />
                        <span>{t('food.toxic', { list: totals.unsafe.join(', ') })}</span>
                      </p>
                    )}
                    {totals.caution.length > 0 && (
                      <p className='mt-2 flex items-start gap-1 text-[11px] font-semibold text-honey-600'>
                        <IconInfo className='mt-0.5 shrink-0' />
                        <span>{t('food.caution', { list: totals.caution.join(', ') })}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <button
                type='submit'
                disabled={!pet || !name.trim() || !hasSelection}
                className={`w-full text-sm font-semibold ${
                  !pet || !name.trim() || !hasSelection
                    ? 'min-h-11 cursor-not-allowed rounded-full border border-line bg-paper-deep text-ink-muted'
                    : BTN_PRIMARY
                }`}
              >
                {t('food.saveRation')}
              </button>
            </form>
          </section>
        </div>

        {/* Requisitos y historial, junto a la creación de la ración */}
        <div className='lg:col-span-7 space-y-4'>
          {pet && (
            <section className={`${CARD_SOFT} p-4 md:p-5`}>
              <h2 className={`${SECTION_TITLE} mb-2`}>
                {t('food.requirements', {
                  name: pet.name,
                  species: speciesLabel,
                  age: formatAgeLocalized(petAge, locale),
                })}
              </h2>
              {requirements ? (
                <>
                  <p className='text-[11px] text-clay-600 mb-2'>
                    {t('food.stage', { stage: requirements.stageLabel })}
                  </p>
                  <div className='grid grid-cols-2 gap-2 sm:grid-cols-4'>
                    <RequirementRow label={t('food.protein')} range={requirements.requirements.protein} />
                    <RequirementRow label={t('food.fat')} range={requirements.requirements.fat} />
                    <RequirementRow label={t('food.carbs')} range={requirements.requirements.carbs} />
                    <RequirementRow label={t('food.fiber')} range={requirements.requirements.fiber} />
                  </div>
                </>
              ) : (
                <p className='text-xs text-honey-600'>{t('food.noRequirements')}</p>
              )}
              <p className='mt-3 text-xs leading-relaxed text-ink-soft'>
                {t('food.requirementsNote')}
              </p>
            </section>
          )}

          <section className={`${CARD} p-4 md:p-5`}>
            <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
              <h2 className={`${SECTION_TITLE} flex items-center gap-2`}>
                <IconFood /> {pet ? t('food.history', { name: pet.name }) : t('nav.food')}
              </h2>
              <span className={`font-mono text-lg font-bold sm:text-xl ${statColor(avg)}`}>
                {t('food.avgPoints', { value: avg })}
              </span>
            </div>
            {petFoods.length === 0 ? (
              <p className={EMPTY_STATE}>{t('food.noHistory')}</p>
            ) : (
              <div className='space-y-2 max-h-[420px] overflow-y-auto pr-2'>
                {petFoods.map(f => (
                  <div
                    key={f.id}
                    className='rounded-[10px] border border-line/30 bg-card-soft/50 p-3'
                  >
                    <div className='flex items-start justify-between gap-3'>
                      <div className='flex min-w-0 flex-col'>
                        <p className='break-words text-sm font-medium leading-snug text-ink'>
                          {f.name}
                        </p>
                        <p className='text-xs text-ink-soft'>
                          {t('food.protein')} {f.protein}% · {t('food.fat')} {f.fat}% ·{' '}
                          {t('food.fiber')} {f.fiber}% · {foodGrams(f)} g · {f.calories} kcal
                          {f.ingredients && f.ingredients.length > 0 && (
                            <span className='ml-2 text-[10px] text-clay-600'>
                              ({t('food.ingredientsCount', { count: f.ingredients.length })})
                            </span>
                          )}
                        </p>
                      </div>
                      <div className='shrink-0 text-right'>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-mono font-semibold ${scoreBadge(f.points)}`}
                        >
                          {f.points}
                          <span className='font-sans text-[10px] font-medium'>
                            {tierLabel(f.points)}
                          </span>
                        </span>
                        <p className='mt-1 text-[10px] text-ink-muted'>
                          {new Date(f.date).toLocaleDateString(locale)}
                        </p>
                      </div>
                    </div>
                    <div className='mt-1.5 flex flex-wrap items-center gap-2'>
                      <button
                        type='button'
                        onClick={() => loadSelections(f.ingredients ?? [], f.name)}
                        className='rounded-full border border-line bg-card px-2.5 py-1 text-[10px] font-semibold text-clay-600 transition-colors hover:border-clay-300'
                      >
                        {t('food.repeatRation')}
                      </button>
                    </div>
                    <FoodBreakdown food={f} customIngredients={customIngredients} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

type MacroCardProps = {
  label: string
  value: number
  color: string
}

const MacroCard = ({ label, value, color }: MacroCardProps) => (
  <div className='rounded-[10px] border border-line/70 bg-card/70 p-2'>
    <div className='text-[10px] uppercase tracking-wide text-ink-muted'>{label}</div>
    <div className={`font-mono text-sm font-bold ${color}`}>{value.toFixed(1)}%</div>
  </div>
)

type RequirementRowProps = {
  label: string
  range: NutrientRange
}

const RequirementRow = ({ label, range }: RequirementRowProps) => (
  <div className='rounded-[10px] border border-line/70 bg-card/70 p-2'>
    <div className='text-[10px] uppercase tracking-wide text-ink-muted'>{label}</div>
    <div className='font-mono text-xs font-semibold text-ink-soft'>
      {range.min.toFixed(0)}–{range.max.toFixed(0)}%
    </div>
  </div>
)
