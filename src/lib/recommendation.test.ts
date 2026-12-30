import { describe, expect, it } from 'vitest'
import { foodRecommendationScore, rankFoods } from './recommendation'
import type { Ingredient } from './storage'

const ingredient = (overrides: Partial<Ingredient>): Ingredient => ({
  id: 'x',
  name: 'Alimento',
  protein: 10,
  fat: 5,
  carbs: 5,
  fiber: 2,
  water: 60,
  calories: 120,
  category: 'Proteína animal',
  ...overrides,
})

describe('foodRecommendationScore', () => {
  it('Devuelve 0 para alimentos tóxicos de la especie', () => {
    const chocolate = ingredient({ unsafeFor: ['Perro'] })
    expect(foodRecommendationScore(chocolate, 'Perro')).toBe(0)
    expect(foodRecommendationScore(chocolate, 'Gato')).toBeGreaterThan(0)
  })

  it('Nunca supera 60 si el alimento está desaconsejado', () => {
    const milk = ingredient({ category: 'Huevos y lácteos', cautionFor: ['Gato'] })
    expect(foodRecommendationScore(milk, 'Gato')).toBeLessThanOrEqual(60)
  })

  it('Prefiere proteína para carnívoros y forraje para herbívoros', () => {
    const meat = ingredient({ id: 'meat', name: 'Carne', category: 'Proteína animal', water: 70 })
    const hay = ingredient({ id: 'hay', name: 'Heno', category: 'Forraje y heno', fiber: 25, water: 10 })
    expect(foodRecommendationScore(meat, 'Gato')).toBeGreaterThan(foodRecommendationScore(hay, 'Gato'))
    expect(foodRecommendationScore(hay, 'Conejo')).toBeGreaterThan(foodRecommendationScore(meat, 'Conejo'))
  })

  it('Mantiene la puntuación entre 0 y 100', () => {
    const extreme = ingredient({ fat: 90, fiber: 80, water: 0 })
    const score = foodRecommendationScore(extreme, 'Perro')
    expect(score).toBeGreaterThanOrEqual(0)
    expect(score).toBeLessThanOrEqual(100)
  })
})

describe('rankFoods', () => {
  it('Ordena de más a menos recomendado sin mutar el array original', () => {
    const hay = ingredient({ id: 'a', name: 'Heno', category: 'Forraje y heno', fiber: 25, water: 10 })
    const meat = ingredient({ id: 'b', name: 'Carne', category: 'Proteína animal', water: 70 })
    const original = [meat, hay]
    const ranked = rankFoods(original, 'Perro')
    expect(ranked[0].id).toBe('b')
    expect(original[0].id).toBe('b')
    expect(original[1].id).toBe('a')
  })
})
