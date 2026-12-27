import { normalizeSpecies, type FoodLog } from './storage'

/**
 * Motor de evaluación nutricional.
 *
 * - Trabaja en MATERIA SECA (DM): convierte los porcentajes de la ración
 *   usando la humedad real de cada ingrediente, para poder compararlos con
 *   los requerimientos publicados por especie y etapa de vida (basados en
 *   FEDIAF/AAFCO y literatura de especies exóticas).
 * - Penaliza ingredientes tóxicos por especie y el exceso de carbohidratos
 *   en carnívoros estrictos (gato, hurón).
 */

export type LifeStage = 'young' | 'adult' | 'senior'

export type NutrientRange = { min: number; max: number; ideal: number }

export type SpeciesRequirements = {
  protein: NutrientRange
  fat: NutrientRange
  fiber: NutrientRange
  carbs: NutrientRange
  /** Edades (años) que delimitan las etapas: <=youngMax joven, <=adultMax adulto, > senior */
  stageAges: { youngMax: number; adultMax: number }
  /** Si es carnívoro estricto, los carbohidratos se penalizan con más dureza */
  strictCarnivore?: boolean
}

export type SpeciesName =
  | 'Perro'
  | 'Gato'
  | 'Tortuga'
  | 'Hamster'
  | 'Huron'
  | 'Ave'
  | 'Pez'
  | 'Conejo'
  | 'Caballo'
  | 'Vaca'
  | 'Gallina'

