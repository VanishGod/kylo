use std::collections::HashMap;
#[cfg(desktop)]
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::Deserialize;
use tauri::{Manager, State};
use tauri_plugin_notification::NotificationExt;

#[cfg(desktop)]
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    WindowEvent,
};

#[cfg(desktop)]
static QUITTING: AtomicBool = AtomicBool::new(false);

/// Recordatorio pendiente enviado desde el frontend para programar avisos
/// nativos en escritorio (mientras Kylo sigue vivo en la bandeja del sistema).
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ScheduledReminder {
    id: String,
    title: String,
    body: String,
    /// Marca de tiempo en milisegundos (epoch).
    at: u64,
}

#[derive(Default)]
struct ReminderQueue {
    items: Mutex<Vec<ScheduledReminder>>,
    /// id -> marca de tiempo ya notificada (para no repetir y permitir reprogramar).
    sent: Mutex<HashMap<String, u64>>,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

/// Reemplaza la cola de recordatorios en memoria. En móvil el plugin nativo
/// de notificaciones usa AlarmManager; en escritorio este hilo los dispara.
#[tauri::command]
fn sync_reminders(state: State<'_, ReminderQueue>, reminders: Vec<ScheduledReminder>) {
    let current: HashMap<String, u64> = reminders
        .iter()
        .map(|item| (item.id.clone(), item.at))
        .collect();
    if let Ok(mut items) = state.items.lock() {
        *items = reminders;
    }
    if let Ok(mut sent) = state.sent.lock() {
        // Si un recordatorio se borra o cambia de hora, debe poder volver a sonar.
        sent.retain(|id, at| current.get(id) == Some(at));
    }
}

fn spawn_scheduler(app: tauri::AppHandle) {
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_secs(5));
        let state = app.state::<ReminderQueue>();
        let due: Vec<ScheduledReminder> = {
            let items = match state.items.lock() {
                Ok(guard) => guard.clone(),
                Err(_) => continue,
            };
            let mut sent = match state.sent.lock() {
                Ok(guard) => guard,
                Err(_) => continue,
            };
            let now = now_ms();
            let mut due = Vec::new();
            for item in items {
                if item.at <= now && sent.get(&item.id) != Some(&item.at) {
                    sent.insert(item.id.clone(), item.at);
                    due.push(item);
                }
            }
            due
        };

        for item in due {
            let _ = app
                .notification()
                .builder()
                .title(&item.title)
                .body(&item.body)
                .show();
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .manage(ReminderQueue::default())
        .invoke_handler(tauri::generate_handler![sync_reminders])
        .setup(|app| {
            spawn_scheduler(app.handle().clone());

            #[cfg(desktop)]
            {
                let show_item = MenuItem::with_id(app, "show", "Abrir Kylo", true, None::<&str>)?;
                let quit_item = MenuItem::with_id(app, "quit", "Salir", true, None::<&str>)?;
                let menu = Menu::with_items(app, &[&show_item, &quit_item])?;

                let mut tray = TrayIconBuilder::new()
                    .menu(&menu)
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => {
                            QUITTING.store(true, Ordering::SeqCst);
                            app.exit(0);
                        }
                        _ => {}
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click {
                            button: MouseButton::Left,
                            button_state: MouseButtonState::Up,
                            ..
                        } = event
                        {
                            let app = tray.app_handle();
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    });

                if let Some(icon) = app.default_window_icon() {
                    tray = tray.icon(icon.clone());
                }
                tray.build(app)?;
            }

            Ok(())
        });

    // En escritorio, cerrar la ventana la oculta en la bandeja para que los
    // recordatorios sigan llegando con la app "cerrada". Salir desde la
    // bandeja sí termina el proceso.
    #[cfg(desktop)]
    let builder = builder.on_window_event(|window, event| {
        if let WindowEvent::CloseRequested { api, .. } = event {
            if !QUITTING.load(Ordering::SeqCst) {
                api.prevent_close();
                let _ = window.hide();
            }
        }
    });

    builder
        .run(tauri::generate_context!())
        .expect("error while running Kylo");
}
