import {
  foodGrams,
  normalizeSpecies,
  petAgeYears,
  petStageAge,
  type FoodLog,
  type Pet,
} from './storage'

/**
 * Estimación orientativa de energía diaria (RER × factor DER).
 * No sustituye la valoración del veterinario; sirve como punto de partida
 * cuando el tutor no sabe cuántos gramos ofrecer al día.
 */
export type RationEstimate = {
  weightKg: number
  rer: number
  der: number
  factor: number
  derivedFromSpecies: string
  note: string
}

export function estimateDailyKcal(pet: Pet, weightKgOverride?: number): RationEstimate | null {
  const weight =
    weightKgOverride && weightKgOverride > 0 ? weightKgOverride : (pet.weightKg ?? 0)
  if (!Number.isFinite(weight) || weight <= 0) return null

  const key = normalizeSpecies(pet.species)
  const stage = petStageAge(pet.species, petAgeYears(pet))
  const activity = pet.activity ?? 'normal'
  const rer = 70 * Math.pow(weight, 0.75)

  let factor = 1.4
  let note = 'Estimación orientativa; ajusta según condición corporal y actividad.'
  if (key === 'perro') {
    if (stage === 'young') factor = 3
    else if (stage === 'senior') factor = 1.4
    else factor = pet.neutered ? 1.6 : 1.8
    if (activity === 'low') factor *= 0.85
    if (activity === 'high') factor *= 1.25
  } else if (key === 'gato') {
    if (stage === 'young') factor = 2.5
    else if (stage === 'senior') factor = 1.1
    else factor = pet.neutered ? 1.2 : 1.4
    if (activity === 'low') factor *= 0.9
    if (activity === 'high') factor *= 1.15
    factor = Math.min(factor, 3)
  } else {
    factor = activity === 'high' ? 1.6 : activity === 'low' ? 1.0 : 1.3
    note = 'Para esta especie el factor es una aproximación general; consulta con tu veterinario.'
  }

  return {
    weightKg: weight,
    rer,
    der: rer * factor,
    factor,
    derivedFromSpecies: key,
    note,
  }
}

/** Gramos diarios necesarios para cubrir `dailyKcal` con un alimento dado. */
export function gramsForKcal(dailyKcal: number, kcalPer100g: number): number | null {
  if (!Number.isFinite(dailyKcal) || dailyKcal <= 0) return null
  if (!Number.isFinite(kcalPer100g) || kcalPer100g <= 0) return null
  return Math.round((dailyKcal / kcalPer100g) * 100)
}

/** Energía por 100 g de una ración registrada. */
export function foodKcalPer100g(food: FoodLog): number | null {
  const grams = foodGrams(food)
  if (grams <= 0 || food.calories <= 0) return null
  return (food.calories / grams) * 100
}