const REQUIREMENTS: Record<string, Record<LifeStage, SpeciesRequirements>> = {
  perro: {
    young: {
      protein: { min: 22, max: 32, ideal: 28 },
      fat: { min: 10, max: 22, ideal: 16 },
      fiber: { min: 1, max: 4, ideal: 2.5 },
      carbs: { min: 20, max: 55, ideal: 40 },
      stageAges: { youngMax: 1, adultMax: 7 },
    },
    adult: {
      protein: { min: 18, max: 30, ideal: 24 },
      fat: { min: 10, max: 20, ideal: 14 },
      fiber: { min: 2, max: 6, ideal: 4 },
      carbs: { min: 30, max: 60, ideal: 45 },
      stageAges: { youngMax: 1, adultMax: 7 },
    },
    senior: {
      protein: { min: 25, max: 35, ideal: 30 },
      fat: { min: 8, max: 16, ideal: 12 },
      fiber: { min: 2, max: 8, ideal: 5 },
      carbs: { min: 30, max: 55, ideal: 40 },
      stageAges: { youngMax: 1, adultMax: 7 },
    },
  },
  gato: {
    young: {
      protein: { min: 30, max: 45, ideal: 38 },
      fat: { min: 18, max: 30, ideal: 24 },
      fiber: { min: 1, max: 4, ideal: 2 },
      carbs: { min: 0, max: 15, ideal: 5 },
      stageAges: { youngMax: 1, adultMax: 7 },
      strictCarnivore: true,
    },
    adult: {
      protein: { min: 26, max: 45, ideal: 35 },
      fat: { min: 15, max: 28, ideal: 20 },
      fiber: { min: 1, max: 5, ideal: 2.5 },
      carbs: { min: 0, max: 20, ideal: 8 },
      stageAges: { youngMax: 1, adultMax: 7 },
      strictCarnivore: true,
    },
    senior: {
      protein: { min: 30, max: 50, ideal: 40 },
      fat: { min: 12, max: 25, ideal: 18 },
      fiber: { min: 1, max: 6, ideal: 3 },
      carbs: { min: 0, max: 15, ideal: 5 },
      stageAges: { youngMax: 1, adultMax: 7 },
      strictCarnivore: true,
    },
  },
  huron: {
    young: {
      protein: { min: 32, max: 45, ideal: 38 },
      fat: { min: 15, max: 25, ideal: 20 },
      fiber: { min: 1, max: 3, ideal: 2 },
      carbs: { min: 0, max: 8, ideal: 3 },
      stageAges: { youngMax: 1, adultMax: 4 },
      strictCarnivore: true,
    },
    adult: {
      protein: { min: 32, max: 42, ideal: 36 },
      fat: { min: 15, max: 25, ideal: 20 },
      fiber: { min: 1, max: 3, ideal: 2 },
      carbs: { min: 0, max: 8, ideal: 3 },
      stageAges: { youngMax: 1, adultMax: 4 },
      strictCarnivore: true,
    },
    senior: {
      protein: { min: 32, max: 42, ideal: 36 },
      fat: { min: 12, max: 22, ideal: 18 },
      fiber: { min: 1, max: 4, ideal: 2 },
      carbs: { min: 0, max: 10, ideal: 4 },
      stageAges: { youngMax: 1, adultMax: 4 },
      strictCarnivore: true,
    },
  },
  hamster: {
    young: {
      protein: { min: 16, max: 22, ideal: 18 },
      fat: { min: 4, max: 8, ideal: 6 },
      fiber: { min: 8, max: 15, ideal: 11 },
      carbs: { min: 45, max: 65, ideal: 55 },
      stageAges: { youngMax: 0.5, adultMax: 2 },
    },
    adult: {
      protein: { min: 14, max: 18, ideal: 16 },
      fat: { min: 4, max: 8, ideal: 6 },
      fiber: { min: 8, max: 18, ideal: 12 },
      carbs: { min: 50, max: 70, ideal: 60 },
      stageAges: { youngMax: 0.5, adultMax: 2 },
    },
    senior: {
      protein: { min: 15, max: 20, ideal: 17 },
      fat: { min: 3, max: 7, ideal: 5 },
      fiber: { min: 10, max: 20, ideal: 14 },
      carbs: { min: 45, max: 65, ideal: 55 },
      stageAges: { youngMax: 0.5, adultMax: 2 },
    },
  },
  tortuga: {
    young: {
      protein: { min: 18, max: 28, ideal: 22 },
      fat: { min: 2, max: 6, ideal: 4 },
      fiber: { min: 15, max: 30, ideal: 22 },
      carbs: { min: 40, max: 65, ideal: 50 },
      stageAges: { youngMax: 3, adultMax: 30 },
    },
    adult: {
      protein: { min: 12, max: 22, ideal: 16 },
      fat: { min: 2, max: 5, ideal: 3.5 },
      fiber: { min: 18, max: 35, ideal: 26 },
      carbs: { min: 45, max: 70, ideal: 55 },
      stageAges: { youngMax: 3, adultMax: 30 },
    },
    senior: {
      protein: { min: 12, max: 20, ideal: 15 },
      fat: { min: 2, max: 5, ideal: 3 },
      fiber: { min: 20, max: 40, ideal: 28 },
      carbs: { min: 45, max: 70, ideal: 55 },
      stageAges: { youngMax: 3, adultMax: 30 },
    },
  },
  ave: {
    young: {
      protein: { min: 14, max: 22, ideal: 18 },
      fat: { min: 4, max: 10, ideal: 7 },
      fiber: { min: 3, max: 8, ideal: 5 },
      carbs: { min: 55, max: 75, ideal: 65 },
      stageAges: { youngMax: 0.5, adultMax: 3 },
    },
    adult: {
      protein: { min: 12, max: 18, ideal: 14 },
      fat: { min: 4, max: 10, ideal: 7 },
      fiber: { min: 3, max: 10, ideal: 6 },
      carbs: { min: 55, max: 80, ideal: 68 },
      stageAges: { youngMax: 0.5, adultMax: 3 },
    },
    senior: {
      protein: { min: 12, max: 18, ideal: 14 },
      fat: { min: 3, max: 8, ideal: 5 },
      fiber: { min: 3, max: 10, ideal: 6 },
      carbs: { min: 55, max: 80, ideal: 68 },
      stageAges: { youngMax: 0.5, adultMax: 3 },
    },
  },
  pez: {
    young: {
      protein: { min: 36, max: 50, ideal: 42 },
      fat: { min: 6, max: 12, ideal: 8 },
      fiber: { min: 2, max: 6, ideal: 4 },
      carbs: { min: 15, max: 35, ideal: 25 },
      stageAges: { youngMax: 0.5, adultMax: 4 },
    },
    adult: {
      protein: { min: 30, max: 45, ideal: 38 },
      fat: { min: 5, max: 10, ideal: 8 },
      fiber: { min: 2, max: 8, ideal: 5 },
      carbs: { min: 20, max: 40, ideal: 30 },
      stageAges: { youngMax: 0.5, adultMax: 4 },
    },
    senior: {
      protein: { min: 32, max: 45, ideal: 38 },
      fat: { min: 4, max: 10, ideal: 7 },
      fiber: { min: 3, max: 10, ideal: 6 },
      carbs: { min: 18, max: 38, ideal: 28 },
      stageAges: { youngMax: 0.5, adultMax: 4 },
    },
  },
  conejo: {
    young: {
      protein: { min: 15, max: 19, ideal: 17 },
      fat: { min: 2.5, max: 5, ideal: 3.5 },
      fiber: { min: 16, max: 26, ideal: 21 },
      carbs: { min: 28, max: 45, ideal: 36 },
      stageAges: { youngMax: 0.6, adultMax: 6 },
    },
    adult: {
      protein: { min: 12, max: 16, ideal: 14 },
      fat: { min: 2, max: 5, ideal: 3.5 },
      fiber: { min: 18, max: 30, ideal: 24 },
      carbs: { min: 25, max: 42, ideal: 33 },
      stageAges: { youngMax: 0.6, adultMax: 6 },
    },
    senior: {
      protein: { min: 12, max: 16, ideal: 14 },
      fat: { min: 2, max: 4.5, ideal: 3 },
      fiber: { min: 20, max: 32, ideal: 26 },
      carbs: { min: 24, max: 40, ideal: 32 },
      stageAges: { youngMax: 0.6, adultMax: 6 },
    },
  },
  caballo: {
    young: {
      protein: { min: 14, max: 18, ideal: 16 },
      fat: { min: 3, max: 6, ideal: 4.5 },
      fiber: { min: 15, max: 26, ideal: 20 },
      carbs: { min: 35, max: 52, ideal: 43 },
      stageAges: { youngMax: 1, adultMax: 16 },
    },
    adult: {
      protein: { min: 10, max: 14, ideal: 12 },
      fat: { min: 2, max: 5, ideal: 3.5 },
      fiber: { min: 18, max: 30, ideal: 24 },
      carbs: { min: 30, max: 50, ideal: 40 },
      stageAges: { youngMax: 1, adultMax: 16 },
    },
    senior: {
      protein: { min: 11, max: 15, ideal: 13 },
      fat: { min: 2, max: 5, ideal: 3.5 },
      fiber: { min: 20, max: 32, ideal: 26 },
      carbs: { min: 30, max: 48, ideal: 39 },
      stageAges: { youngMax: 1, adultMax: 16 },
    },
  },
  vaca: {
    young: {
      protein: { min: 16, max: 22, ideal: 19 },
      fat: { min: 3, max: 6, ideal: 4.5 },
      fiber: { min: 12, max: 22, ideal: 17 },
      carbs: { min: 35, max: 52, ideal: 43 },
      stageAges: { youngMax: 1, adultMax: 8 },
    },
    adult: {
      protein: { min: 12, max: 18, ideal: 15 },
      fat: { min: 2, max: 5, ideal: 3.5 },
      fiber: { min: 18, max: 30, ideal: 24 },
      carbs: { min: 30, max: 50, ideal: 40 },
      stageAges: { youngMax: 1, adultMax: 8 },
    },
    senior: {
      protein: { min: 12, max: 17, ideal: 14.5 },
      fat: { min: 2, max: 4.5, ideal: 3 },
      fiber: { min: 20, max: 32, ideal: 26 },
      carbs: { min: 30, max: 48, ideal: 39 },
      stageAges: { youngMax: 1, adultMax: 8 },
    },
  },
  gallina: {
    young: {
      protein: { min: 18, max: 24, ideal: 21 },
      fat: { min: 3, max: 7, ideal: 5 },
      fiber: { min: 2, max: 6, ideal: 4 },
      carbs: { min: 45, max: 62, ideal: 54 },
      stageAges: { youngMax: 0.5, adultMax: 2 },
    },
    adult: {
      protein: { min: 15, max: 20, ideal: 17 },
      fat: { min: 3, max: 7, ideal: 5 },
      fiber: { min: 3, max: 8, ideal: 5 },
      carbs: { min: 45, max: 65, ideal: 55 },
      stageAges: { youngMax: 0.5, adultMax: 2 },
    },
    senior: {
      protein: { min: 14, max: 18, ideal: 16 },
      fat: { min: 3, max: 6, ideal: 4.5 },
      fiber: { min: 4, max: 9, ideal: 6 },
      carbs: { min: 48, max: 66, ideal: 57 },
      stageAges: { youngMax: 0.5, adultMax: 2 },
    },
  },
}

