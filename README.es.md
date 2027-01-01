# Kylo

> Read this in [English](README.md).

Kylo es una aplicación de escritorio y Android para cuidar de tus mascotas: perfiles, alimentación, salud, conducta y entretenimiento en un solo lugar. La interfaz está en español, con una estética cozy de papel crema y tonos cálidos, y está pensada primero para móvil.

## Funciones

- **Perfiles de mascotas**: perro, gato, tortuga, hámster, hurón, ave, pez, conejo, caballo, vaca y gallina. Puedes registrar nuevas mascotas desde la sección Mascotas sin repetir el cuestionario inicial. Cada perfil guarda fecha de nacimiento (la edad se calcula sola), peso con gráfica y condición corporal (BCS 1-9), nivel de actividad, esterilización, contactos del veterinario/urgencias, alergias, medicación y microchip. Incluye ración diaria estimada (RER × DER), línea de tiempo, diario de notas, episodios de salud, informe para el veterinario y ficha de cuidado para compartir o copiar. Desde la edición de una mascota también puedes eliminarla junto con sus registros asociados.
- **Comida**: catálogo de 1 843 alimentos con valores nutricionales, alertas de toxicidad y precaución por especie, evaluación de raciones y requisitos nutricionales al lado del formulario. Incluye carnes, órganos, lácteos, pescados y mariscos, cereales, legumbres, verduras, frutas, semillas, forraje, piensos, comida casera y alimento para peces. Permite añadir alimentos personalizados con los datos de su etiqueta, guardar raciones habituales, repetir comidas del historial y muestra el objetivo por comida. Los nombres largos se muestran completos y el historial permite desplegar los componentes de cada ración con sus gramos, proteína, grasa y calorías. Los alimentos se ordenan de más a menos recomendados para la especie y los 25 mejores llevan una etiqueta verde.
- **Salud**: biblioteca de 555 enfermedades y afecciones, con búsqueda, filtros por especie, urgencia, categoría y atención veterinaria, modo orientador por síntomas, registro de episodios por mascota activa y listados paginados con «Ver más» (la búsqueda recorre siempre todo el catálogo). Incluye condiciones específicas para peces, conejos, caballos, vacas y gallinas.
- **Conducta**: 587 fichas de etología con contexto, señales observables, significado, respuesta recomendada, urgencias, fuentes y enlaces a actividades de la especie. Cubre las once especies.
- **Entretenimiento**: 143 actividades de enriquecimiento y juego, con materiales, pasos, beneficios, avisos de seguridad, registro de actividades hechas y listados paginados. Incluye actividades para peces y animales de granja.
- **Recordatorios**: vacunas, desparasitación, medicación, revisiones y comidas con avisos de vencido/hoy y acceso desde Inicio y la barra de navegación. Usa el plugin oficial `tauri-plugin-notification`: en Android programa las notificaciones con AlarmManager (aunque la app esté cerrada); en escritorio, al cerrar la ventana Kylo queda en la bandeja del sistema y un planificador nativo en Rust los dispara; «Salir» desde la bandeja cierra el proceso. En web usa Web Notification mientras la pestaña está abierta.
- **Búsqueda global y mascota activa**: busca a la vez en alimentos, salud, conducta y entretenimiento y abre la sección filtrada. La mascota activa pre-filtra las secciones por su especie y personaliza las sugerencias diarias de Inicio.
- **Datos locales y copias**: todo se guarda en el equipo y la app funciona sin conexión. Puedes exportar/importar JSON, exportar comidas a CSV y restaurar la copia automática anterior.
- **Temas**: sistema, claro y oscuro. 
- **Idiomas**: la interfaz admite 20 idiomas; Ajustes muestra la cobertura real de traducción de cada uno. Los catálogos de datos (alimentos, salud, conducta y entretenimiento) se mantienen en español como idioma fuente.
- **Actualizaciones**: en escritorio y Android la app consulta la última release de GitHub y muestra un aviso para descargar la nueva versión cuando cambian los assets del repositorio.
- **Instalable en móvil**: la versión web incluye `manifest.webmanifest`, iconos 192/512 y `apple-touch-icon` para añadirla a la pantalla de inicio en iPhone y Android.

## Requisitos

- Node.js 22 o superior
- pnpm
- Rust (rustup) y las herramientas de compilación de Visual Studio con el componente C/C++ en Windows
- WebView2 (incluido en Windows 11 y en Windows 10 actualizado)
- Para Android: Android Studio o Android SDK Platform 37, Build Tools 37, JDK 17+ y Android NDK r29 (la CLI de Tauri usa 29.0.13846066; también funciona 29.0.14206865 configurando `NDK_HOME`)

