/**
 * Clases compartidas para no repetir la misma cadena de Tailwind en varios
 * componentes. Mantener aquí solo patrones que se usan en 2+ sitios.
 *
 * Nota móvil: los inputs usan `text-base` (16 px) para evitar el zoom
 * automático de iOS al enfocar un campo.
 *
 * Estética: papel crema, tinta cálida, arcilla como acento principal y salvia
 * para los estados positivos. Sin sombras de neón ni bordes brillantes.
 */

export const PAGE = 'p-4 sm:p-5 md:p-6 max-w-4xl mx-auto space-y-5 md:space-y-6'
export const PAGE_NARROW = 'p-4 sm:p-5 md:p-6 max-w-3xl mx-auto space-y-5 md:space-y-6'
export const PAGE_HEADER = 'flex items-center justify-between gap-3'
export const PAGE_TITLE = 'font-serif text-2xl md:text-3xl font-semibold tracking-tight text-ink'

export const CARD =
  'rounded-[18px] border border-line bg-card shadow-[0_10px_30px_rgba(90,64,45,0.05)]'
export const CARD_SOFT = 'rounded-[18px] border border-line/80 bg-card-soft'
export const CARD_HOVER =
  'rounded-[18px] border border-line bg-card shadow-[0_10px_30px_rgba(90,64,45,0.05)] transition-all hover:-translate-y-0.5 hover:border-clay-300 hover:shadow-[0_16px_38px_rgba(90,64,45,0.1)]'

export const INPUT =
  'w-full min-h-11 rounded-[12px] border border-line-strong bg-card px-3 py-2 text-base text-ink placeholder-ink-muted outline-none transition-colors focus:border-clay-400 focus:ring-2 focus:ring-clay-200'

export const LABEL = 'mb-1 block text-xs font-semibold text-ink-muted'
export const SECTION_TITLE =
  'text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted'

export const CHIP_BASE =
  'shrink-0 inline-flex min-h-9 items-center justify-center rounded-full px-3 py-1.5 text-xs font-semibold border transition-all touch-manipulation'
export const CHIP_ACTIVE = 'border-clay-300 bg-clay-100 text-clay-700 shadow-[0_2px_0_rgba(185,111,82,0.12)]'
export const CHIP_IDLE =
  'border-line bg-card/70 text-ink-soft hover:border-clay-300 hover:text-ink'
export const SCROLL_X = 'flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1'

export const BTN_PRIMARY =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-clay-500 bg-clay-500 px-5 text-sm font-semibold text-cream-50 shadow-[0_6px_16px_rgba(185,111,82,0.22)] transition-all hover:bg-clay-600 hover:border-clay-600 active:translate-y-px touch-manipulation'
export const BTN_SECONDARY =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-card px-4 text-sm font-medium text-ink-soft transition-all hover:border-clay-300 hover:text-ink active:translate-y-px touch-manipulation'
export const BTN_GHOST =
  'inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-ink-soft transition-all hover:bg-paper-deep hover:text-ink touch-manipulation'

export const EMPTY_STATE = 'py-10 text-center text-sm text-ink-muted'

export const ANIMAL_AVATAR =
  'rounded-full border border-line bg-paper-deep text-ink-soft flex items-center justify-center'

/** Tarjeta con cabecera serif para las secciones nuevas. */
export const CARD_HEADING = 'font-serif text-lg font-semibold text-ink'
