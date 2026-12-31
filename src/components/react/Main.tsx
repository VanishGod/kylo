import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { loadData, saveData, newPet, type AppData } from '../../lib/storage'
import { dueReminders } from '../../lib/reminders'
import { isTauriRuntime, syncReminderNotifications } from '../../lib/notificationService'
import { checkForAssetUpdates, markUpdateSeen, type AvailableUpdate } from '../../lib/appUpdates'
import { openUrl } from '@tauri-apps/plugin-opener'
import { Nav, type NavView } from './Nav'
import { Dashboard } from './Dashboard'
import { Home } from './Home'
import { Settings } from './Settings'
import { usePreferences } from './Preferences'
import { IconArrowLeft, IconSparkles } from './icons'
import { BTN_PRIMARY, BTN_SECONDARY } from '../../lib/ui'

// Vistas pesadas: cada catálogo (alimentos, salud, conducta, entretenimiento)
// viaja en su propio chunk y solo se descarga al abrir esa sección.
const PetProfile = lazy(() =>
  import('./PetProfile').then(module => ({ default: module.PetProfile }))
)
const FoodMenu = lazy(() =>
  import('./FoodMenu').then(module => ({ default: module.FoodMenu }))
)
const Health = lazy(() => import('./Health').then(module => ({ default: module.Health })))
const Behaviors = lazy(() =>
  import('./Behaviors').then(module => ({ default: module.Behaviors }))
)
const Entertainment = lazy(() =>
  import('./Entertainment').then(module => ({ default: module.Entertainment }))
)
const Reminders = lazy(() =>
  import('./Reminders').then(module => ({ default: module.Reminders }))
)
const GlobalSearch = lazy(() =>
  import('./GlobalSearch').then(module => ({ default: module.GlobalSearch }))
)

export type SectionParams = { query?: string; species?: string }

const ViewFallback = () => {
  const { t } = usePreferences()
  return (
    <div className='flex flex-col items-center justify-center gap-3 py-20 text-sm text-ink-muted' aria-busy='true'>
      <span className='h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay-500' />
      <span>{t('common.loading')}</span>
    </div>
  )
}

