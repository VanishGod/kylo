import {
  BACKUP_STORAGE_KEY,
  foodGrams,
  loadData,
  normalizeAppData,
  type AppData,
  type FoodLog,
  type Pet,
} from './storage'

/** Descarga un archivo de texto en web y en el WebView de Tauri. */
export function downloadFile(filename: string, content: string, mime: string): void {
  if (typeof window === 'undefined') return
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportDataJson(data: AppData): string {
  return JSON.stringify(
    { ...data, exportedAt: new Date().toISOString(), app: 'Kylo' },
    null,
    2
  )
}

function csvCell(value: string | number): string {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Exporta el historial de comidas a CSV legible en hojas de cálculo. */
export function exportFoodsCsv(foods: FoodLog[], pets: Pet[]): string {
  const petName = new Map(pets.map(pet => [pet.id, pet.name]))
  const rows = [
    ['fecha', 'mascota', 'racion', 'gramos', 'proteina_%', 'grasa_%', 'fibra_%', 'calorias', 'puntos', 'ingredientes'],
    ...foods
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(food => [
        food.date,
        petName.get(food.petId) ?? food.petId,
        food.name,
        foodGrams(food),
        food.protein,
        food.fat,
        food.fiber,
        food.calories,
        food.points,
        (food.ingredients ?? [])
          .map(item => `${item.ingredientId}:${item.amountGrams}g`)
          .join(' | '),
      ]),
  ]
  return rows.map(row => row.map(csvCell).join(',')).join('\n')
}

/** Valida y normaliza un JSON importado. Lanza error si no parece una copia de Kylo. */
export function parseImportedData(raw: string): AppData {
  const parsed = JSON.parse(raw) as Partial<AppData>
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El archivo no contiene datos válidos de Kylo.')
  }
  if (!Array.isArray(parsed.pets) && !Array.isArray(parsed.foods)) {
    throw new Error('El archivo no parece una copia de seguridad de Kylo.')
  }
  return normalizeAppData(parsed)
}

export function hasBackup(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return !!window.localStorage.getItem(BACKUP_STORAGE_KEY)
  } catch {
    return false
  }
}

/** Restaura la copia automática anterior. Devuelve los datos restaurados. */
export function restoreBackup(): AppData | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(BACKUP_STORAGE_KEY)
    if (!raw) return null
    const restored = normalizeAppData(JSON.parse(raw) as Partial<AppData>)
    // Escribe directamente la copia restaurada sin pisar la copia anterior.
    window.localStorage.setItem('kylo_app_data', JSON.stringify(restored))
    return loadData()
  } catch {
    return null
  }
}