const STAGE_LABEL: Record<LifeStage, string> = {
  young: 'joven',
  adult: 'adulto',
  senior: 'senior',
}

function ageStage(speciesKey: string, age: number): LifeStage {
  // Usa las etapas del adulto (los stageAges son iguales en todas las filas de una especie)
  const req = REQUIREMENTS[speciesKey].adult.stageAges
  if (age <= req.youngMax) return 'young'
  if (age <= req.adultMax) return 'adult'
  return 'senior'
}

export type SpeciesRequirementsResult = {
  key: string
  stage: LifeStage
  stageLabel: string
  requirements: SpeciesRequirements
}

/**
 * Devuelve los requerimientos nutricionales (en materia seca) de una especie
 * y edad concretas. Devuelve null si la especie no está registrada.
 */
export function getSpeciesRequirements(
  species: string,
  age: number
): SpeciesRequirementsResult | null {
  const key = normalizeSpecies(species)
  const byStage = REQUIREMENTS[key]
  if (!byStage) return null
  const stage = ageStage(key, age)
  return {
    key,
    stage,
    stageLabel: STAGE_LABEL[stage],
    requirements: byStage[stage],
  }
}

/**
 * Puntúa un nutriente 0-100 contra su rango en materia seca.
 * - Por debajo del mínimo: cae a 0 cuando vale la mitad del mínimo.
 * - Por encima del máximo: penalización suave (hasta -40), porque algo de
 *   exceso de proteína/grasa es tolerable, no catastrófico.
 */