## Desarrollo

```sh
pnpm install
pnpm dev
```

El servidor de desarrollo se abre en `http://localhost:4321`. La app está en `/` y la landing de presentación en `/landing`.

Para comprobar la compilación web:

```sh
pnpm build
pnpm start   # sirve dist/ en 0.0.0.0:$PORT (Render y otros hostings Node)
```

En Render, `pnpm dev` detecta el entorno de hosting y sirve `dist/` automáticamente en lugar de arrancar el servidor de desarrollo.

## Aplicación de escritorio (Tauri)

La aplicación de escritorio usa Tauri 2 (Rust + WebView2) y se configura en `src-tauri/tauri.conf.json`.

```sh
pnpm desktop:dev      # abre la app en modo desarrollo
pnpm desktop:build    # compila el ejecutable y el instalador NSIS
pnpm desktop:installer # igual que desktop:build, forzando el paquete NSIS
```

Los artefactos quedan en `src-tauri/target/release/`:

- `kylo.exe`: ejecutable de escritorio.
- `bundle/nsis/Kylo_1.0.0_x64-setup.exe`: instalador para Windows (instala en `%LOCALAPPDATA%\Kylo`).

Los instaladores finales de escritorio y Android se reúnen en `release/` (`Kylo_1.0.0_x64-setup.exe`, `Kylo_1.0.0_universal.apk` y `Kylo_1.0.0_arm64.apk`). En GitHub Releases se publican el instalador de Windows y ambos APK de Android; la landing y el aviso de actualización de la app ofrecen arm64 en dispositivos compatibles y usan el APK universal en caso contrario.

## Aplicación Android (Tauri)

Antes de compilar por primera vez, define las variables de entorno de Android (`JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME`) y genera el proyecto Android:

```sh
pnpm android:init
pnpm android:build
```

El APK universal se genera en `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`. La firma de release usa la clave local `build/kylo-release.jks` mediante `src-tauri/gen/android/keystore.properties` (clave autofirmada para instalación directa; conserva ambos archivos para futuras actualizaciones). Para probar en un emulador o dispositivo conectado:

```sh
pnpm android:dev
```

Si cambias el identificador de la app o el nombre del paquete, borra `src-tauri/gen/android` y vuelve a ejecutar `pnpm android:init`.

Las dependencias `tauri-plugin-notification` y `tauri-plugin-opener` se resuelven desde `src-tauri/vendor/` mediante `[patch.crates-io]`: sus `build.rs` escriben archivos dentro de su propio paquete y fallan cuando la caché de Cargo es de solo lectura.

## Datos

Kylo funciona sin conexión y guarda los datos localmente en el almacenamiento de WebView2 de la app (`%LOCALAPPDATA%\com.kylo.pets`), dentro de los datos de aplicación del usuario en Windows. Las actualizaciones no borran esa información. En escritorio, cerrar la ventana (X) oculta Kylo en la bandeja del sistema para no perder los recordatorios programados; usa «Salir» en el menú de la bandeja para terminar el proceso.

Para hacer una copia de seguridad, cierra Kylo y copia la carpeta de datos de la aplicación.

## Estructura

```text
src-tauri/            Configuración Rust y Tauri (escritorio y Android)
scripts/              Validación, ampliación de catálogos e iconos
src/pages/            Rutas web: app (`/`) y landing (`/landing`)
src/components/react/ Interfaz de la aplicación
src/lib/              Almacenamiento, nutrición y desglose de comidas
src/mocks/            Catálogos de alimentos, salud, conducta, entretenimiento y fuentes
public/fonts/         Tipografías locales Nunito y Fraunces (sin conexión)
build/                Iconos generados
release/              Instalador de Windows y APK universal de Android
```

## Validación de datos

Antes de compilar, comprueba que los catálogos mantienen el esquema:

```sh
node scripts/validate-data.mjs
```

Los catálogos se pueden ampliar de forma reproducible con:

```sh
node scripts/expand-foods.mjs
node scripts/expand-health-behaviors.mjs
```

Pruebas unitarias de nutrición, recomendación y almacenamiento:

```sh
pnpm test
```

Las vistas con catálogos grandes se cargan de forma diferida y los recuentos de Inicio/Nav se generan en tiempo de compilación, de modo que el bundle inicial no incluye los JSON completos.

## Créditos

Hecho con Astro, React, Tailwind CSS y Tauri. La tipografía Nunito y Fraunces se empaqueta en local. El icono reutiliza el gato barcino pixel-art del icono anterior sobre un fondo salvia con aro de miel, a juego con la estética de la app; el sprite pertenece a CatMegaFree.
