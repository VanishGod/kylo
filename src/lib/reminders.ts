import type { Reminder } from './storage'

const NOTIFIED_KEY = 'kylo_reminders_notified'

export type ReminderStatus = 'overdue' | 'today' | 'upcoming' | 'done'

export function reminderStatus(reminder: Reminder, now: Date = new Date()): ReminderStatus {
  if (reminder.done) return 'done'
  const due = new Date(reminder.date)
  if (Number.isNaN(due.getTime())) return 'upcoming'
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const endToday = new Date(startToday.getTime() + 24 * 60 * 60 * 1000)
  if (due < startToday) return 'overdue'
  if (due < endToday) return 'today'
  return 'upcoming'
}

export function dueReminders(reminders: Reminder[], now: Date = new Date()): Reminder[] {
  return reminders
    .filter(r => !r.done)
    .map(reminder => ({ reminder, status: reminderStatus(reminder, now) }))
    .filter(item => item.status === 'overdue' || item.status === 'today')
    .sort((a, b) => a.reminder.date.localeCompare(b.reminder.date))
    .map(item => item.reminder)
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false
  try {
    if (Notification.permission === 'granted') return true
    const result = await Notification.requestPermission()
    return result === 'granted'
  } catch {
    return false
  }
}

/**
 * Lanza una notificación del sistema (si hay permiso) para cada recordatorio
 * vencido o de hoy, una sola vez al día por recordatorio. Pensado para
 * ejecutarse al abrir la app y mientras permanece abierta.
 */
export function notifyDueReminders(reminders: Reminder[]): number {
  if (!notificationsSupported() || Notification.permission !== 'granted') return 0
  const due = dueReminders(reminders)
  if (due.length === 0) return 0
  let notified: Record<string, string> = {}
  try {
    notified = JSON.parse(localStorage.getItem(NOTIFIED_KEY) ?? '{}') as Record<string, string>
  } catch {
    notified = {}
  }
  const today = new Date().toDateString()
  let sent = 0
  for (const reminder of due) {
    if (notified[reminder.id] === today) continue
    try {
      new Notification(`Kylo · ${reminder.title}`, {
        body:
          reminderStatus(reminder) === 'overdue'
            ? 'Recordatorio pendiente desde hace días.'
            : 'Toca hoy. Ábrelo en Kylo para marcarlo como hecho.',
        tag: `kylo-reminder-${reminder.id}`,
      })
      notified[reminder.id] = today
      sent++
    } catch {
      // El navegador puede bloquear la notificación; la app sigue funcionando.
    }
  }
  try {
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(notified))
  } catch {
    // ignore
  }
  return sent
}

export function formatReminderDate(iso: string, locale: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  } catch {
    return date.toLocaleString()
  }
}
