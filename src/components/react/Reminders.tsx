import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  newId,
  type AppData,
  type Reminder,
  type ReminderKind,
} from '../../lib/storage'
import { formatReminderDate, reminderStatus } from '../../lib/reminders'
import {
  remindersAvailable,
  requestRemindersPermission,
  syncReminderNotifications,
} from '../../lib/notificationService'
import { usePreferences } from './Preferences'
import { IconArrowLeft, IconClock, IconPlus, IconTrash } from './icons'
import {
  PAGE,
  PAGE_HEADER,
  PAGE_TITLE,
  CARD,
  CARD_SOFT,
  INPUT,
  LABEL,
  SECTION_TITLE,
  BTN_PRIMARY,
  BTN_SECONDARY,
  EMPTY_STATE,
} from '../../lib/ui'

type RemindersProps = {
  data: AppData
  update: (updater: (prev: AppData) => AppData) => void
  activePetId: string | null
  onBack: () => void
}

const KINDS: ReminderKind[] = [
  'vaccine',
  'deworming',
  'medication',
  'checkup',
  'meal',
  'other',
]

const KIND_LABEL_KEY: Record<ReminderKind, `reminders.kind.${ReminderKind}`> = {
  vaccine: 'reminders.kind.vaccine',
  deworming: 'reminders.kind.deworming',
  medication: 'reminders.kind.medication',
  checkup: 'reminders.kind.checkup',
  meal: 'reminders.kind.meal',
  other: 'reminders.kind.other',
}

function defaultDateTime(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(9, 0, 0, 0)
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16)
}