export const Main = ({ onReset }: { onReset?: () => void }) => {
  const { t } = usePreferences()
  const [data, setData] = useState(() => loadData())
  const [view, setView] = useState<NavView>('home')
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null)
  const [foodPetId, setFoodPetId] = useState<string | null>(null)
  const [params, setParams] = useState<SectionParams>({})
  const [updateInfo, setUpdateInfo] = useState<AvailableUpdate | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data

  const update = useCallback((updater: (prev: AppData) => AppData) => {
    setData(prev => {
      const next = updater(prev)
      saveData(next)
      return next
    })
  }, [])

  const pets = data.pets
  const foods = data.foods
  const activePetId =
    data.activePetId && pets.some(p => p.id === data.activePetId)
      ? data.activePetId
      : (pets[0]?.id ?? null)
  const activePet = pets.find(p => p.id === activePetId) ?? null
  const pendingReminders = dueReminders(data.reminders).length

  const petById = (id: string): AppData['pets'][number] | undefined =>
    pets.find(p => p.id === id)

  const setActivePet = useCallback(
    (id: string | null) => {
      update(prev => ({
        ...prev,
        activePetId: id && prev.pets.some(p => p.id === id) ? id : null,
      }))
    },
    [update]
  )

  const navigate = useCallback(
    (next: NavView, opts?: { petId?: string | null; params?: SectionParams }) => {
      if (next === 'pets') setSelectedPetId(null)
      if (next === 'food') setFoodPetId(opts?.petId ?? null)
      if (next === 'petProfile' && opts?.petId) setSelectedPetId(opts.petId)
      if (next === 'pets' && opts?.petId) setSelectedPetId(opts.petId)
      setParams(opts?.params ?? {})
      setView(next)
      try {
        window.history.pushState(
          {
            kyloView: next,
            petId: next === 'petProfile' ? (opts?.petId ?? selectedPetId) : undefined,
          },
          ''
        )
      } catch {
        // Sin History API (entornos raros): la navegación interna sigue funcionando.
      }
    },
    [selectedPetId]
  )

  // Botón físico/gesto "atrás" de Android y navegador: vuelve a la vista anterior.
  useEffect(() => {
    try {
      window.history.replaceState({ kyloView: 'home' }, '')
    } catch {
      // ignore
    }
    const onPop = (event: PopStateEvent) => {
      const state = event.state as { kyloView?: NavView; petId?: string | null } | null
      const next = state?.kyloView ?? 'home'
      if (next === 'petProfile') setSelectedPetId(state?.petId ?? null)
      setParams({})
      setView(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Notificaciones locales de recordatorios: nativas en Tauri (incluidas
  // programadas con la app cerrada) y Web Notification en el navegador.
  useEffect(() => {
    void syncReminderNotifications(data.reminders)
    if (isTauriRuntime()) return
    const interval = window.setInterval(() => {
      void syncReminderNotifications(dataRef.current.reminders)
    }, 15 * 60 * 1000)
    return () => window.clearInterval(interval)
  }, [data.reminders])

  useEffect(() => {
    if (!isTauriRuntime()) return
    let cancelled = false
    const check = async () => {
      const update = await checkForAssetUpdates()
      if (!cancelled && update) setUpdateInfo(update)
    }
    void check()
    const interval = window.setInterval(() => void check(), 6 * 60 * 60 * 1000)
    const onFocus = () => void check()
    window.addEventListener('focus', onFocus)
    return () => {
      cancelled = true
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  const openUpdate = async () => {
    if (!updateInfo) return
    const { url, signature } = updateInfo
    markUpdateSeen(signature)
    setUpdateInfo(null)
    try {
      await openUrl(url)
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  const dismissUpdate = () => {
    if (updateInfo) markUpdateSeen(updateInfo.signature)
    setUpdateInfo(null)
  }

  const goHome = useCallback(() => navigate('home'), [navigate])

  const openPet = useCallback(
    (id: string) => {
      setActivePet(id)
      navigate('petProfile', { petId: id })
    },
    [navigate, setActivePet]
  )

  const openFoodForPet = useCallback(
    (petId: string) => navigate('food', { petId }),
    [navigate]
  )

  const addPet = useCallback(
    (draft: { name: string; species: string; age: number }) => {
      const pet = newPet(draft.name, draft.species, draft.age)
      update(prev => ({
        ...prev,
        pets: [...prev.pets, pet],
        activePetId: pet.id,
      }))
      setSelectedPetId(pet.id)
      navigate('petProfile', { petId: pet.id })
    },
    [navigate, update]
  )

  const deletePet = useCallback(
    (petId: string) => {
      update(prev => {
        const nextPets = prev.pets.filter(pet => pet.id !== petId)
        return {
          ...prev,
          pets: nextPets,
          foods: prev.foods.filter(food => food.petId !== petId),
          weights: prev.weights.filter(item => item.petId !== petId),
          healthEpisodes: prev.healthEpisodes.filter(item => item.petId !== petId),
          notes: prev.notes.filter(item => item.petId !== petId),
          activityLogs: prev.activityLogs.filter(item => item.petId !== petId),
          careLogs: prev.careLogs.filter(item => item.petId !== petId),
          reminders: prev.reminders.filter(item => item.petId !== petId),
          rations: prev.rations.filter(item => item.petId !== petId),
          activePetId: prev.activePetId === petId ? (nextPets[0]?.id ?? null) : prev.activePetId,
        }
      })
      if (selectedPetId === petId) setSelectedPetId(null)
      if (foodPetId === petId) setFoodPetId(null)
      navigate('pets')
    },
    [foodPetId, navigate, selectedPetId, update]
  )

  const openSection = useCallback(
    (next: NavView, opts?: { petId?: string | null; params?: SectionParams }) => {
      navigate(next, opts)
    },
    [navigate]
  )

  const handleReset = () => {
    update(prev => ({
      ...prev,
      pets: [],
      foods: [],
      weights: [],
      healthEpisodes: [],
      notes: [],
      activityLogs: [],
      careLogs: [],
      reminders: [],
      rations: [],
      customIngredients: [],
      activePetId: null,
      questionnaireCompleted: false,
    }))
    onReset?.()
  }

  return (
    <div className='flex flex-col h-dvh text-ink overflow-hidden'>
      <Nav
        view={view}
        onViewChange={next => navigate(next)}
        dueReminders={pendingReminders}
      />
      {/* pb-24 despeja la barra de navegación inferior fija en móvil. */}
      <div className='flex-1 overflow-y-auto bg-paper pb-24 md:pb-0'>
        {updateInfo && (
          <div className='mx-auto max-w-4xl px-4 pt-4 sm:px-5 md:px-6'>
            <div className='flex flex-col gap-3 rounded-[14px] border border-honey-300 bg-honey-100 p-3.5 shadow-cozy sm:flex-row sm:items-center sm:justify-between'>
              <div className='flex items-start gap-2.5'>
                <span className='mt-0.5 rounded-[8px] border border-honey-300 bg-card p-1.5 text-honey-600'>
                  <IconSparkles />
                </span>
                <div>
                  <p className='text-sm font-bold text-ink'>{t('update.title')}</p>
                  <p className='mt-0.5 text-xs leading-relaxed text-ink-soft'>
                    {t('update.text', { version: updateInfo.version })}
                  </p>
                </div>
              </div>
              <div className='flex shrink-0 flex-wrap gap-2'>
                <button
                  type='button'
                  onClick={dismissUpdate}
                  className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                >
                  {t('update.dismiss')}
                </button>
                <button
                  type='button'
                  onClick={() => void openUpdate()}
                  className={`${BTN_PRIMARY} min-h-9 px-3 text-xs`}
                >
                  {t('update.download')}
                </button>
              </div>
            </div>
          </div>
        )}
        <Suspense fallback={<ViewFallback />}>
          {view === 'home' && (
            <Home
              pets={pets}
              foods={foods}
              weights={data.weights}
              reminders={data.reminders}
              activePetId={activePetId}
              onSetActivePet={setActivePet}
              onOpenPet={openPet}
              onOpenPets={() => navigate('pets')}
              onOpenCare={(next, sectionParams) =>
                navigate(next, { params: sectionParams })
              }
              onOpenReminders={() => navigate('reminders')}
              onOpenSearch={() => navigate('search')}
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
              data={data}
              update={update}
              onBack={goHome}
              onGoFood={openFoodForPet}
              onDeletePet={deletePet}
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
              data={data}
              update={update}
              initialPetId={foodPetId ?? activePetId}
              initialQuery={params.query}
              onBack={goHome}
            />
          )}
          {view === 'health' && (
            <Health
              data={data}
              update={update}
              activePetId={activePetId}
              initialQuery={params.query}
              initialSpecies={params.species}
              onOpenSection={openSection}
              onOpenFood={openFoodForPet}
            />
          )}
          {view === 'behaviors' && (
            <Behaviors
              activePet={activePet}
              initialQuery={params.query}
              initialSpecies={params.species}
              onBack={goHome}
              onOpenEntertainment={species =>
                navigate('entertainment', { params: { species } })
              }
            />
          )}
          {view === 'entertainment' && (
            <Entertainment
              data={data}
              update={update}
              activePet={activePet}
              initialQuery={params.query}
              initialSpecies={params.species}
              onOpenBehaviors={species =>
                navigate('behaviors', { params: { species } })
              }
            />
          )}
          {view === 'reminders' && (
            <Reminders
              data={data}
              update={update}
              activePetId={activePetId}
              onBack={goHome}
            />
          )}
          {view === 'search' && (
            <GlobalSearch
              activePet={activePet}
              onBack={goHome}
              onOpenResult={(type, query) => {
                if (type === 'foods') navigate('food', { params: { query } })
                else if (type === 'health') navigate('health', { params: { query } })
                else if (type === 'behaviors') navigate('behaviors', { params: { query } })
                else navigate('entertainment', { params: { query } })
              }}
            />
          )}
          {view === 'settings' && (
            <Settings
              data={data}
              onReplaceData={next => update(() => next)}
              onBack={goHome}
              hasData={
                pets.length > 0 ||
                foods.length > 0 ||
                data.weights.length > 0 ||
                data.reminders.length > 0
              }
              onReset={handleReset}
            />
          )}
        </Suspense>
      </div>
    </div>
  )
}
