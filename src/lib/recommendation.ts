import { normalizeSpecies, type Ingredient } from './storage'

/**
 * Puntuación de recomendación de un alimento para una especie.
 *
 * No sustituye al evaluador de raciones: sirve para ordenar el catálogo de
 * alimentos de más a menos adecuados y destacar los 25 mejores. Combina la
 * idoneidad de la categoría con la fibra, el agua y las alertas de seguridad.
 * Los alimentos tóxicos o desaconsejados nunca reciben la etiqueta verde.
 */
export const RECOMMENDED_LIMIT = 25
export const RECOMMENDED_MIN_SCORE = 70

const GENERAL_CATEGORY: Record<string, number> = {
  'Proteína animal': 26,
  'Órganos': 22,
  'Pescado y marisco': 22,
  'Huevos y lácteos': 14,
  'Verduras y hortalizas': 20,
  'Frutas': 14,
  'Legumbres': 8,
  'Cereales y granos': 6,
  'Semillas y frutos secos': 6,
  'Grasas y aceites': 2,
  'Forraje y heno': 18,
  'Pienso y concentrados': 10,
  'Alimento para peces': -10,
  'Comida casera y preparada': -18,
}

const CATEGORY_SCORES: Record<string, Record<string, number>> = {
  perro: {
    'Proteína animal': 30,
    'Órganos': 28,
    'Pescado y marisco': 24,
    'Huevos y lácteos': 16,
    'Verduras y hortalizas': 18,
    'Frutas': 12,
    'Legumbres': 10,
    'Cereales y granos': 6,
    'Semillas y frutos secos': 4,
    'Grasas y aceites': 4,
    'Forraje y heno': -22,
    'Pienso y concentrados': 28,
    'Alimento para peces': -45,
    'Comida casera y preparada': -6,
  },
  gato: {
    'Proteína animal': 34,
    'Órganos': 36,
    'Pescado y marisco': 30,
    'Huevos y lácteos': 8,
    'Verduras y hortalizas': 2,
    'Frutas': -5,
    'Legumbres': -6,
    'Cereales y granos': -10,
    'Semillas y frutos secos': -8,
    'Grasas y aceites': 4,
    'Forraje y heno': -24,
    'Pienso y concentrados': 30,
    'Alimento para peces': -40,
    'Comida casera y preparada': -10,
  },
  huron: {
    'Proteína animal': 32,
    'Órganos': 34,
    'Pescado y marisco': 30,
    'Huevos y lácteos': 10,
    'Verduras y hortalizas': 2,
    'Frutas': -6,
    'Legumbres': -8,
    'Cereales y granos': -12,
    'Semillas y frutos secos': -10,
    'Grasas y aceites': 4,
    'Forraje y heno': -24,
    'Pienso y concentrados': 28,
    'Alimento para peces': -40,
    'Comida casera y preparada': -10,
  },
  tortuga: {
    'Proteína animal': 8,
    'Órganos': 2,
    'Pescado y marisco': 10,
    'Huevos y lácteos': -10,
    'Verduras y hortalizas': 30,
    'Frutas': 24,
    'Legumbres': 4,
    'Cereales y granos': 0,
    'Semillas y frutos secos': -10,
    'Grasas y aceites': -8,
    'Forraje y heno': 18,
    'Pienso y concentrados': 10,
    'Alimento para peces': -20,
    'Comida casera y preparada': -14,
  },
  hamster: {
    'Proteína animal': 14,
    'Órganos': 4,
    'Pescado y marisco': 2,
    'Huevos y lácteos': 8,
    'Verduras y hortalizas': 22,
    'Frutas': 18,
    'Legumbres': 8,
    'Cereales y granos': 26,
    'Semillas y frutos secos': 30,
    'Grasas y aceites': 0,
    'Forraje y heno': 12,
    'Pienso y concentrados': 26,
    'Alimento para peces': -40,
    'Comida casera y preparada': -12,
  },
  ave: {
    'Proteína animal': 8,
    'Órganos': 4,
    'Pescado y marisco': 6,
    'Huevos y lácteos': 10,
    'Verduras y hortalizas': 24,
    'Frutas': 26,
    'Legumbres': 10,
    'Cereales y granos': 28,
    'Semillas y frutos secos': 30,
    'Grasas y aceites': -2,
    'Forraje y heno': 8,
    'Pienso y concentrados': 34,
    'Alimento para peces': -40,
    'Comida casera y preparada': -10,
  },
  pez: {
    'Proteína animal': -20,
    'Órganos': -24,
    'Pescado y marisco': -20,
    'Huevos y lácteos': -24,
    'Verduras y hortalizas': -16,
    'Frutas': -20,
    'Legumbres': -22,
    'Cereales y granos': -24,
    'Semillas y frutos secos': -22,
    'Grasas y aceites': -24,
    'Forraje y heno': -30,
    'Pienso y concentrados': 10,
    'Alimento para peces': 50,
    'Comida casera y preparada': -30,
  },
  conejo: {
    'Proteína animal': -40,
    'Órganos': -45,
    'Pescado y marisco': -45,
    'Huevos y lácteos': -40,
    'Verduras y hortalizas': 32,
    'Frutas': 14,
    'Legumbres': -12,
    'Cereales y granos': -8,
    'Semillas y frutos secos': -24,
    'Grasas y aceites': -6,
    'Forraje y heno': 44,
    'Pienso y concentrados': 28,
    'Alimento para peces': -50,
    'Comida casera y preparada': -20,
  },
  caballo: {
    'Proteína animal': -40,
    'Órganos': -45,
    'Pescado y marisco': -45,
    'Huevos y lácteos': -35,
    'Verduras y hortalizas': 26,
    'Frutas': 12,
    'Legumbres': 2,
    'Cereales y granos': 16,
    'Semillas y frutos secos': -10,
    'Grasas y aceites': -4,
    'Forraje y heno': 44,
    'Pienso y concentrados': 20,
    'Alimento para peces': -50,
    'Comida casera y preparada': -20,
  },
  vaca: {
    'Proteína animal': -40,
    'Órganos': -45,
    'Pescado y marisco': -45,
    'Huevos y lácteos': -35,
    'Verduras y hortalizas': 26,
    'Frutas': 8,
    'Legumbres': 4,
    'Cereales y granos': 12,
    'Semillas y frutos secos': -12,
    'Grasas y aceites': -4,
    'Forraje y heno': 44,
    'Pienso y concentrados': 20,
    'Alimento para peces': -50,
    'Comida casera y preparada': -20,
  },
  gallina: {
    'Proteína animal': 22,
    'Órganos': 8,
    'Pescado y marisco': 12,
    'Huevos y lácteos': 12,
    'Verduras y hortalizas': 26,
    'Frutas': 20,
    'Legumbres': 10,
    'Cereales y granos': 28,
    'Semillas y frutos secos': 20,
    'Grasas y aceites': 0,
    'Forraje y heno': 10,
    'Pienso y concentrados': 40,
    'Alimento para peces': -30,
    'Comida casera y preparada': 2,
  },
}