function nutrientScore(value: number, range: NutrientRange): number {
  if (value >= range.min && value <= range.max) return 100
  if (value < range.min) {
    const deficit = range.min - value
    return Math.max(0, Math.round(100 - (deficit / range.min) * 120))
  }
  const excess = value - range.max
  return Math.max(60, Math.round(100 - (excess / range.max) * 40))
}

/**
 * Carbohidratos en carnívoros estrictos (gato, hurón): penalización dura.
 * Exceder el máximo es metabólicamente grave (obesidad, diabetes, FLUTD).
 */
function carbScoreStrict(value: number, range: NutrientRange): number {
  if (value <= range.max) return 100
  const excess = value - range.max
  return Math.max(0, Math.round(100 - (excess / Math.max(range.max, 1)) * 150))
}

export type PlateInput = {
  totalGrams: number
  proteinGrams: number
  fatGrams: number
  carbGrams: number
  fiberGrams: number
  waterGrams: number
  calories: number
  /** Nombres de ingredientes tóxicos/no aptos para esta mascota */
  unsafe: string[]
}

export type PlateProfile = {
  protein: number // % en materia seca
  fat: number
  carbs: number
  fiber: number
  proteinAsFed: number // % tal cual (as fed)
  fatAsFed: number
  carbAsFed: number
  fiberAsFed: number
  water: number
  calories: number
}

/** Calcula el perfil de la ración, en materia seca y tal cual. */
export function plateProfile(input: PlateInput): PlateProfile {
  const g = Math.max(input.totalGrams, 1)
  const asFed = (grams: number) => (grams / g) * 100
  const water = asFed(input.waterGrams)
  // Factor de materia seca: 100 / % de materia seca
  const dm = 100 / Math.max(100 - water, 10)
  return {
    protein: asFed(input.proteinGrams) * dm,
    fat: asFed(input.fatGrams) * dm,
    carbs: asFed(input.carbGrams) * dm,
    fiber: asFed(input.fiberGrams) * dm,
    proteinAsFed: asFed(input.proteinGrams),
    fatAsFed: asFed(input.fatGrams),
    carbAsFed: asFed(input.carbGrams),
    fiberAsFed: asFed(input.fiberGrams),
    water,
    calories: input.calories,
  }
}

/**
 * Evalúa una ración contra los requerimientos reales de la especie y edad.
 * Devuelve puntos 0-100 y asesoría detallada por nutriente.
 */
