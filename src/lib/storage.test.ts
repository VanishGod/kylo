import { describe, expect, it } from 'vitest'
import {
  birthDateFromAge,
  normalizeAppData,
  normalizeSpecies,
  petAgeYears,
  isUnsafeForSpecies,
  isCautionForSpecies,
} from './storage'
import { estimateDailyKcal, gramsForKcal } from './ration'

describe('storage helpers', () => {
  it('normaliza especies con tildes y plurales', () => {
    expect(normalizeSpecies('Perros')).toBe('perro')
    expect(normalizeSpecies('hámsters')).toBe('hamster')
    expect(normalizeSpecies('Hurón')).toBe('huron')
  })

  it('detecta alertas de toxicidad y precaución', () => {
    expect(isUnsafeForSpecies(['Perro', 'Gato'], 'gato')).toBe(true)
    expect(isUnsafeForSpecies(['Perro'], 'Conejo')).toBe(false)
    expect(isCautionForSpecies(['Gato'], 'Gato')).toBe(true)
  })

  it('calcula la edad desde la fecha de nacimiento', () => {
    const pet = { birthDate: '2020-01-01', age: 1 }
    expect(petAgeYears(pet, new Date(2024, 0, 1))).toBeCloseTo(4)
    expect(petAgeYears({ age: 3 }, new Date(2024, 0, 1))).toBe(3)
  })

  it('deriva una fecha de nacimiento aproximada de la edad', () => {
    const date = birthDateFromAge(2, new Date(2024, 5, 15))
    expect(date).toMatch(/^2022-06-/)
  })

  it('migra datos antiguos e inyecta arrays nuevos', () => {
    const migrated = normalizeAppData({
      pets: [{ id: 'p1', name: 'Nube', species: 'Perro', age: 2, createdAt: '2023-01-01T00:00:00.000Z' }],
      foods: [],
      questionnaireCompleted: true,
    })
    expect(migrated.weights).toEqual([])
    expect(migrated.reminders).toEqual([])
    expect(migrated.pets[0].birthDate).toMatch(/^2020/)
    expect(migrated.pets[0].feeding?.mealsPerDay).toBe(2)
    expect(migrated.activePetId).toBe('p1')
  })
})

describe('ration estimate', () => {
  it('no estima sin peso', () => {
    const pet = {
      id: 'p',
      name: 'Nube',
      species: 'Perro',
      age: 3,
      stats: { health: 75, nutrition: 50, mood: 65 },
      createdAt: '',
      feeding: { targetGrams: 0, mealsPerDay: 2 },
    }
    expect(estimateDailyKcal(pet)).toBeNull()
    expect(estimateDailyKcal(pet, 10)).not.toBeNull()
  })

  it('convierte kcal a gramos con la energía del alimento', () => {
    expect(gramsForKcal(500, 400)).toBe(125)
    expect(gramsForKcal(500, 0)).toBeNull()
  })
})
