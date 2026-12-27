export type PetStats = {
  health: number // 0-100
  nutrition: number // 0-100
  mood: number // 0-100
}

/** Plan de alimentación administrado desde el perfil de la mascota. */
export type PetFeeding = {
  /** Ración diaria objetivo en gramos. 0 = sin definir. */
  targetGrams: number
  /** Número de comidas al día recomendado. */
  mealsPerDay: number
}

export type Pet = {
  id: string
  name: string
  species: string
  age: number // years
  stats: PetStats
  createdAt: string
  feeding?: PetFeeding
}

export type Ingredient = {
  id: string
  name: string
  protein: number // g por 100g
  fat: number // g por 100g
  carbs: number // g por 100g
  fiber: number // g por 100g
  water: number // g de agua por 100g (humedad)
  calories: number // kcal por 100g
  category: string
  /** Especies para las que es tóxico o peligroso (nombres exactos: "Perro", "Gato", ...). */
  unsafeFor?: string[]
  /** Especies para las que no se recomienda, pero no es tóxico (p. ej. lácteos o sal). */
  cautionFor?: string[]
  note?: string
}

export type IngredientSelection = {
  ingredientId: string
  amountGrams: number // gramos seleccionados
}

export type FoodLog = {
  id: string
  petId: string
  name: string
  protein: number // % calculado
  fat: number // % calculado
  fiber: number // % calculado
  calories: number // kcal calculadas
  points: number // 0-100 puntuación nutricional de esta ración
  date: string
  ingredients: IngredientSelection[] // ingredientes que componen esta comida
}

export type AppData = {
  pets: Pet[]
  foods: FoodLog[]
  ingredients: Ingredient[] // catálogo de ingredientes (guardado en localStorage)
  questionnaireCompleted: boolean
}

const STORAGE_KEY = 'kylo_app_data'
// v2: el catálogo ahora incluye carbs, agua y alertas de toxicidad
const INGREDIENTS_STORAGE_KEY = 'kylo_ingredients_v2'

const EMPTY_STATS: PetStats = { health: 75, nutrition: 50, mood: 65 }

const DEFAULT_DATA: AppData = {
  pets: [],
  foods: [],
  ingredients: [],
  questionnaireCompleted: false,
}

export { DEFAULT_DATA }

/**
 * Normaliza un string de especie para hacer lookup robusto:
 * quita tildes, pasa a lowercase, elimina plurales simples.
 */
export function normalizeSpecies(species: string): string {
  const normalized = species
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quita tildes

  const aliases: Record<string, string> = {
    perros: 'perro',
    gatos: 'gato',
    tortugas: 'tortuga',
    hamsters: 'hamster',
    hurones: 'huron',
    aves: 'ave',
    pajaros: 'ave',
    peces: 'pez',
    fish: 'pez',
    conejos: 'conejo',
    caballos: 'caballo',
    vacas: 'vaca',
    gallinas: 'gallina',
  }

  return aliases[normalized] ?? normalized.replace(/s$/, '')
}

/**
 * Comprueba si una especie está en la lista de especies no aptas de un
 * ingrediente, normalizando tildes, mayúsculas y plurales.
 */
export function isUnsafeForSpecies(
  unsafeFor: string[] | undefined,
  species: string
): boolean {
  if (!unsafeFor || unsafeFor.length === 0) return false
  const target = normalizeSpecies(species)
  return unsafeFor.some(item => normalizeSpecies(item) === target)
}

/**
 * Comprueba si un alimento está desaconsejado (pero no es tóxico) para una
 * especie. Se usa para mostrar una advertencia ámbar en lugar de la roja.
 */
export function isCautionForSpecies(
  cautionFor: string[] | undefined,
  species: string
): boolean {
  if (!cautionFor || cautionFor.length === 0) return false
  const target = normalizeSpecies(species)
  return cautionFor.some(item => normalizeSpecies(item) === target)
}

