import { useState } from 'react'
import { foodComponents } from '../../lib/foodDetails'
import type { FoodLog, Ingredient } from '../../lib/storage'
import { IconCaretDown } from './icons'
import { usePreferences } from './Preferences'

type FoodBreakdownProps = {
  food: FoodLog
  customIngredients?: Ingredient[]
}

/**
 * Desglose expandible de los ingredientes de una ración guardada. Se usa en
 * el historial de comida y en el perfil de la mascota.
 */
export const FoodBreakdown = ({ food, customIngredients }: FoodBreakdownProps) => {
  const { t } = usePreferences()
  const [open, setOpen] = useState(false)
  const components = foodComponents(food, customIngredients)

  if (components.length === 0) return null

  return (
    <div className='border-t border-line/30 pt-2'>
      <button
        type='button'
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        className='inline-flex min-h-8 items-center gap-1 rounded-full px-1 text-[11px] font-semibold text-clay-600 transition-colors hover:text-clay-700 touch-manipulation'
      >
        <IconCaretDown
          className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}
        />
        {open ? t('food.hideIngredients') : t('food.viewIngredients')}
      </button>
      {open && (
        <ul className='mt-1.5 space-y-1'>
          {components.map(component => (
            <li
              key={component.ingredientId}
              className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-[6px] border border-line/30 bg-card/60 px-2 py-1 text-[11px]'
            >
              <span className='min-w-0 break-words text-ink-soft'>
                {component.found ? component.name : t('food.unknownIngredient')}
              </span>
              <span className='shrink-0 font-mono text-[10px] text-ink-muted'>
                {component.grams} g · P {component.protein} g · G {component.fat} g ·{' '}
                {component.calories} kcal
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