export const Reminders = ({ data, update, activePetId, onBack }: RemindersProps) => {
  const { t, locale } = usePreferences()
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<ReminderKind>('vaccine')
  const [petId, setPetId] = useState(activePetId ?? '')
  const [date, setDate] = useState(defaultDateTime())
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all')
  const [notificationMessage, setNotificationMessage] = useState<string | null>(null)

  const petName = useMemo(
    () => new Map(data.pets.map(pet => [pet.id, pet.name])),
    [data.pets]
  )

  const reminders = useMemo(() => {
    return data.reminders
      .filter(reminder => {
        if (filter === 'pending') return !reminder.done
        if (filter === 'done') return reminder.done
        return true
      })
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [data.reminders, filter])

  const pendingCount = data.reminders.filter(reminder => !reminder.done).length
  const doneCount = data.reminders.length - pendingCount

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setError(t('reminders.noTitleError'))
      return
    }
    const parsed = new Date(date)
    if (Number.isNaN(parsed.getTime())) {
      setError(t('reminders.dateError'))
      return
    }
    const reminder: Reminder = {
      id: newId(),
      petId: petId || undefined,
      title: title.trim(),
      kind,
      date: parsed.toISOString(),
      notes: notes.trim() || undefined,
    }
    update(prev => ({ ...prev, reminders: [...prev.reminders, reminder] }))
    setTitle('')
    setNotes('')
    setKind('vaccine')
    setDate(defaultDateTime())
    setError(null)
    setSaved(true)
  }

  const toggleDone = (id: string) => {
    update(prev => ({
      ...prev,
      reminders: prev.reminders.map(reminder =>
        reminder.id === id ? { ...reminder, done: !reminder.done } : reminder
      ),
    }))
  }

  const deleteReminder = (id: string) => {
    update(prev => ({ ...prev, reminders: prev.reminders.filter(item => item.id !== id) }))
  }

  const enableNotifications = async () => {
    if (!remindersAvailable()) {
      setNotificationMessage(t('reminders.notificationsUnsupported'))
      return
    }
    const granted = await requestRemindersPermission()
    if (granted) {
      await syncReminderNotifications(data.reminders)
      setNotificationMessage(t('reminders.notificationsOn'))
    } else {
      setNotificationMessage(t('reminders.notificationsUnsupported'))
    }
  }

  const statusStyle: Record<string, string> = {
    overdue: 'border-rose-300 bg-rose-100 text-rose-600',
    today: 'border-honey-300 bg-honey-100 text-honey-600',
    upcoming: 'border-line bg-card text-ink-soft',
    done: 'border-sage-300 bg-sage-100 text-sage-700',
  }

  return (
    <div className={PAGE}>
      <div className={PAGE_HEADER}>
        <button
          onClick={onBack}
          className='flex min-h-10 items-center gap-2 text-sm text-ink-soft hover:text-ink'
        >
          <IconArrowLeft /> {t('common.back')}
        </button>
        <h1 className={PAGE_TITLE}>{t('reminders.title')}</h1>
      </div>

      <p className='text-sm text-ink-soft'>{t('reminders.subtitle')}</p>

      <div className='flex flex-wrap items-center gap-2'>
        <button
          type='button'
          onClick={enableNotifications}
          className={`${BTN_SECONDARY} px-3 text-xs`}
        >
          {t('reminders.enableNotifications')}
        </button>
        {notificationMessage && (
          <span className='text-xs text-ink-muted'>{notificationMessage}</span>
        )}
      </div>

      <section className={`${CARD} space-y-3 p-4 md:p-5`}>
        <h2 className={`${SECTION_TITLE} flex items-center gap-2`}>
          <IconClock /> {t('reminders.add')}
        </h2>
        <form onSubmit={handleSubmit} className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <div className='sm:col-span-2'>
            <label className={LABEL} htmlFor='reminder-title'>{t('reminders.titleLabel')}</label>
            <input
              id='reminder-title'
              value={title}
              onChange={e => {
                setTitle(e.target.value)
                setSaved(false)
              }}
              placeholder={t('reminders.titlePlaceholder')}
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor='reminder-kind'>{t('reminders.kind')}</label>
            <select
              id='reminder-kind'
              value={kind}
              onChange={e => setKind(e.target.value as ReminderKind)}
              className={INPUT}
            >
              {KINDS.map(item => (
                <option key={item} value={item}>
                  {t(KIND_LABEL_KEY[item])}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL} htmlFor='reminder-pet'>{t('reminders.petOptional')}</label>
            <select
              id='reminder-pet'
              value={petId}
              onChange={e => setPetId(e.target.value)}
              className={INPUT}
            >
              <option value=''>{t('reminders.general')}</option>
              {data.pets.map(pet => (
                <option key={pet.id} value={pet.id}>
                  {pet.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL} htmlFor='reminder-date'>{t('reminders.date')}</label>
            <input
              id='reminder-date'
              type='datetime-local'
              value={date}
              onChange={e => setDate(e.target.value)}
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor='reminder-notes'>{t('reminders.notes')}</label>
            <input
              id='reminder-notes'
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className={INPUT}
            />
          </div>
          {error && (
            <p className='rounded-[10px] border border-rose-300 bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-600 sm:col-span-2'>
              {error}
            </p>
          )}
          <div className='flex flex-wrap items-center gap-2 sm:col-span-2'>
            <button type='submit' className={`${BTN_PRIMARY} px-4 text-sm`}>
              <IconPlus /> {t('reminders.save')}
            </button>
            {saved && <p className='text-xs font-medium text-sage-600'>{t('reminders.saved')}</p>}
          </div>
        </form>
      </section>

      <div className='flex flex-wrap gap-1.5'>
        {(
          [
            ['all', `${t('reminders.all')} (${data.reminders.length})`],
            ['pending', `${t('reminders.next')} (${pendingCount})`],
            ['done', `${t('reminders.completed')} (${doneCount})`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type='button'
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
            className={`inline-flex min-h-9 items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
              filter === value
                ? 'border-clay-300 bg-clay-100 text-clay-700'
                : 'border-line bg-card/70 text-ink-soft hover:border-clay-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {reminders.length === 0 ? (
        <section className={`${CARD_SOFT} p-4`}>
          <p className={EMPTY_STATE}>{t('reminders.empty')}</p>
        </section>
      ) : (
        <ul className='space-y-2'>
          {reminders.map(reminder => {
            const status = reminderStatus(reminder)
            const statusKey =
              status === 'overdue'
                ? 'reminders.overdue'
                : status === 'today'
                  ? 'reminders.today'
                  : status === 'done'
                    ? 'reminders.done'
                    : 'reminders.upcoming'
            return (
              <li
                key={reminder.id}
                className={`rounded-[14px] border p-3.5 ${
                  reminder.done
                    ? 'border-line/50 bg-card-soft/40 opacity-80'
                    : 'border-line bg-card'
                }`}
              >
                <div className='flex flex-wrap items-start justify-between gap-3'>
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <h2 className={`text-sm font-semibold text-ink ${reminder.done ? 'line-through' : ''}`}>
                        {reminder.title}
                      </h2>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusStyle[status]}`}>
                        {t(statusKey)}
                      </span>
                    </div>
                    <p className='mt-1 text-xs text-ink-muted'>
                      {formatReminderDate(reminder.date, locale)} · {t(KIND_LABEL_KEY[reminder.kind])}
                      {reminder.petId && petName.get(reminder.petId)
                        ? ` · ${petName.get(reminder.petId)}`
                        : ''}
                    </p>
                    {reminder.notes && (
                      <p className='mt-1 text-xs text-ink-soft'>{reminder.notes}</p>
                    )}
                  </div>
                  <div className='flex shrink-0 items-center gap-1.5'>
                    <button
                      type='button'
                      onClick={() => toggleDone(reminder.id)}
                      className={`${BTN_SECONDARY} min-h-9 px-3 text-xs`}
                    >
                      {reminder.done ? t('reminders.markPending') : t('reminders.markDone')}
                    </button>
                    <button
                      type='button'
                      onClick={() => deleteReminder(reminder.id)}
                      aria-label={t('common.delete')}
                      className='rounded-full p-1.5 text-ink-muted transition-colors hover:text-rose-500'
                    >
                      <IconTrash />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
