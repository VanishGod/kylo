import { describe, expect, it } from 'vitest'
import {
  averageNutrition,
  evaluateFood,
  getSpeciesRequirements,
  plateProfile,
  type PlateInput,
} from './nutrition'
import type { FoodLog } from './storage'

const basePlate: PlateInput = {
  totalGrams: 100,
  proteinGrams: 24,
  fatGrams: 14,
  carbGrams: 45,
  fiberGrams: 4,
  waterGrams: 10,
  calories: 380,
  unsafe: [],
}

describe('evaluateFood', () => {
  it('puntúa alto una ración equilibrada para un perro adulto', () => {
    const result = evaluateFood('Perro', 3, basePlate)
    expect(result.points).toBeGreaterThanOrEqual(90)
    expect(result.advice[0]).toContain('balanceada')
  })

  it('limita la puntuación si hay un alimento tóxico', () => {
    const result = evaluateFood('Perro', 3, { ...basePlate, unsafe: ['Chocolate'] })
    expect(result.points).toBeLessThanOrEqual(25)
    expect(result.advice.join(' ')).toContain('NO apto')
  })

  it('penaliza el exceso de carbohidratos en un gato (carnívoro estricto)', () => {
    const result = evaluateFood('Gato', 3, {
      ...basePlate,
      proteinGrams: 20,
      fatGrams: 8,
      carbGrams: 55,
    })
    expect(result.points).toBeLessThan(80)
    expect(result.advice.some(line => line.includes('carnívoro estricto'))).toBe(true)
  })

  it('devuelve puntuación neutra para una especie desconocida', () => {
    expect(evaluateFood('Dragón', 2, basePlate).points).toBe(50)
  })
})

describe('plateProfile', () => {
  it('convierte a materia seca usando la humedad real', () => {
    const profile = plateProfile(basePlate)
    expect(profile.water).toBeCloseTo(10)
    expect(profile.protein).toBeCloseTo((24 / 100) * 100 * (100 / 90))
  })

  it('no divide por cero cuando la humedad es extrema', () => {
    const profile = plateProfile({ ...basePlate, waterGrams: 100 })
    expect(Number.isFinite(profile.protein)).toBe(true)
  })
})

describe('getSpeciesRequirements', () => {
  it('clasifica etapas de vida según la edad', () => {
    expect(getSpeciesRequirements('Perro', 0.5)?.stage).toBe('young')
    expect(getSpeciesRequirements('Perro', 3)?.stage).toBe('adult')
    expect(getSpeciesRequirements('Perro', 9)?.stage).toBe('senior')
    expect(getSpeciesRequirements('Gato', 8)?.stage).toBe('senior')
  })

  it('devuelve null para especies sin requisitos', () => {
    expect(getSpeciesRequirements('Dragón', 2)).toBeNull()
  })
})

describe('averageNutrition', () => {
  const food = (id: string, petId: string, points: number): FoodLog => ({
    id,
    petId,
    name: id,
    protein: 0,
    fat: 0,
    fiber: 0,
    calories: 0,
    points,
    date: new Date().toISOString(),
    ingredients: [],
  })

  it('devuelve 50 sin comidas y promedia solo las de la mascota', () => {
    expect(averageNutrition('a', [])).toBe(50)
    const foods = [food('1', 'a', 80), food('2', 'a', 60), food('3', 'b', 10)]
    expect(averageNutrition('a', foods)).toBe(70)
  })
})