const STRICT_CARNIVORES = new Set(['gato', 'huron'])
const HERBIVORES = new Set(['conejo', 'caballo', 'vaca'])

/**
 * Devuelve una puntuación 0-100. Con `species` vacío usa un perfil general
 * apto para la mayoría de mascotas; con especie aplica sus preferencias y
 * descarta los alimentos tóxicos o desaconsejados.
 */
export function foodRecommendationScore(ingredient: Ingredient, species?: string): number {
  const key = species ? normalizeSpecies(species) : ''

  if (key && (ingredient.unsafeFor ?? []).some(item => normalizeSpecies(item) === key)) {
    return 0
  }

  const categoryDelta =
    (key ? CATEGORY_SCORES[key]?.[ingredient.category] : undefined) ??
    GENERAL_CATEGORY[ingredient.category] ??
    0

  let score = 50 + categoryDelta

  // Los alimentos frescos y fibrosos son la base de una buena ración.
  score += Math.min(8, ingredient.fiber * 0.35)
  score += Math.min(5, (ingredient.water ?? 0) * 0.06)

  if (key && HERBIVORES.has(key)) {
    // El heno y la fibra larga son imprescindibles para herbívoros.
    score += Math.min(10, ingredient.fiber * 0.45)
  }

  if (key && STRICT_CARNIVORES.has(key)) {
    // Un carnívoro estricto no debe llenar el plato de almidón ni fibra.
    score -= Math.max(0, ingredient.carbs - 5) * 1.1
    score -= Math.max(0, ingredient.fiber - 5) * 1.6
  }

  // Un exceso de grasa es un riesgo para casi cualquier especie.
  if (ingredient.fat > 25) score -= (ingredient.fat - 25) * 0.8

  // En general, los alimentos con muchas alertas para otras especies no son
  // una buena recomendación universal.
  if (!key) {
    score -= Math.min(40, (ingredient.unsafeFor?.length ?? 0) * 8)
  }

  const cautioned = key
    ? (ingredient.cautionFor ?? []).some(item => normalizeSpecies(item) === key)
    : false

  if (cautioned) {
    score -= 30
    // Aunque la categoría sea buena, un alimento desaconsejado no debe
    // aparecer entre los recomendados.
    score = Math.min(score, 60)
  }

  return Math.max(0, Math.min(100, Math.round(score)))
}

/** Ordena una copia del catálogo de más a menos recomendado. */
export function rankFoods(ingredients: Ingredient[], species?: string): Ingredient[] {
  return [...ingredients].sort((a, b) => {
    const diff = foodRecommendationScore(b, species) - foodRecommendationScore(a, species)
    return diff !== 0 ? diff : a.name.localeCompare(b.name, 'es')
  })
}