export function evaluateFood(
  species: string,
  age: number,
  plate: PlateInput
): { points: number; advice: string[] } {
  const key = normalizeSpecies(species)
  const byStage = REQUIREMENTS[key]
  if (!byStage) {
    return {
      points: 50,
      advice: [
        `La especie "${species}" no tiene requerimientos definidos. Se asigna puntuación neutra (50).`,
        'Agrega los requerimientos nutricionales de esta especie para obtener una evaluación precisa.',
      ],
    }
  }

  const stage = ageStage(key, age)
  const req = byStage[stage]
  const profile = plateProfile(plate)
  const stageLabel = STAGE_LABEL[stage]

  const pScore = nutrientScore(profile.protein, req.protein)
  const fScore = nutrientScore(profile.fat, req.fat)
  const cScore = req.strictCarnivore
    ? carbScoreStrict(profile.carbs, req.carbs)
    : nutrientScore(profile.carbs, req.carbs)
  const fibScore = nutrientScore(profile.fiber, req.fiber)

  // Pesos: proteína es lo más crítico; fibra lo menos.
  const weighted = pScore * 0.35 + fScore * 0.25 + cScore * 0.25 + fibScore * 0.15
  let points = Math.round(weighted)

  const advice: string[] = []
  const fmt = (n: number) => n.toFixed(0)
  const range = (r: NutrientRange) => `${fmt(r.min)}–${fmt(r.max)}%`

  if (profile.protein < req.protein.min) {
    advice.push(
      `Proteína en materia seca ${profile.protein.toFixed(0)}%, muy por debajo del mínimo ${req.protein.min}% para un ${species.toLowerCase()} ${stageLabel}. Añade carne, pescado o huevo.`
    )
  } else if (profile.protein > req.protein.max) {
    advice.push(
      `Proteína ${profile.protein.toFixed(0)}%, por encima del rango ideal (${range(req.protein)}). Puede recortarse un poco.`
    )
  } else {
    advice.push(`Proteína adecuada (${range(req.protein)} en materia seca).`)
  }

  if (profile.fat < req.fat.min) {
    advice.push(
      `Grasa muy baja (${profile.fat.toFixed(0)}% DM, mínimo ${req.fat.min}%). Añade una fuente de grasa saludable.`
    )
  } else if (profile.fat > req.fat.max) {
    advice.push(
      `Grasa alta (${profile.fat.toFixed(0)}% DM, rango ${range(req.fat)}). Reduce el aporte graso para evitar pancreatitis y obesidad.`
    )
  } else {
    advice.push(`Grasa adecuada (${range(req.fat)}).`)
  }

  if (req.strictCarnivore && profile.carbs > req.carbs.max) {
    advice.push(
      `Carbohidratos ${profile.carbs.toFixed(0)}% DM: un ${species.toLowerCase()} es carnívoro estricto y no debe superar ~${req.carbs.max}%. El arroz, la pasta o los cereales no son una base adecuada para esta especie.`
    )
  } else if (profile.carbs > req.carbs.max) {
    advice.push(
      `Carbohidratos ${profile.carbs.toFixed(0)}% DM, por encima del rango (${range(req.carbs)}). Reduce cereales y tubérculos.`
    )
  } else {
    advice.push(`Carbohidratos dentro del rango (${range(req.carbs)}).`)
  }

  if (profile.fiber < req.fiber.min) {
    advice.push(
      `Fibra baja (${profile.fiber.toFixed(0)}% DM, rango ${range(req.fiber)}). Añade verduras o fibra de calidad.`
    )
  } else if (profile.fiber > req.fiber.max) {
    advice.push(
      `Fibra alta (${profile.fiber.toFixed(0)}% DM, rango ${range(req.fiber)}). Podría causar heces blandas.`
    )
  } else {
    advice.push(`Fibra adecuada (${range(req.fiber)}).`)
  }

  if (plate.unsafe.length > 0) {
    points = Math.min(points, 25)
    advice.unshift(
      `NO apto: ${plate.unsafe.join(', ')} es tóxico o peligroso para ${species.toLowerCase()}. Retíralo de la ración.`
    )
  }

  if (points >= 70) advice.unshift('¡Ración bien balanceada para esta mascota!')
  else if (points >= 40) advice.unshift('Ración regular: cumple parte de los requerimientos, se puede mejorar.')
  else advice.unshift('Ración inadecuada: no cubre los requerimientos de esta mascota.')

  return { points, advice }
}

/**
 * Promedia los puntos de comida de una mascota para su estadística de nutrición.
 */
export function averageNutrition(petId: string, foods: FoodLog[]): number {
  const petFoods = foods.filter((f) => f.petId === petId)
  if (petFoods.length === 0) return 50
  const sum = petFoods.reduce((acc, f) => acc + f.points, 0)
  return Math.round(sum / petFoods.length)
}
