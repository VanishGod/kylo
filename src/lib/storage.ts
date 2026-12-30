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

export type ActivityLevel = 'low' | 'normal' | 'high'

export type Pet = {
  id: string
  name: string
  species: string
  /** Edad en años. Se mantiene como respaldo si no hay fecha de nacimiento. */
  age: number
  /** Fecha de nacimiento ISO (YYYY-MM-DD). La edad se calcula a partir de ella. */
  birthDate?: string
  stats: PetStats
  createdAt: string
  feeding?: PetFeeding
  neutered?: boolean
  activity?: ActivityLevel
  vetName?: string
  vetPhone?: string
  emergencyPhone?: string
  allergies?: string
  medication?: string
  microchip?: string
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
  /** Ingrediente añadido por el usuario (no pertenece al catálogo base). */
  custom?: boolean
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

export type WeightEntry = {
  id: string
  petId: string
  date: string
  kg: number
  /** Condición corporal 1-9 (escala WSAVA/BCS), opcional. */
  bcs?: number
  note?: string
}

export type HealthEpisode = {
  id: string
  petId: string
  conditionId: string
  conditionName: string
  date: string
  notes?: string
  resolved?: boolean
  vetVisit?: boolean
}

export type PetNote = {
  id: string
  petId: string
  date: string
  text: string
}

export type ActivityLog = {
  id: string
  petId: string
  activityId: string
  name: string
  date: string
}

export type CareLog = {
  id: string
  petId: string
  kind: string
  label: string
  date: string
}

export type ReminderKind =
  | 'vaccine'
  | 'deworming'
  | 'medication'
  | 'checkup'
  | 'meal'
  | 'other'

export type Reminder = {
  id: string
  petId?: string
  title: string
  kind: ReminderKind
  /** Fecha y hora ISO; si solo se conoce el día se guarda a las 09:00 locales. */
  date: string
  notes?: string
  done?: boolean
}

export type RationTemplate = {
  id: string
  petId?: string
  name: string
  ingredients: IngredientSelection[]
}

export type AppData = {
  pets: Pet[]
  foods: FoodLog[]
  ingredients: Ingredient[] // catálogo de ingredientes (guardado en localStorage)
  questionnaireCompleted: boolean
  weights: WeightEntry[]
  healthEpisodes: HealthEpisode[]
  notes: PetNote[]
  activityLogs: ActivityLog[]
  careLogs: CareLog[]
  reminders: Reminder[]
  rations: RationTemplate[]
  customIngredients: Ingredient[]
  activePetId: string | null
}

const STORAGE_KEY = 'kylo_app_data'
export const BACKUP_STORAGE_KEY = 'kylo_app_data_backup'
// v2: el catálogo ahora incluye carbs, agua y alertas de toxicidad
const INGREDIENTS_STORAGE_KEY = 'kylo_ingredients_v2'

const EMPTY_STATS: PetStats = { health: 75, nutrition: 50, mood: 65 }

const DEFAULT_DATA: AppData = {
  pets: [],
  foods: [],
  ingredients: [],
  questionnaireCompleted: false,
  weights: [],
  healthEpisodes: [],
  notes: [],
  activityLogs: [],
  careLogs: [],
  reminders: [],
  rations: [],
  customIngredients: [],
  activePetId: null,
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

/** Formatea una fecha local como YYYY-MM-DD para inputs date. */
export function toDateInputValue(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Convierte una fecha YYYY-MM-DD (o ISO) en Date local sin desfase de zona. */
export function parseDateOnly(value?: string | null): Date | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/** Fecha de nacimiento aproximada a partir de una edad en años. */
export function birthDateFromAge(age: number, from: Date = new Date()): string | undefined {
  if (!Number.isFinite(age) || age <= 0) return undefined
  const milliseconds = from.getTime() - age * 365.2425 * 24 * 60 * 60 * 1000
  return toDateInputValue(new Date(milliseconds))
}

/** Edad actual en años a partir de la fecha de nacimiento (o del respaldo age). */
export function petAgeYears(
  pet: Pick<Pet, 'birthDate' | 'age'>,
  now: Date = new Date()
): number {
  const birth = parseDateOnly(pet.birthDate)
  if (!birth) return pet.age
  const years = (now.getTime() - birth.getTime()) / (365.2425 * 24 * 60 * 60 * 1000)
  if (!Number.isFinite(years) || years <= 0) return 0
  return Math.round(years * 100) / 100
}

/** Años enteros de un perro/gato orientativos para el cálculo de ración. */
export function petStageAge(species: string, age: number): 'young' | 'adult' | 'senior' {
  const key = normalizeSpecies(species)
  const youngMax: Record<string, number> = {
    perro: 1,
    gato: 1,
    huron: 1,
    conejo: 0.6,
    caballo: 1,
    vaca: 1,
    tortuga: 3,
  }
  const seniorMax: Record<string, number> = {
    perro: 7,
    gato: 10,
    huron: 4,
    conejo: 6,
    caballo: 16,
    vaca: 8,
    tortuga: 30,
  }
  if (age <= (youngMax[key] ?? 1)) return 'young'
  if (age > (seniorMax[key] ?? 8)) return 'senior'
  return 'adult'
}

function migratePet(pet: Partial<Pet>): Pet {
  const createdAt = pet.createdAt ?? new Date().toISOString()
  const age = Number.isFinite(Number(pet.age)) ? Number(pet.age) : 0
  const birthDate =
    pet.birthDate ?? (age > 0 ? birthDateFromAge(age, new Date(createdAt)) : undefined)
  return {
    ...pet,
    id: pet.id ?? newId(),
    name: pet.name ?? 'Mascota',
    species: pet.species ?? 'Perro',
    age,
    birthDate,
    stats: { ...EMPTY_STATS, ...(pet.stats ?? {}) },
    createdAt,
    feeding: pet.feeding ?? { targetGrams: 0, mealsPerDay: 2 },
  } as Pet
}

/** Normaliza cualquier objeto parcial (almacenado o importado) a AppData válido. */
export function normalizeAppData(parsed: Partial<AppData>): AppData {
  const pets = Array.isArray(parsed.pets) ? parsed.pets.map(migratePet) : []
  const activePetId =
    typeof parsed.activePetId === 'string' && pets.some(p => p.id === parsed.activePetId)
      ? parsed.activePetId
      : (pets[0]?.id ?? null)
  return {
    pets,
    foods: Array.isArray(parsed.foods) ? parsed.foods : [],
    ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
    questionnaireCompleted: !!parsed.questionnaireCompleted,
    weights: Array.isArray(parsed.weights) ? parsed.weights : [],
    healthEpisodes: Array.isArray(parsed.healthEpisodes) ? parsed.healthEpisodes : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
    careLogs: Array.isArray(parsed.careLogs) ? parsed.careLogs : [],
    reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
    rations: Array.isArray(parsed.rations) ? parsed.rations : [],
    customIngredients: Array.isArray(parsed.customIngredients) ? parsed.customIngredients : [],
    activePetId,
  }
}

export function loadData(): AppData {
  if (typeof window === 'undefined') return DEFAULT_DATA
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_DATA
    const parsed = JSON.parse(raw) as Partial<AppData>
    // Cargar ingredientes desde localStorage o usar el catálogo por defecto
    if (!Array.isArray(parsed.ingredients) || parsed.ingredients.length === 0) {
      const storedIngredients = localStorage.getItem(INGREDIENTS_STORAGE_KEY)
      if (storedIngredients) {
        try {
          parsed.ingredients = JSON.parse(storedIngredients)
        } catch {
          parsed.ingredients = []
        }
      }
    }
    return normalizeAppData(parsed)
  } catch {
    return DEFAULT_DATA
  }
}

export function saveData(data: AppData): void {
  if (typeof window === 'undefined') return
  try {
    const previous = localStorage.getItem(STORAGE_KEY)
    if (previous) localStorage.setItem(BACKUP_STORAGE_KEY, previous)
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
    birthDate: birthDateFromAge(age),
    stats: { ...EMPTY_STATS },
    createdAt: new Date().toISOString(),
    feeding: { targetGrams: 0, mealsPerDay: 2 },
    activity: 'normal',
    neutered: false,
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
