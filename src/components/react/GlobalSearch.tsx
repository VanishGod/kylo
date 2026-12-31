import { useDeferredValue, useMemo, useState } from 'react'
import FoodsJson from '../../mocks/foods.json'
import HealthJson from '../../mocks/health.json'
import BehaviorsJson from '../../mocks/behaviors.json'
import EntertainmentJson from '../../mocks/entertainment.json'
import type { Ingredient, Pet } from '../../lib/storage'
import { localizeCategory, localizeSpecies, type TranslationKey } from '../../lib/i18n'
import { usePreferences } from './Preferences'
import { IconArrowLeft, IconCaretRight, IconSearch } from './icons'
import {
  PAGE,
  PAGE_HEADER,
  PAGE_TITLE,
  CARD,
  INPUT,
  SECTION_TITLE,
  BTN_SECONDARY,
  EMPTY_STATE,
} from '../../lib/ui'

type SearchType = 'foods' | 'health' | 'behaviors' | 'entertainment'

type SearchItem = {
  id: string
  name: string
  category?: string
  speciesList?: string[]
  haystack: string
}

type GlobalSearchProps = {
  activePet?: Pet | null
  onBack: () => void
  onOpenResult: (type: SearchType, query: string) => void
}

const GROUP_LIMIT = 5

const FOODS = (FoodsJson as Ingredient[]).map<SearchItem>(item => ({
  id: item.id,
  name: item.name,
  category: item.category,
  haystack: `${item.name} ${item.category} ${item.note ?? ''}`.toLowerCase(),
}))

const HEALTH = (HealthJson as { id: string; name: string; category: string; description: string; symptoms: string[] }[]).map<SearchItem>(item => ({
  id: item.id,
  name: item.name,
  category: item.category,
  haystack: `${item.name} ${item.category} ${item.description} ${item.symptoms.join(' ')}`.toLowerCase(),
}))

const BEHAVIORS = (BehaviorsJson as { id: string; name: string; species: string; category: string; context: string; meaning: string; signals: string[] }[]).map<SearchItem>(item => ({
  id: item.id,
  name: item.name,
  category: item.category,
  speciesList: [item.species],
  haystack: `${item.name} ${item.species} ${item.category} ${item.context} ${item.meaning} ${item.signals.join(' ')}`.toLowerCase(),
}))

const ENTERTAINMENT = (EntertainmentJson as { id: string; name: string; category: string; species: string[]; benefits: string[]; materials: string[] }[]).map<SearchItem>(item => ({
  id: item.id,
  name: item.name,
  category: item.category,
  speciesList: item.species,
  haystack: `${item.name} ${item.category} ${item.species.join(' ')} ${item.benefits.join(' ')} ${item.materials.join(' ')}`.toLowerCase(),
}))

function itemSubtitle(
  item: SearchItem,
  t: (key: TranslationKey) => string
): string {
  const parts: string[] = []
  if (item.category) parts.push(localizeCategory(item.category, t))
  if (item.speciesList?.length) {
    parts.push(
      item.speciesList
        .map(species => (species === 'Todas' ? t('common.all') : localizeSpecies(species, t)))
        .join(', ')
    )
  }
  return parts.join(' · ')
}

const GROUPS: { type: SearchType; titleKey: 'search.inFoods' | 'search.inHealth' | 'search.inBehaviors' | 'search.inEntertainment'; items: SearchItem[] }[] = [
  { type: 'foods', titleKey: 'search.inFoods', items: FOODS },
  { type: 'health', titleKey: 'search.inHealth', items: HEALTH },
  { type: 'behaviors', titleKey: 'search.inBehaviors', items: BEHAVIORS },
  { type: 'entertainment', titleKey: 'search.inEntertainment', items: ENTERTAINMENT },
]

export const GlobalSearch = ({ activePet, onBack, onOpenResult }: GlobalSearchProps) => {
  const { t } = usePreferences()
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  const q = deferredQuery.trim().toLowerCase()
  const ready = q.length >= 2

  const grouped = useMemo(() => {
    if (!ready) return []
    return GROUPS.map(group => ({
      ...group,
      matches: group.items.filter(item => item.haystack.includes(q)),
    })).filter(group => group.matches.length > 0)
  }, [q, ready])

  const total = grouped.reduce((acc, group) => acc + group.matches.length, 0)

  return (
    <div className={PAGE}>
      <div className={PAGE_HEADER}>
        <button
          onClick={onBack}
          className='flex min-h-10 items-center gap-2 text-sm text-ink-soft hover:text-ink'
        >
          <IconArrowLeft /> {t('common.back')}
        </button>
        <h1 className={PAGE_TITLE}>{t('search.title')}</h1>
      </div>

      <div className='relative'>
        <IconSearch className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted' />
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={t('search.placeholder')}
          className={`${INPUT} pl-9`}
          aria-label={t('search.placeholder')}
          autoFocus
        />
      </div>

      {activePet && (
        <p className='text-xs text-ink-muted'>
          {t('food.activePet', { name: activePet.name })}
        </p>
      )}

      {!ready ? (
        <p className={EMPTY_STATE}>{t('search.hint')}</p>
      ) : total === 0 ? (
        <p className={EMPTY_STATE}>{t('search.noResults', { query: deferredQuery })}</p>
      ) : (
        <div className='space-y-4'>
          <p className='text-xs text-ink-muted'>{t('search.results', { count: total })}</p>
          {grouped.map(group => {
            const showAll = expanded[group.type]
            const visible = showAll ? group.matches : group.matches.slice(0, GROUP_LIMIT)
            const remaining = group.matches.length - visible.length
            return (
              <section key={group.type} className={`${CARD} p-4`}>
                <div className='mb-2 flex items-center justify-between gap-2'>
                  <h2 className={SECTION_TITLE}>{t(group.titleKey)}</h2>
                  <span className='font-mono text-[10px] text-ink-muted'>
                    {group.matches.length}
                  </span>
                </div>
                <ul className='divide-y divide-line/50'>
                  {visible.map(item => (
                    <li key={item.id}>
                      <button
                        type='button'
                        onClick={() => onOpenResult(group.type, item.name)}
                        className='flex w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:text-clay-700'
                      >
                        <span className='min-w-0'>
                          <span className='block truncate text-sm font-medium text-ink'>
                            {item.name}
                          </span>
                          <span className='block truncate text-[11px] text-ink-muted'>
                            {itemSubtitle(item, t)}
                          </span>
                        </span>
                        <IconCaretRight className='shrink-0 text-ink-muted' />
                      </button>
                    </li>
                  ))}
                </ul>
                {remaining > 0 && (
                  <button
                    type='button'
                    onClick={() =>
                      setExpanded(prev => ({ ...prev, [group.type]: true }))
                    }
                    className={`${BTN_SECONDARY} mt-2 min-h-9 w-full text-xs`}
                  >
                    {t('common.showMore', { count: remaining })}
                  </button>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
