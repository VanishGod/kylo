type UserAgentData = {
  getHighEntropyValues?: (hints: string[]) => Promise<{
    architecture?: string
    bitness?: string
  }>
}

/**
 * Detecta si el dispositivo es ARM de 64 bits (arm64-v8a).
 * Solo devuelve true cuando hay evidencia clara; ante la duda se asume
 * que hay que ofrecer el APK universal, que funciona en cualquier Android.
 */
export async function isArm64Device(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false

  const uaData = (navigator as Navigator & { userAgentData?: UserAgentData }).userAgentData
  if (uaData?.getHighEntropyValues) {
    try {
      const values = await uaData.getHighEntropyValues(['architecture', 'bitness'])
      const architecture = values.architecture?.toLowerCase()
      const bitness = values.bitness ?? ''
      if (architecture) return architecture === 'arm' && bitness === '64'
    } catch {
      // Sin permisos o sin soporte: se usa el user agent como respaldo.
    }
  }

  const ua = navigator.userAgent ?? ''
  if (/arm64|aarch64|armv8/i.test(ua)) return true
  if (/armv7|armeabi|x86|i686/i.test(ua)) return false
  return false
}
