// Valida los esquemas de src/mocks/foods.json, health.json, entertainment.json,
// behaviors.json y sources.json.
// Uso: node scripts/validate-data.mjs
import { readFileSync } from 'node:fs'

const ALLOWED_SPECIES = [
  'Perro',
  'Gato',
  'Tortuga',
  'Hamster',
  'Hurón',
  'Ave',
  'Pez',
  'Conejo',
  'Caballo',
  'Vaca',
  'Gallina',
]
const VET_LEVELS = ['no', 'consulta', 'urgente', 'emergencia']
const URGENCIES = ['normal', 'consulta', 'urgente']
const ACTIVITY_CATEGORIES = [
  'Juego mental',
  'Olfato',
  'Movimiento',
  'Juego social',
  'Agilidad',
  'Relajación',
  'Sensorial',
  'DIY',
]
const ENERGY_LEVELS = ['baja', 'media', 'alta']
const errors = []
const warn = []

function checkFoods() {
  const foods = JSON.parse(readFileSync(new URL('../src/mocks/foods.json', import.meta.url), 'utf8'))
  if (!Array.isArray(foods)) throw new Error('foods.json no es un array')
  console.log(`foods.json: ${foods.length} alimentos`)
  const ids = new Set()
  const cats = {}
  for (const f of foods) {
    if (ids.has(f.id)) errors.push(`id duplicado: ${f.id}`)
    ids.add(f.id)
    for (const k of ['id', 'name', 'category']) {
      if (typeof f[k] !== 'string' || !f[k]) errors.push(`${f.id}: ${k} inválido`)
    }
    for (const k of ['protein', 'fat', 'carbs', 'fiber', 'water', 'calories']) {
      if (typeof f[k] !== 'number' || Number.isNaN(f[k]) || f[k] < 0) errors.push(`${f.id}: ${k} inválido`)
    }
    const total = f.protein + f.fat + f.carbs + f.water
    if (total > 105 || total < 60) warn.push(`${f.id}: suma de macronutrientes+agua = ${total.toFixed(1)} (inusual)`)
    if (f.unsafeFor !== undefined) {
      if (!Array.isArray(f.unsafeFor)) errors.push(`${f.id}: unsafeFor no es array`)
      else for (const s of f.unsafeFor) if (!ALLOWED_SPECIES.includes(s)) errors.push(`${f.id}: especie inválida en unsafeFor: ${s}`)
    }
    if (f.cautionFor !== undefined) {
      if (!Array.isArray(f.cautionFor)) errors.push(`${f.id}: cautionFor no es array`)
      else for (const s of f.cautionFor) {
        if (!ALLOWED_SPECIES.includes(s)) errors.push(`${f.id}: especie inválida en cautionFor: ${s}`)
        if ((f.unsafeFor ?? []).includes(s)) errors.push(`${f.id}: ${s} aparece en unsafeFor y cautionFor`)
      }
    }
    cats[f.category] = (cats[f.category] ?? 0) + 1
  }
  console.log('Categorías:', Object.entries(cats).map(([c, n]) => `${c}: ${n}`).join(' | '))
  const peligrosos = foods.filter(f => (f.unsafeFor ?? []).length > 0).length
  console.log(`Alimentos con alerta de toxicidad: ${peligrosos}`)
  console.log(`Alimentos con precaución: ${foods.filter(f => (f.cautionFor ?? []).length > 0).length}`)
}

