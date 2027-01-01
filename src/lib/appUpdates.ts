import { isTauriRuntime } from './notificationService'
import { isArm64Device } from './deviceArch'

const REPO = 'VanishGod/kylo'
const RELEASES_API = `https://api.github.com/repos/${REPO}/releases/latest`
const SEEN_ASSETS_KEY = 'kylo_seen_release_assets_v1'

/** Versión empaquetada actualmente (debe coincidir con package.json y Cargo.toml). */
export const APP_VERSION = '1.0.0'

type ReleaseAsset = {
  name?: string
  size?: number
  updated_at?: string
  browser_download_url?: string
}

type ReleaseInfo = {
  tag_name?: string
  html_url?: string
  draft?: boolean
  prerelease?: boolean
  assets?: ReleaseAsset[]
}

export type AvailableUpdate = {
  /** URL de descarga del asset adecuado para esta plataforma. */
  url: string
  /** Etiqueta de la release publicada. */
  version: string
  /** Firma de la release para recordar que ya se mostró. */
  signature: string
}

function releaseSignature(release: ReleaseInfo): string {
  const assets = [...(release.assets ?? [])]
    .map(asset => `${asset.name ?? ''}:${asset.size ?? 0}:${asset.updated_at ?? ''}`)
    .sort()
    .join('|')
  return `${release.tag_name ?? APP_VERSION}#${assets}`
}

async function pickDownloadUrl(release: ReleaseInfo): Promise<string> {
  const assets = release.assets ?? []
  const isAndroid =
    typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  let asset
  if (isAndroid) {
    const apks = assets.filter(item => /\.apk$/i.test(item.name ?? ''))
    const arm64 = apks.find(item => /arm64|aarch64/i.test(item.name ?? ''))
    const universal = apks.find(item => /universal/i.test(item.name ?? ''))
    asset = (await isArm64Device())
      ? arm64 ?? universal ?? apks[0]
      : universal ?? arm64 ?? apks[0]
  } else {
    asset = assets.find(item => /setup.*\.exe$|\.exe$/i.test(item.name ?? ''))
  }
  if (asset?.browser_download_url) return asset.browser_download_url
  return release.html_url || `https://github.com/${REPO}/releases/latest`
}

/** Guarda la firma vista para no repetir el mismo aviso. */
export function markUpdateSeen(signature: string): void {
  try {
    localStorage.setItem(SEEN_ASSETS_KEY, signature)
  } catch {
    // Sin almacenamiento disponible: se volverá a comprobar en la próxima apertura.
  }
}

/**
 * Comprueba si los assets de la última release del repositorio cambiaron
 * desde la última comprobación. Solo se ejecuta dentro de Tauri (escritorio y APK).
 */
export async function checkForAssetUpdates(): Promise<AvailableUpdate | null> {
  if (!isTauriRuntime()) return null
  try {
    const response = await fetch(RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    })
    if (!response.ok) return null
    const release = (await response.json()) as ReleaseInfo
    if (!release || release.draft || release.prerelease) return null

    const signature = releaseSignature(release)
    const remoteTag = release.tag_name ?? `v${APP_VERSION}`
    let stored: string | null = null
    try {
      stored = localStorage.getItem(SEEN_ASSETS_KEY)
    } catch {
      stored = null
    }

    if (!stored) {
      // Primera comprobación: si la release publicada es más nueva que la app, avisar.
      if (remoteTag !== `v${APP_VERSION}`) {
        return { url: await pickDownloadUrl(release), version: remoteTag, signature }
      }
      markUpdateSeen(signature)
      return null
    }

    if (stored === signature) return null
    return { url: await pickDownloadUrl(release), version: remoteTag, signature }
  } catch {
    return null
  }
}
