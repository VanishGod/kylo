# Kylo

> Read this in [English](README.md).

Kylo es una aplicación de escritorio y Android para cuidar de tus mascotas: perfiles, alimentación, salud, conducta y entretenimiento en un solo lugar. La interfaz está en español, con una estética cozy de papel crema y tonos cálidos, y está pensada primero para móvil.

## Funciones

- **Perfiles de mascotas**: perro, gato, tortuga, hámster, hurón, ave, pez, conejo, caballo, vaca y gallina. Puedes registrar nuevas mascotas desde la sección Mascotas sin repetir el cuestionario inicial. Desde la edición de una mascota también puedes eliminarla junto con sus comidas asociadas.
- **Comida**: catálogo de 1 843 alimentos con valores nutricionales, alertas de toxicidad y precaución por especie, evaluación de raciones y requisitos nutricionales al lado del formulario. Incluye carnes, órganos, lácteos, pescados y mariscos, cereales, legumbres, verduras, frutas, semillas, forraje, piensos, comida casera y alimento para peces. Los nombres largos se muestran completos y el historial permite desplegar los componentes de cada ración con sus gramos, proteína, grasa y calorías. Los alimentos se ordenan de más a menos recomendados para la especie y los 25 mejores llevan una etiqueta verde.
- **Salud**: biblioteca de 555 enfermedades y afecciones, con búsqueda, filtros por especie, urgencia y atención veterinaria. Incluye condiciones específicas para peces, conejos, caballos, vacas y gallinas.
- **Conducta**: 587 fichas de etología con contexto, señales observables, significado, respuesta recomendada, urgencias y fuentes. Cubre las once especies.
- **Entretenimiento**: 143 actividades de enriquecimiento y juego, con materiales, pasos, beneficios y avisos de seguridad. Incluye actividades para peces y animales de granja.
- **Temas**: sistema, claro, oscuro y Pixel Art. El tema Pixel Art aplica una paleta de consola de 8 bits, bordes duros, esquinas rectas y tipografía monoespaciada.
- **Datos locales**: todo se guarda en el equipo; la app funciona sin conexión.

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

El servidor de desarrollo se abre en `http://localhost:4321`.

Para comprobar la compilación web:

```sh
pnpm build
```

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

## Datos

Kylo funciona sin conexión y guarda los datos localmente en el almacenamiento de WebView2 de la app (`%LOCALAPPDATA%\com.kylo.pets`), dentro de los datos de aplicación del usuario en Windows. Las actualizaciones no borran esa información.

Para hacer una copia de seguridad, cierra Kylo y copia la carpeta de datos de la aplicación.

## Estructura

```text
src-tauri/            Configuración Rust y Tauri (escritorio y Android)
scripts/              Validación, ampliación de catálogos e iconos
src/components/react/ Interfaz de la aplicación
src/lib/              Almacenamiento, nutrición y desglose de comidas
src/mocks/            Catálogos de alimentos, salud, conducta, entretenimiento y fuentes
public/fonts/         Tipografías locales Nunito y Fraunces (sin conexión)
build/                Iconos generados
```

Los directorios `electron/`, `android/` y los scripts `build-desktop.ps1` / `build-installer.ps1` pertenecen a la etapa anterior con Electron y Capacitor y ya no se usan en los scripts de compilación.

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

## Créditos

Hecho con Astro, React, Tailwind CSS y Tauri. La tipografía Nunito y Fraunces se empaqueta en local. El tema Pixel Art usa una paleta de consola de 8 bits, bordes duros y tipografía monoespaciada del sistema. El icono reutiliza el gato barcino pixel-art del icono anterior sobre un fondo salvia con aro de miel, a juego con la estética de la app; el sprite pertenece a CatMegaFree.