function checkHealth() {
  const health = JSON.parse(readFileSync(new URL('../src/mocks/health.json', import.meta.url), 'utf8'))
  if (!Array.isArray(health)) throw new Error('health.json no es un array')
  console.log(`health.json: ${health.length} condiciones`)
  const ids = new Set()
  const bySpecies = { Todas: 0 }
  const byUrgency = { 1: 0, 2: 0, 3: 0, 4: 0 }
  for (const c of health) {
    if (ids.has(c.id)) errors.push(`id duplicado: ${c.id}`)
    ids.add(c.id)
    if (typeof c.name !== 'string' || !c.name) errors.push(`${c.id}: name inválido`)
    if (typeof c.description !== 'string' || c.description.length < 20) errors.push(`${c.id}: description muy corta`)
    if (!Array.isArray(c.symptoms) || c.symptoms.length < 3) errors.push(`${c.id}: symptoms < 3`)
    if (typeof c.homeTreatment !== 'string' || c.homeTreatment.length < 20) errors.push(`${c.id}: homeTreatment muy corto`)
    if (!VET_LEVELS.includes(c.vetAttention)) errors.push(`${c.id}: vetAttention inválido: ${c.vetAttention}`)
    if (![1, 2, 3, 4].includes(c.urgency)) errors.push(`${c.id}: urgency inválido`)
    else byUrgency[c.urgency]++
    if (!Array.isArray(c.species) || c.species.length === 0) errors.push(`${c.id}: species vacío`)
    else for (const s of c.species) {
      if (!ALLOWED_SPECIES.includes(s) && s !== 'Todas') errors.push(`${c.id}: especie inválida: ${s}`)
      else bySpecies[s] = (bySpecies[s] ?? 0) + 1
    }
    // coherencia urgencia <-> atención veterinaria
    if (c.urgency === 4 && c.vetAttention !== 'emergencia') warn.push(`${c.id}: urgencia 4 pero vetAttention=${c.vetAttention}`)
    if (c.urgency === 1 && c.vetAttention === 'emergencia') warn.push(`${c.id}: urgencia 1 pero emergencia`)
  }
  console.log('Por urgencia:', Object.entries(byUrgency).map(([u, n]) => `n${u}: ${n}`).join(' | '))
  console.log('Por especie:', Object.entries(bySpecies).map(([s, n]) => `${s}: ${n}`).join(' | '))
  for (const species of ALLOWED_SPECIES) {
    if (!bySpecies[species]) errors.push(`sin fichas de salud para ${species}`)
  }
}

function checkEntertainment() {
  const activities = JSON.parse(
    readFileSync(new URL('../src/mocks/entertainment.json', import.meta.url), 'utf8')
  )
  if (!Array.isArray(activities)) throw new Error('entertainment.json no es un array')
  console.log(`entertainment.json: ${activities.length} actividades`)
  const ids = new Set()
  const bySpecies = {}
  const byCategory = {}
  const byEnergy = {}
  for (const a of activities) {
    if (ids.has(a.id)) errors.push(`entretenimiento id duplicado: ${a.id}`)
    ids.add(a.id)
    if (typeof a.name !== 'string' || !a.name) errors.push(`${a.id}: name inválido`)
    if (!Array.isArray(a.species) || a.species.length === 0) errors.push(`${a.id}: species vacío`)
    else for (const s of a.species) {
      if (!ALLOWED_SPECIES.includes(s)) errors.push(`${a.id}: especie inválida: ${s}`)
      else bySpecies[s] = (bySpecies[s] ?? 0) + 1
    }
    if (!ACTIVITY_CATEGORIES.includes(a.category)) errors.push(`${a.id}: categoría inválida: ${a.category}`)
    else byCategory[a.category] = (byCategory[a.category] ?? 0) + 1
    if (!ENERGY_LEVELS.includes(a.energy)) errors.push(`${a.id}: energía inválida: ${a.energy}`)
    else byEnergy[a.energy] = (byEnergy[a.energy] ?? 0) + 1
    if (typeof a.duration !== 'number' || a.duration <= 0) errors.push(`${a.id}: duration inválida`)
    if (!Array.isArray(a.materials) || a.materials.length === 0) errors.push(`${a.id}: materials vacío`)
    if (!Array.isArray(a.benefits) || a.benefits.length < 2) errors.push(`${a.id}: benefits < 2`)
    if (!Array.isArray(a.steps) || a.steps.length < 2) errors.push(`${a.id}: steps < 2`)
    if (typeof a.safety !== 'string' || !a.safety) errors.push(`${a.id}: safety inválido`)
  }
  console.log('Por especie:', Object.entries(bySpecies).map(([s, n]) => `${s}: ${n}`).join(' | '))
  console.log('Por categoría:', Object.entries(byCategory).map(([c, n]) => `${c}: ${n}`).join(' | '))
  console.log('Por energía:', Object.entries(byEnergy).map(([e, n]) => `${e}: ${n}`).join(' | '))
  for (const species of ALLOWED_SPECIES) {
    if (!bySpecies[species]) errors.push(`sin actividades para ${species}`)
  }
}

