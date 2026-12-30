import {
  notificationsSupported,
  notifyDueReminders,
  requestNotificationPermission,
} from './reminders'
import type { Reminder } from './storage'

type TauriWindow = Window & { __TAURI_INTERNALS__?: unknown }

/** True cuando la app corre dentro de Tauri (escritorio o Android/iOS). */
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in (window as TauriWindow)
}

function isMobileTauri(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

/** Entero positivo estable de 31 bits para el id de notificación nativo. */
function reminderNumericId(id: string): number {
  let hash = 0
  for (let index = 0; index < id.length; index++) {
    hash = (hash * 31 + id.charCodeAt(index)) | 0
  }
  return (Math.abs(hash) % 2147483647) || 1
}

function notificationPayload(reminder: Reminder) {
  const at = new Date(reminder.date)
  return {
    at,
    title: `Kylo · ${reminder.title}`,
    body: reminder.notes?.trim() || 'Recordatorio de Kylo',
  }
}

function pendingFutureReminders(reminders: Reminder[]): Reminder[] {
  const threshold = Date.now() + 5000
  return reminders
    .filter(reminder => !reminder.done && new Date(reminder.date).getTime() > threshold)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 64)
}

export function remindersAvailable(): boolean {
  return isTauriRuntime() || notificationsSupported()
}

/** Solicita permiso de notificaciones (Tauri nativo o Web Notification). */
export async function requestRemindersPermission(): Promise<boolean> {
  if (isTauriRuntime()) {
    try {
      const plugin = await import('@tauri-apps/plugin-notification')
      let granted = await plugin.isPermissionGranted()
      if (!granted) {
        granted = (await plugin.requestPermission()) === 'granted'
      }
      return granted
    } catch {
      return false
    }
  }
  if (!notificationsSupported()) return false
  return requestNotificationPermission()
}

/**
 * Sincroniza los recordatorios con el sistema:
 * - Android/iOS (Tauri): programa notificaciones con AlarmManager mediante el
 *   plugin oficial, incluso si la app está cerrada.
 * - Escritorio (Tauri): envía la cola a Rust; el hilo nativo las dispara
 *   aunque la ventana esté cerrada en la bandeja del sistema.
 * - Web: usa Web Notification API mientras la pestaña está abierta.
 */
export async function syncReminderNotifications(reminders: Reminder[]): Promise<void> {
  if (typeof window === 'undefined') return

  if (!isTauriRuntime()) {
    notifyDueReminders(reminders)
    return
  }

  const pending = pendingFutureReminders(reminders)

  try {
    const plugin = await import('@tauri-apps/plugin-notification')
    if (!(await plugin.isPermissionGranted())) return

    if (isMobileTauri()) {
      await plugin.cancelAll().catch(() => undefined)
      for (const reminder of pending) {
        const payload = notificationPayload(reminder)
        if (payload.at.getTime() <= Date.now() + 1000) continue
        plugin.sendNotification({
          id: reminderNumericId(reminder.id),
          title: payload.title,
          body: payload.body,
          schedule: plugin.Schedule.at(payload.at, false, true),
          extra: { reminderId: reminder.id },
        })
      }
    } else {
      const { invoke } = await import('@tauri-apps/api/core')
      await invoke('sync_reminders', {
        reminders: pending.map(reminder => {
          const payload = notificationPayload(reminder)
          return {
            id: reminder.id,
            title: payload.title,
            body: payload.body,
            at: payload.at.getTime(),
          }
        }),
      })
    }
  } catch (error) {
    console.warn('[Kylo] No se pudieron programar los recordatorios nativos:', error)
  }
}
