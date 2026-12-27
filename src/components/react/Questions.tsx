import QuestionsList from '../../mocks/questions.json'
import { PetForm } from './PetForm'
import type { PetDraft } from './PetForm'
import { DEFAULT_DATA, loadData, newPet, saveData } from '../../lib/storage'

type QuestionsProps = {
  onAllResponses: (value: boolean) => void
}

export const Questions = ({ onAllResponses }: QuestionsProps) => {
  const handleComplete = (drafts: PetDraft[]) => {
    // Conserva el catálogo de ingredientes ya cargado, pero crea los perfiles
    // nuevos desde cero para no mezclar mascotas de sesiones anteriores.
    const current = loadData()
    const data = {
      ...DEFAULT_DATA,
      ingredients: current.ingredients,
      questionnaireCompleted: true,
      pets: drafts.map(draft => newPet(draft.name, draft.species, draft.age)),
    }

    saveData(data)
    onAllResponses(true)
  }

  return <PetForm questions={QuestionsList} onComplete={handleComplete} />
}