function checkBehaviors() {
  const behaviors = JSON.parse(
    readFileSync(new URL('../src/mocks/behaviors.json', import.meta.url), 'utf8')
  )
  const sources = JSON.parse(readFileSync(new URL('../src/mocks/sources.json', import.meta.url), 'utf8'))
  const sourceIds = new Set(sources.map(source => source.id))
  if (!Array.isArray(behaviors)) throw new Error('behaviors.json no es un array')
  console.log(`behaviors.json: ${behaviors.length} fichas`)
  const ids = new Set()
  const bySpecies = {}
  const byCategory = {}
  for (const b of behaviors) {
    if (ids.has(b.id)) errors.push(`conducta id duplicado: ${b.id}`)
    ids.add(b.id)
    if (typeof b.name !== 'string' || !b.name) errors.push(`${b.id}: name inválido`)
    if (!ALLOWED_SPECIES.includes(b.species)) errors.push(`${b.id}: especie inválida: ${b.species}`)
    else bySpecies[b.species] = (bySpecies[b.species] ?? 0) + 1
    if (typeof b.category !== 'string' || !b.category) errors.push(`${b.id}: categoría inválida`)
    else byCategory[b.category] = (byCategory[b.category] ?? 0) + 1
    if (typeof b.context !== 'string' || b.context.length < 10) errors.push(`${b.id}: contexto muy corto`)
    if (!Array.isArray(b.signals) || b.signals.length < 2) errors.push(`${b.id}: señales < 2`)
    if (typeof b.meaning !== 'string' || b.meaning.length < 20) errors.push(`${b.id}: significado muy corto`)
    if (typeof b.response !== 'string' || b.response.length < 20) errors.push(`${b.id}: respuesta muy corta`)
    if (!URGENCIES.includes(b.urgency)) errors.push(`${b.id}: urgencia inválida: ${b.urgency}`)
    if (b.source && !sourceIds.has(b.source)) errors.push(`${b.id}: fuente inexistente: ${b.source}`)
  }
  for (const species of ALLOWED_SPECIES) {
    if (!bySpecies[species]) errors.push(`sin conductas para ${species}`)
  }
  console.log('Por especie:', Object.entries(bySpecies).map(([s, n]) => `${s}: ${n}`).join(' | '))
  console.log('Categorías:', Object.entries(byCategory).map(([c, n]) => `${c}: ${n}`).join(' | '))
}

function checkSources() {
  const sources = JSON.parse(readFileSync(new URL('../src/mocks/sources.json', import.meta.url), 'utf8'))
  if (!Array.isArray(sources)) throw new Error('sources.json no es un array')
  console.log(`sources.json: ${sources.length} fuentes`)
  const ids = new Set()
  for (const source of sources) {
    if (ids.has(source.id)) errors.push(`fuente id duplicado: ${source.id}`)
    ids.add(source.id)
    if (typeof source.title !== 'string' || !source.title) errors.push(`${source.id}: title inválido`)
    if (typeof source.publisher !== 'string' || !source.publisher) errors.push(`${source.id}: publisher inválido`)
    if (typeof source.url !== 'string' || !source.url.startsWith('http')) errors.push(`${source.id}: url inválida`)
    if (!Array.isArray(source.topics) || source.topics.length === 0) errors.push(`${source.id}: topics vacío`)
  }
}

checkFoods()
checkHealth()
checkEntertainment()
checkBehaviors()
checkSources()

if (warn.length) console.log('\nAdvertencias:' + warn.map(w => `\n- ${w}`).join(''))
if (errors.length) {
  console.error('\nErrores:' + errors.map(e => `\n- ${e}`).join(''))
  process.exit(1)
}
console.log('\n✔ Validación OK')
