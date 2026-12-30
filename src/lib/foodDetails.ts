import FoodsJson from '../mocks/foods.json'
import type { FoodLog, Ingredient } from './storage'

const FOODS = FoodsJson as Ingredient[]
const FOODS_BY_ID = new Map(FOODS.map(food => [food.id, food]))

export type FoodComponent = {
  ingredientId: string
  name: string
  grams: number
  calories: number
  protein: number
  fat: number
  found: boolean
}

/**
 * Resuelve los ingredientes guardados en una comida contra el catálogo actual
 * y los alimentos personalizados del usuario. Así el historial puede mostrar
 * el desglose aunque el registro solo guarde el id y los gramos.
 */
export function foodComponents(
  food: FoodLog,
  customIngredients: Ingredient[] = []
): FoodComponent[] {
  if (!food.ingredients || food.ingredients.length === 0) return []

  const extraById =
    customIngredients.length > 0
      ? new Map(customIngredients.map(ingredient => [ingredient.id, ingredient]))
      : null
  const findIngredient = (id: string) => extraById?.get(id) ?? FOODS_BY_ID.get(id)

  return food.ingredients.map(item => {
    const ingredient = findIngredient(item.ingredientId)
    const grams = Math.max(0, Number(item.amountGrams) || 0)
    const factor = grams / 100

    return {
      ingredientId: item.ingredientId,
      name: ingredient?.name ?? item.ingredientId.replace(/-/g, ' '),
      grams: Math.round(grams),
      calories: Math.round((ingredient?.calories ?? 0) * factor),
      protein: Math.round((ingredient?.protein ?? 0) * factor * 10) / 10,
      fat: Math.round((ingredient?.fat ?? 0) * factor * 10) / 10,
      found: !!ingredient,
    }
  })
}
