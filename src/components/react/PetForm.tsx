import { useState } from 'react'
import { speciesKey } from '../../lib/i18n'
import { usePreferences } from './Preferences'
import { getAnimalIcon } from './icons'

type Question = { id: number; question: string; options: string[] }

export type PetDraft = {
  name: string
  species: string
  age: number
}

type PetFormProps = {
  questions: Question[]
  onComplete: (pets: PetDraft[]) => void
}

const CUSTOM_COUNT = 'Más de 6'
const QUESTION_KEYS = [
  'onboarding.q1',
  'onboarding.q2',
  'onboarding.q3',
  'onboarding.q4',
] as const

export const PetForm = ({ questions, onComplete }: PetFormProps) => {
  const { t } = usePreferences()
  const speciesLabel = (value: string) => {
    const key = speciesKey(value)
    return key ? t(key) : value
  }
  const [step, setStep] = useState(0)
  const [countChoice, setCountChoice] = useState<string | null>(null)
  const [customCount, setCustomCount] = useState('')
  const [numPets, setNumPets] = useState(0)
  const [species, setSpecies] = useState<string[]>([])
  const [petSpecies, setPetSpecies] = useState<string[]>([])
  const [names, setNames] = useState<string[]>([])
  const [ages, setAges] = useState<string[]>([])
  const [ageUnits, setAgeUnits] = useState<('months'|'years')[]>([])

  const question = questions[step]
  const isLastStep = step === questions.length - 1
  const isCountStep = step === 0
  const isSpeciesStep = step === 1
  const isNamesStep = step === 2
  const isAgesStep = step === 3

  const parsedCustom = Number(customCount)
  const customIsValid =
    Number.isInteger(parsedCustom) && parsedCustom >= 7 && parsedCustom <= 20

  const allNamesFilled =
    numPets > 0 &&
    names.length === numPets &&
    names.every(name => name.trim() !== '')

  const allAgesFilled =
    numPets > 0 &&
    ages.length === numPets &&
    ages.every(age => Number(age) > 0)

  let canProceed = false
  if (isCountStep) {
    canProceed =
      countChoice !== null &&
      (countChoice === CUSTOM_COUNT ? customIsValid : true)
  } else if (isSpeciesStep) {
    canProceed = species.length > 0
  } else if (isNamesStep) {
    canProceed = allNamesFilled
  } else if (isAgesStep) {
    canProceed = allAgesFilled
  }

  const selectCount = (option: string) => {
    setCountChoice(option)
    if (option !== CUSTOM_COUNT) setCustomCount('')
  }

  const toggleSpecies = (option: string) => {
    setSpecies(current =>
      current.includes(option)
        ? current.filter(item => item !== option)
        : [...current, option]
    )
  }

  const goNext = () => {
    if (!canProceed) return

    if (isCountStep) {
      const count =
        countChoice === CUSTOM_COUNT ? parsedCustom : Number(countChoice)
      setNumPets(count)
      setNames(previous =>
        Array.from({ length: count }, (_, index) => previous[index] ?? '')
      )
      setAges(previous =>
        Array.from({ length: count }, (_, index) => previous[index] ?? '')
      )
      setAgeUnits(previous =>
        Array.from(
          { length: count },
          (_, index) => previous[index] ?? 'years'
        )
      )
      setStep(step + 1)
      return
    }

    if (isSpeciesStep) {
      // Asigna una especie a cada mascota. Si ya había una asignación válida
      // (al volver atrás) se conserva; si no, se reparten en orden.
      setPetSpecies(previous =>
        Array.from({ length: numPets }, (_, index) => {
          const current = previous[index]
          if (current && species.includes(current)) return current
          return species[index % species.length]
        })
      )
      setStep(step + 1)
      return
    }

    if (isLastStep) {
      const pets: PetDraft[] = names.map((name, index) => {
        const rawAge = Number(ages[index])
        const years =
          ageUnits[index] === 'months' ? rawAge / 12 : rawAge
        return {
          name: name.trim(),
          species: petSpecies[index] ?? species[index % species.length],
          age: Math.round(years * 100) / 100,
        }
      })
      onComplete(pets)
      return
    }

    setStep(step + 1)
  }

  const goBack = () => {
    if (step > 0) setStep(step - 1)
  }

  if (!question) return null

  const subtitle = isCountStep
    ? t('onboarding.chooseOption')
    : isSpeciesStep
      ? t('onboarding.selectSpecies')
      : t('onboarding.fillFields')

  return (
    <main className='flex min-h-full w-full flex-col items-center justify-start gap-5 p-4 pb-6 md:flex-row md:justify-center md:gap-6'>
      <div className='flex w-full min-w-0 max-w-md flex-col justify-start gap-2 rounded-[22px] border border-line bg-card p-4 text-ink shadow-[0_18px_44px_rgba(90,64,45,0.1)] sm:p-5'>
        <div className='flex w-full flex-row items-center justify-between rounded-[4px] border-b border-line pb-2'>
          <span className='font-mono text-xs text-ink-muted'>
            {t('onboarding.question', { current: step + 1 })}
          </span>
          <span className='font-mono text-xs text-ink-muted'>
            {step + 1}/{questions.length}
          </span>
        </div>

        <h2 className='mb-1 font-serif text-xl font-semibold leading-tight text-ink sm:text-2xl'>
          {t(QUESTION_KEYS[step] ?? 'onboarding.q1')}
        </h2>
        <p className='mb-4 text-sm text-ink-soft'>{subtitle}</p>

        <div className='mb-4 flex flex-col gap-3'>
          {isCountStep && (
            <div className='grid grid-cols-3 gap-2'>
              {question.options.map(option => {
                const isSelected = countChoice === option
                return (
                  <button
                    key={option}
                    type='button'
                    onClick={() => selectCount(option)}
                    aria-pressed={isSelected}
                    className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-[12px] border px-2 py-2.5 text-sm font-medium transition-all touch-manipulation ${
                      option === CUSTOM_COUNT ? 'col-span-3' : ''
                    } ${
                      isSelected
                        ? 'border-clay-400 bg-clay-100 text-clay-700'
                        : 'border-line bg-paper-deep text-ink-soft hover:border-clay-300 hover:bg-card'
                    }`}
                  >
                    {option === CUSTOM_COUNT ? t('onboarding.moreThan6') : option}
                  </button>
                )
              })}
            </div>
          )}

          {isCountStep && countChoice === CUSTOM_COUNT && (
            <div className='flex w-full flex-col gap-1'>
              <label className='text-xs font-medium text-ink-soft'>
                {t('onboarding.customCount')}
              </label>
              <div className='flex items-center gap-2'>
                <input
                  type='number'
                  min={7}
                  max={20}
                  step={1}
                  value={customCount}
                  onChange={event => setCustomCount(event.target.value)}
                  placeholder='7-20'
                  className='min-h-11 flex-1 rounded-[6px] border border-line bg-card px-3 py-2 text-base text-ink transition-all focus:outline-none focus:ring-1 focus:ring-clay-400'
                  aria-label={t('onboarding.customCountLabel')}
                />
                <span className='text-xs text-ink-muted'>7–20</span>
              </div>
            </div>
          )}

          {isSpeciesStep &&
            question.options.map(option => {
              const isSelected = species.includes(option)
              const SpeciesIcon = getAnimalIcon(option)
              return (
                <button
                  key={option}
                  type='button'
                  onClick={() => toggleSpecies(option)}
                  aria-pressed={isSelected}
                  className={`flex min-h-11 w-full items-center gap-2.5 rounded-[12px] border px-3 py-2.5 text-sm font-medium transition-all touch-manipulation ${
                    isSelected
                      ? 'border-clay-400 bg-clay-100 text-clay-700'
                      : 'border-line bg-paper-deep text-ink-soft hover:border-clay-300 hover:bg-card'
                  }`}
                >
                  <SpeciesIcon className='h-5 w-5 shrink-0' />
                  {speciesLabel(option)}
                </button>
              )
            })}

          {isNamesStep &&
            Array.from({ length: numPets }).map((_, index) => (
              <div key={index} className='flex w-full flex-col gap-1'>
                <label className='text-xs font-medium text-ink-soft'>
                  {t('onboarding.petName', { number: index + 1 })}
                </label>
                <div className='flex flex-col gap-2 sm:flex-row'>
                  <input
                    type='text'
                    value={names[index] ?? ''}
                    onChange={event =>
                      setNames(previous => {
                        const next = [...previous]
                        next[index] = event.target.value
                        return next
                      })
                    }
                    placeholder={t('onboarding.petNamePlaceholder', { number: index + 1 })}
                    className='min-h-11 w-full flex-1 rounded-[6px] border border-line bg-card px-3 py-2 text-base text-ink transition-all focus:outline-none focus:ring-1 focus:ring-clay-400'
                    aria-label={t('onboarding.petName', { number: index + 1 })}
                  />
                  {species.length > 1 && (
                    <select
                      value={
                        petSpecies[index] ??
                        species[index % species.length]
                      }
                      onChange={event =>
                        setPetSpecies(previous => {
                          const next = [...previous]
                          next[index] = event.target.value
                          return next
                        })
                      }
                      className='min-h-11 rounded-[6px] border border-line bg-card px-3 py-2 text-base text-ink transition-all focus:outline-none focus:ring-1 focus:ring-clay-400 sm:w-36'
                      aria-label={t('onboarding.petSpeciesLabel', { number: index + 1 })}
                    >
                      {species.map(option => (
                        <option key={option} value={option}>
                          {speciesLabel(option)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            ))}

          {isAgesStep &&
            Array.from({ length: numPets }).map((_, index) => {
              const unit = ageUnits[index] ?? 'years'
              const petLabel = names[index]?.trim() || t('onboarding.petFallback', { number: index + 1 })
              return (
                <div key={index} className='flex w-full flex-col gap-1'>
                  <label className='text-xs font-medium text-ink-soft'>
                    {t('onboarding.petAge', { name: petLabel })}
                  </label>
                  <div className='flex gap-2'>
                    <input
                      type='number'
                      min={0}
                      step={unit === 'months' ? 1 : 0.1}
                      value={ages[index] ?? ''}
                      onChange={event =>
                        setAges(previous => {
                          const next = [...previous]
                          next[index] = event.target.value
                          return next
                        })
                      }
                      placeholder={unit === 'months' ? t('common.months') : t('common.years')}
                      className='min-h-11 flex-1 rounded-[6px] border border-line bg-card px-3 py-2 text-base text-ink transition-all focus:outline-none focus:ring-1 focus:ring-clay-400'
                      aria-label={t('onboarding.petAge', { name: petLabel })}
                    />
                    <button
                      type='button'
                      onClick={() =>
                        setAgeUnits(previous => {
                          const next = [...previous]
                          next[index] =
                            (next[index] ?? 'years') === 'years'
                              ? 'months'
                              : 'years'
                          return next
                        })
                      }
                      className={`min-h-11 rounded-[6px] border px-3 py-2 text-xs font-medium transition-all touch-manipulation ${
                        unit === 'years'
                          ? 'bg-card-soft border-line text-ink-soft hover:bg-paper-deep'
                          : 'bg-clay-500 border-clay-500 text-cream-50'
                      }`}
                      aria-label={t('onboarding.changeUnit', { name: petLabel })}
                    >
                      {unit === 'years' ? t('common.years') : t('common.months')}
                    </button>
                  </div>
                  {unit === 'months' && Number(ages[index]) > 0 && (
                    <p className='mt-0.5 text-[10px] text-ink-muted'>
                      {t('onboarding.yearsApprox', {
                        years: Math.round((Number(ages[index]) / 12) * 10) / 10,
                      })}
                    </p>
                  )}
                </div>
              )
            })}
        </div>

        <div className='flex gap-2'>
          {step > 0 && (
            <button
              type='button'
              onClick={goBack}
              className='min-h-11 rounded-[6px] border border-line bg-card-soft px-4 py-3 text-sm font-semibold text-ink-soft transition-all hover:bg-paper-deep touch-manipulation'
            >
              {t('onboarding.back')}
            </button>
          )}
          <button
            type='button'
            onClick={goNext}
            disabled={!canProceed}
            className={`min-h-11 flex-1 rounded-full border px-4 py-3 text-sm font-semibold transition-all touch-manipulation ${
              !canProceed
                ? 'bg-paper-deep border-line text-ink-muted cursor-not-allowed'
                : 'bg-clay-500 border-clay-500 text-cream-50 shadow-[0_6px_16px_rgba(185,111,82,0.22)] hover:bg-clay-600 hover:border-clay-600'
            }`}
          >
            {isLastStep ? t('onboarding.createProfiles') : t('onboarding.next')}
          </button>
        </div>
      </div>
    </main>
  )
}
