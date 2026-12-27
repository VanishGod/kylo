import { useEffect, useState } from 'react'
import { Questions } from './Questions'
import { Main } from './Main'
import { PreferencesProvider } from './Preferences'
import { IconPaw } from './icons'

const STORAGE_KEY = 'kylo_app_data'

/*
 * Pantalla neutra mientras se lee localStorage. Sin texto para que no haya
 * parpadeo de idioma ni de contenido: solo la huella de la marca.
 */
const BootSplash = () => (
  <div
    className="flex min-h-screen items-center justify-center bg-paper"
    aria-busy="true"
  >
    <div className="rounded-[26px] border border-line bg-card p-5 text-clay-500 shadow-cozy animate-float">
      <IconPaw className="h-9 w-9" />
    </div>
  </div>
)

const Welcome = () => {
  // `mounted` evita el mismatch de hidratación: en el servidor y en el primer
  // render del cliente se muestra siempre Questions, y solo después de montar
  // se lee localStorage para decidir si ya se completó el cuestionario.
  const [mounted, setMounted] = useState(false)
  const [completed, setCompleted] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      // Limpieza puntual de los restos del antiguo chat con IA.
      localStorage.removeItem('kylo_ai_v1')
      localStorage.removeItem('kylo_chat_v1')
      const raw = localStorage.getItem(STORAGE_KEY)
      const isCompleted = raw ? !!JSON.parse(raw).questionnaireCompleted : false
      setCompleted(isCompleted)
    } catch {
      setCompleted(false)
    }
  }, [])

  // Mientras no se haya montado (SSR + primer render del cliente) se muestra
  // una pantalla neutra, así el HTML del servidor coincide con el del cliente
  // y no aparece el cuestionario de bienvenida a quien ya lo completó.
  if (!mounted) {
    return <BootSplash />
  }

  return (
    <PreferencesProvider>
      {completed ? (
        <Main onReset={() => setCompleted(false)} />
      ) : (
        <Questions onAllResponses={() => setCompleted(true)} />
      )}
    </PreferencesProvider>
  )
}

export default Welcome
