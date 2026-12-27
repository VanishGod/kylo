/**
 * Catálogo único de especies domésticas y de granja que la app reconoce.
 * Mantener este orden evita que cada filtro muestre las especies de forma
 * distinta y facilita añadir nuevas especies en el futuro.
 */
export const SPECIES_OPTIONS = [
  'Perro',
  'Gato',
  'Tortuga',
  'Hamster',
  'Hurón',
  'Ave',
  'Pez',
  'Conejo',
  'Caballo',
  'Vaca',
  'Gallina',
] as const

export type SpeciesOption = (typeof SPECIES_OPTIONS)[number]

/** Especies de granja con fichas propias de manejo y bienestar. */
export const FARM_SPECIES: readonly SpeciesOption[] = ['Conejo', 'Caballo', 'Vaca', 'Gallina']
