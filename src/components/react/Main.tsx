import { useCallback, useState } from 'react'
import { loadData, saveData, newPet } from '../../lib/storage'
import type { Pet } from '../../lib/storage'
import { averageNutrition } from '../../lib/nutrition'
import { Nav, type NavView } from './Nav'
import { Dashboard } from './Dashboard'
import { PetProfile } from './PetProfile'
import { FoodMenu } from './FoodMenu'
import { Home } from './Home'
import { Health } from './Health'
import { Behaviors } from './Behaviors'
import { Entertainment } from './Entertainment'
import { Settings } from './Settings'
import { usePreferences } from './Preferences'
import { IconArrowLeft } from './icons'

export const Main = ({ onReset }: { onReset?: () => void }) => {
  const { t } = usePreferences()
  const [data, setData] = useState(() => loadData())
  const [view, setView] = useState<NavView>('home')
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null)
  const [foodPetId, setFoodPetId] = useState<string | null>(null)

  const persist = useCallback((next: Parameters<typeof saveData>[0]) => {
    saveData(next)
    setData(next)
  }, [])

  const pets = data.pets
  const foods = data.foods

  const petById = (id: string): Pet | undefined => pets.find(p => p.id === id)

  const goHome = useCallback(() => {
    setSelectedPetId(null)
    setFoodPetId(null)
    setView('home')
  }, [])

  const openPet = useCallback((id: string) => {
    setSelectedPetId(id)
    setView('petProfile')
  }, [])

  const openFoodForPet = useCallback((petId: string) => {
    setFoodPetId(petId)
    setView('food')
  }, [])

  const addPet = useCallback(
    (draft: { name: string; species: string; age: number }) => {
      const pet = newPet(draft.name, draft.species, draft.age)
      const next = { ...data, pets: [...data.pets, pet] }
      saveData(next)
      setData(next)
      setSelectedPetId(pet.id)
      setView('petProfile')
    },
    [data]
  )

  const deleteFood = useCallback(
    (foodId: string) => {
      const nextFoods = data.foods.filter(food => food.id !== foodId)
      const nextPets = data.pets.map(pet => ({
        ...pet,
        stats: { ...pet.stats, nutrition: averageNutrition(pet.id, nextFoods) },
      }))
      persist({ ...data, foods: nextFoods, pets: nextPets })
    },
    [data, persist]
  )

  const deletePet = useCallback(
    (petId: string) => {
      const nextFoods = data.foods.filter(food => food.petId !== petId)
      const nextPets = data.pets.filter(pet => pet.id !== petId)
      persist({ ...data, pets: nextPets, foods: nextFoods })
      if (selectedPetId === petId) setSelectedPetId(null)
      if (foodPetId === petId) setFoodPetId(null)
      setView('pets')
    },
    [data, persist, selectedPetId, foodPetId]
  )

  return (
    <div className='flex flex-col h-dvh text-ink overflow-hidden'>
      <Nav
        view={view}
        onViewChange={v => {
          if (v === 'pets') setSelectedPetId(null)
          if (v === 'food') setFoodPetId(null)
          setView(v)
        }}
      />
      {/* pb-24 despeja la barra de navegación inferior fija en móvil. */}
      <div className='flex-1 overflow-y-auto bg-paper pb-24 md:pb-0'>
        {view === 'home' && (
          <Home
            pets={pets}
            foods={foods}
            onOpenPet={openPet}
            onOpenPets={() => setView('pets')}
            onOpenCare={next => {
              if (next === 'food') setFoodPetId(null)
              setView(next)
            }}
          />
        )}
        {view === 'pets' && (
          <Dashboard
            pets={pets}
            foods={foods}
            onOpenPet={openPet}
            onAddPet={addPet}
            onGoHome={goHome}
          />
        )}
        {view === 'petProfile' && selectedPetId && petById(selectedPetId) && (
          <PetProfile
            pet={petById(selectedPetId)!}
            foods={foods}
            onBack={goHome}
            onGoFood={openFoodForPet}
            onDeleteFood={deleteFood}
            onDeletePet={deletePet}
            onUpdatePet={updated => {
              persist({
                ...data,
                pets: data.pets.map(p => (p.id === updated.id ? updated : p)),
              })
            }}
          />
        )}
        {view === 'petProfile' && (!selectedPetId || !petById(selectedPetId)) && (
          <div className='flex flex-col items-center justify-center h-full text-ink-soft'>
            <p>{t('pets.empty')}</p>
            <button
              onClick={goHome}
              className='mt-4 inline-flex items-center gap-1.5 underline text-clay-600 hover:text-clay-700'
            >
              <IconArrowLeft /> {t('common.back')}
            </button>
          </div>
        )}
        {view === 'food' && (
          <FoodMenu
            pets={pets}
            foods={foods}
            initialPetId={foodPetId}
            onSave={(nextFoods, updatedPets) => {
              const next = { ...data, foods: nextFoods, pets: updatedPets }
              saveData(next)
              setData(next)
            }}
            onBack={goHome}
          />
        )}
        {view === 'health' && <Health />}
        {view === 'behaviors' && <Behaviors onBack={goHome} />}
        {view === 'entertainment' && <Entertainment />}
        {view === 'settings' && (
          <Settings
            onBack={goHome}
            hasData={pets.length > 0 || foods.length > 0}
            onReset={() => {
              saveData({
                ...data,
                pets: [],
                foods: [],
                questionnaireCompleted: false,
              })
              onReset?.()
            }}
          />
        )}
      </div>
    </div>
  )
}