export function loadData(): AppData {
  if (typeof window === 'undefined') return DEFAULT_DATA
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_DATA
    const parsed = JSON.parse(raw) as Partial<AppData>
    // Cargar ingredientes desde localStorage o usar el catálogo por defecto
    let ingredients = parsed.ingredients ?? []
    if (ingredients.length === 0) {
      const storedIngredients = localStorage.getItem(INGREDIENTS_STORAGE_KEY)
      if (storedIngredients) {
        try {
          ingredients = JSON.parse(storedIngredients)
        } catch {
          ingredients = []
        }
      }
    }
    return {
      pets: parsed.pets ?? [],
      foods: parsed.foods ?? [],
      ingredients,
      questionnaireCompleted: parsed.questionnaireCompleted ?? false,
    }
  } catch {
    return DEFAULT_DATA
  }
}

export function saveData(data: AppData): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    if (data.ingredients && data.ingredients.length > 0) {
      localStorage.setItem(INGREDIENTS_STORAGE_KEY, JSON.stringify(data.ingredients))
    }
  } catch {
    // ignore quota errors
  }
}

/**
 * Guarda el catálogo de ingredientes (simula un fetch inicial guardado en localStorage).
 */
export function saveIngredients(ingredients: Ingredient[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(INGREDIENTS_STORAGE_KEY, JSON.stringify(ingredients))
  } catch {
    // ignore
  }
}

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/** Edad legible: «8 meses» para cachorros y «3 años» para adultos. */
export function formatAge(age: number): string {
  if (!Number.isFinite(age) || age <= 0) return 'edad desconocida'
  if (age < 1) {
    const months = Math.max(1, Math.round(age * 12))
    return `${months} ${months === 1 ? 'mes' : 'meses'}`
  }
  const rounded = Math.round(age * 10) / 10
  return `${rounded} ${rounded === 1 ? 'año' : 'años'}`
}

export function newPet(name: string, species: string, age: number): Pet {
  return {
    id: newId(),
    name,
    species,
    age,
    stats: { ...EMPTY_STATS },
    createdAt: new Date().toISOString(),
    feeding: { targetGrams: 0, mealsPerDay: 2 },
  }
}

/** Gramos totales de una comida registrada a partir de sus ingredientes. */
export function foodGrams(food: FoodLog): number {
  if (!food.ingredients || food.ingredients.length === 0) return 0
  return Math.round(
    food.ingredients.reduce((total, item) => total + (item.amountGrams || 0), 0)
  )
}

export function statColor(value: number): string {
  if (value >= 70) return 'text-sage-600'
  if (value >= 40) return 'text-honey-600'
  return 'text-rose-500'
}

export function statLabel(value: number): string {
  if (value >= 70) return 'Bien'
  if (value >= 40) return 'Regular'
  return 'Crítico'
}

export function statBg(value: number): string {
  if (value >= 70) return 'bg-sage-100 border-sage-300'
  if (value >= 40) return 'bg-honey-100 border-honey-300'
  return 'bg-rose-100 border-rose-300'
}

export function statBgClass(value: number): string {
  if (value >= 70) return 'bg-sage-500'
  if (value >= 40) return 'bg-honey-500'
  return 'bg-rose-400'
}

export type ScoreTier = 'good' | 'regular' | 'bad'

/** Clasifica una puntuación 0-100 en bueno/regular/malo. */
export function scoreTier(value: number): ScoreTier {
  if (value >= 70) return 'good'
  if (value >= 40) return 'regular'
  return 'bad'
}

/** Insignia de fondo + texto para mostrar la puntuación de un plato. */
export function scoreBadge(value: number): string {
  if (value >= 70) return 'bg-sage-100 border-sage-300 text-sage-700'
  if (value >= 40) return 'bg-honey-100 border-honey-300 text-honey-600'
  return 'bg-rose-100 border-rose-300 text-rose-600'
}
