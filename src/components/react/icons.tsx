import {
  House as PhosphorHouse,
  BowlFood as PhosphorFood,
  Gear as PhosphorGear,
  ArrowLeft as PhosphorArrowLeft,
  Heart as PhosphorHeart,
  Leaf as PhosphorLeaf,
  Star as PhosphorStar,
  Sun as PhosphorSun,
  Desktop as PhosphorDesktop,
  PawPrint as PhosphorPawPrint,
  Heartbeat as PhosphorHeartbeat,
  Check as PhosphorCheck,
  Warning as PhosphorWarning,
  MagnifyingGlass as PhosphorMagnifyingGlass,
  CaretDown as PhosphorCaretDown,
  CaretRight as PhosphorCaretRight,
  Info as PhosphorInfo,
  GameController as PhosphorGameController,
  PuzzlePiece as PhosphorPuzzlePiece,
  PersonSimpleRun as PhosphorRun,
  UsersThree as PhosphorUsers,
  MoonStars as PhosphorMoon,
  Footprints as PhosphorFootprints,
  PaintBrush as PhosphorBrush,
  Shuffle as PhosphorShuffle,
  Clock as PhosphorClock,
  ShieldCheck as PhosphorShield,
  X as PhosphorX,
  FirstAidKit as PhosphorFirstAid,
  MapTrifold as PhosphorMap,
  Brain as PhosphorBrain,
  Plus as PhosphorPlus,
  ChatCircleDots as PhosphorChat,
  PaperPlaneRight as PhosphorSend,
  Trash as PhosphorTrash,
} from '@phosphor-icons/react'
import type { SVGProps } from 'react'
import { ANIMAL_AVATAR } from '../../lib/ui'
import { normalizeSpecies } from '../../lib/storage'

// ============================================================
// Iconos de UI con @phosphor-icons/react
// ============================================================

export const IconHome = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorHouse size={20} weight="duotone" {...props} />
)

export const IconHeart = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorHeart size={16} weight="duotone" {...props} />
)

export const IconSparkles = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorStar size={16} weight="duotone" {...props} />
)

/** Huella de pata para la sección Mascotas. */
export const IconPaw = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorPawPrint size={20} weight="duotone" {...props} />
)

export const IconFood = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorFood size={20} weight="duotone" {...props} />
)

export const IconLeaf = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorLeaf size={16} weight="duotone" {...props} />
)

export const IconArrowLeft = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorArrowLeft size={18} weight="duotone" {...props} />
)

export const IconSettings = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorGear size={20} weight="duotone" {...props} />
)

/** Iconos del selector de tema claro / oscuro / sistema. */
export const IconSun = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorSun size={18} weight="duotone" {...props} />
)

export const IconDesktop = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorDesktop size={18} weight="duotone" {...props} />
)

/** Latido para la sección Salud. */
export const IconHealth = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorHeartbeat size={20} weight="duotone" {...props} />
)

export const IconCheck = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorCheck size={14} weight="bold" {...props} />
)

export const IconWarning = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorWarning size={14} weight="fill" {...props} />
)

export const IconSearch = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorMagnifyingGlass size={16} weight="duotone" {...props} />
)

export const IconCaretDown = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorCaretDown size={16} weight="bold" {...props} />
)

export const IconInfo = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorInfo size={16} weight="duotone" {...props} />
)

export const IconGame = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorGameController size={20} weight="duotone" {...props} />
)

export const IconPuzzle = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorPuzzlePiece size={20} weight="duotone" {...props} />
)

export const IconRun = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorRun size={20} weight="duotone" {...props} />
)

export const IconUsers = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorUsers size={20} weight="duotone" {...props} />
)

export const IconMoon = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorMoon size={20} weight="duotone" {...props} />
)

export const IconNose = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorFootprints size={20} weight="duotone" {...props} />
)

export const IconBrush = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorBrush size={20} weight="duotone" {...props} />
)

export const IconShuffle = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorShuffle size={18} weight="duotone" {...props} />
)

export const IconClock = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorClock size={14} weight="duotone" {...props} />
)

export const IconShield = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorShield size={16} weight="duotone" {...props} />
)

export const IconClose = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorX size={18} weight="bold" {...props} />
)

export const IconCare = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorFirstAid size={20} weight="duotone" {...props} />
)

export const IconCaretRight = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorCaretRight size={14} weight="bold" {...props} />
)

/** Mapa de conducta: la sección de etología. */
export const IconMap = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorMap size={20} weight="duotone" {...props} />
)

/** Cerebro para explicar el porqué de una conducta. */
export const IconBrain = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorBrain size={18} weight="duotone" {...props} />
)

/** Añadir una mascota o un registro nuevo. */
export const IconPlus = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorPlus size={18} weight="bold" {...props} />
)

/** Conversación con Kylo. */
export const IconChat = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorChat size={20} weight="duotone" {...props} />
)

/** Enviar un mensaje en el chat. */
export const IconSend = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorSend size={18} weight="fill" {...props} />
)

/** Borrar la conversación guardada. */
export const IconTrash = (props: SVGProps<SVGSVGElement>) => (
  <PhosphorTrash size={16} weight="duotone" {...props} />
)

// ============================================================
// Avatares de animales: SVGs originales de trazo al estilo
// "The Noun Project" (iconos de línea sobre rejilla 32x32).
// Se usan en Inicio, Mascotas y Perfil en lugar de emojis.
// ============================================================

type AnimalIconProps = SVGProps<SVGSVGElement>

const baseSvgProps = {
  viewBox: '0 0 32 32',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

/** Perro: cabeza frontal con orejas caídas. */
export const IconDog = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M16 7.5c-4.4 0-8 3.6-8 8v3c0 4 3.6 7 8 7s8-3 8-7v-3c0-4.4-3.6-8-8-8z" />
    <path d="M8.2 10.5c-1.9.3-3.7 2.2-3.4 4.6.3 2.2 2.1 3.7 4.1 3.5" />
    <path d="M23.8 10.5c1.9.3 3.7 2.2 3.4 4.6-.3 2.2-2.1 3.7-4.1 3.5" />
    <path d="M16 18.6c-1.9 0-3.4 1.2-3.4 2.9v1.4h6.8v-1.4c0-1.7-1.5-2.9-3.4-2.9z" />
    <path d="M12.4 14.9h.01M19.6 14.9h.01" strokeWidth={2.6} />
    <path d="M14.4 18.9h3.2" />
  </svg>
)

/** Gato: cabeza con orejas puntiagudas y bigotes. */
export const IconCat = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M16 24.5c-4.9 0-8.8-3.9-8.8-8.8S11.1 7 16 7s8.8 3.9 8.8 8.8-3.9 8.7-8.8 8.7z" />
    <path d="M9.6 8.6L6.2 3.8l5 2.2" />
    <path d="M22.4 8.6l3.4-4.8-5 2.2" />
    <path d="M12.3 14.9h.01M19.7 14.9h.01" strokeWidth={2.6} />
    <path d="M15.2 18.2l.8 1.2.8-1.2" />
    <path d="M5.4 17.2h4.2M4.8 20.2h3.6M26.6 17.2h-4.2M27.2 20.2h-3.6" />
  </svg>
)

/** Tortuga: caparazón abombado con cabeza y patas. */
export const IconTurtle = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M8 19.5c0-7 3.4-11 8-11s8 4 8 11c0 4.4-3.6 6.5-8 6.5s-8-2.1-8-6.5z" />
    <path d="M16 8.5v12M11 13.5c3.3 1.7 6.7 1.7 10 0" />
    <path d="M8 19.5c-2.9 0-4.4 1.6-4.4 3.4 0 1.4 1 2.3 2.3 2.3" />
    <path d="M6.1 20.1h.01" strokeWidth={2.4} />
    <path d="M9.5 24.5c0 1.8 1.2 3 2.5 3s2.5-1.2 2.5-3" />
    <path d="M17.5 24.5c0 1.8 1.2 3 2.5 3s2.5-1.2 2.5-3" />
    <path d="M22.5 19.3l3.7-1.4" />
  </svg>
)

/** Hurón: cuerpo alargado, oreja pequeña y cola tupida. */
export const IconFerret = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M10.5 15.5c0-4.3 2.9-8.2 7.3-9.2 5-1.1 9 1.5 9.6 6.1" strokeWidth={5} />
    <path d="M27.4 12.4c.9 2.6.7 5.1-.9 6.8-1.3 1.4-3.2 1.5-4.4.4" strokeWidth={5} />
    <path d="M10.8 15.6c-2.2 0-4 1.8-4 4 0 2 1.4 3.5 3.4 3.5 1.7 0 3-1.2 3.2-2.9" />
    <path d="M8.2 11.5l-1.8-2.6 2.7.5" />
    <path d="M7.6 16.6h.01" strokeWidth={2.6} />
    <path d="M13.5 17.5l-.9 3.8M17.5 18l.9 3.8" strokeWidth={2.4} />
  </svg>
)

/** Ave: pájaro de perfil con ala y pico. */
export const IconBird = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M6.5 15.5c0-6.3 4.5-10.3 10.5-10.3 5.5 0 9.5 3.8 9.5 8.7 0 3.1-2 5.6-5 6.1" />
    <path d="M7 15.2L3.4 12.6M6.4 17l-2.9 1.8" />
    <path d="M26.6 15.2l3.6-1.1-2 2.7" />
    <path d="M21.6 11.9h.01" strokeWidth={2.6} />
    <path d="M11.4 14.4c3.5-2.6 7.6-2.6 10.1 0-2.8 3.3-7.3 3.3-10.1 0z" />
    <path d="M13.4 21.6l-.5 4.6M16.6 21.6l.5 4.6" />
    <path d="M10.6 26.4h3.4M15.8 26.4h2" />
  </svg>
)

/** Hamster: cuerpo redondo con orejas y abazones. */
export const IconHamster = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M16 24.5c-4.9 0-8.8-3.9-8.8-8.8S11.1 7 16 7s8.8 3.9 8.8 8.8-3.9 8.7-8.8 8.7z" />
    <path d="M11.9 7.6 A2.7 2.7 0 0 0 9.5 10.3 A2.7 2.7 0 0 0 11.5 12.9" />
    <path d="M20.1 7.6 A2.7 2.7 0 0 1 22.5 10.3 A2.7 2.7 0 0 1 20.5 12.9" />
    <path d="M13 13.6h.01M19 13.6h.01" strokeWidth={2.6} />
    <path d="M15.3 16.4l.7 1.1.7-1.1" />
    <path d="M10.6 17.9a2.2 2.2 0 0 0 2.4 1" />
    <path d="M21.4 17.9a2.2 2.2 0 0 1-2.4 1" />
    <path d="M13.4 23.9c0 .8-.7 1.4-1.5 1.4M18.6 23.9c0 .8.7 1.4 1.5 1.4" />
  </svg>
)

/** Pez: cuerpo ovalado con cola, aleta dorsal y burbujas. */
export const IconFish = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M8 16c2.5-4.6 6.4-7.1 10.8-7.1 4.2 0 7.2 3.1 7.2 7.1s-3 7.1-7.2 7.1C14.4 23.1 10.5 20.6 8 16z" />
    <path d="M8 16c-1.5-1.9-3.2-3.2-5.2-4.1.3 2.8.3 5.4 0 8.2 2-.9 3.7-2.2 5.2-4.1z" />
    <path d="M16.2 8.9c1.2-1.6 2.7-2.7 4.4-3.3-.1 1.9-.6 3.5-1.5 4.8" />
    <path d="M17 11.9c1.4 2.5 1.4 5.7 0 8.2" />
    <path d="M21.4 14.9h.01" strokeWidth={2.6} />
    <path d="M25.2 6.2h.01M28 4.4h.01" strokeWidth={2.2} />
  </svg>
)

/** Conejo: cabeza redonda con orejas largas y hocico suave. */
export const IconRabbit = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M16 25.2c-4.4 0-7.6-3.2-7.6-7.3 0-4.4 3.2-7.8 7.6-7.8s7.6 3.4 7.6 7.8c0 4.1-3.2 7.3-7.6 7.3z" />
    <path d="M11.5 10.5C9.8 6.5 10.2 3.3 12 2.7c2-.6 3.6 1.6 3.9 5.2" />
    <path d="M20.5 10.5c1.7-4 1.3-7.2-.5-7.8-2-.6-3.6 1.6-3.9 5.2" />
    <path d="M13.2 17.4h.01M18.8 17.4h.01" strokeWidth={2.6} />
    <path d="M15.3 19.6l.7 1 .7-1" />
    <path d="M11.9 20.7a2 2 0 0 0 2.2.9M20.1 20.7a2 2 0 0 1-2.2.9" />
  </svg>
)

/** Caballo: cabeza frontal, orejas y melena a los lados. */
export const IconHorse = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M16 27c-3.2 0-5.5-2.5-5.5-6.5V13c0-2 .7-3.6 2-4.7l1.2-4 2.3 3.1 2.3-3.1 1.2 4c1.3 1.1 2 2.7 2 4.7v7.5c0 4-2.3 6.5-5.5 6.5z" />
    <path d="M12.2 9.5L10.3 3.8l4.2 3.7M19.8 9.5l1.9-5.7-4.2 3.7" />
    <path d="M10.4 12.5C8.7 13.4 8 15 8 17v3.5c0 1.9 1 3.6 2.7 4.4M21.6 12.5c1.7.9 2.4 2.5 2.4 4.5v3.5c0 1.9-1 3.6-2.7 4.4" />
    <path d="M12.9 15.1h.01M19.1 15.1h.01" strokeWidth={2.6} />
    <path d="M13.7 22.1h.01M18.3 22.1h.01" strokeWidth={2.4} />
    <path d="M13 24.3c1.8 1 4.2 1 6 0" />
  </svg>
)

/** Vaca: cabeza con cuernos, orejas y hocico amplio. */
export const IconCow = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <path d="M9 11c0-2.2 1.8-4 4-4h6c2.2 0 4 1.8 4 4v6.5c0 4.7-3.1 8-7 8s-7-3.3-7-8z" />
    <path d="M9.4 9.2C7.7 7.8 6.2 7 4.5 7.2c.3 2.3 1.7 4 4.1 4.6M22.6 9.2c1.7-1.4 3.2-2.2 4.9-2-.3 2.3-1.7 4-4.1 4.6" />
    <path d="M8.8 12.2C6.6 12.6 5 14 4.2 16c2.2.7 4.3.1 5.8-1.6M23.2 12.2c2.2.4 3.8 1.8 4.6 3.8-2.2.7-4.3.1-5.8-1.6" />
    <path d="M12.3 14.1h.01M19.7 14.1h.01" strokeWidth={2.6} />
    <path d="M12.2 19.6h7.6v2.8c0 1.8-1.7 3.1-3.8 3.1s-3.8-1.3-3.8-3.1z" />
    <path d="M14.1 21.6h.01M17.9 21.6h.01" strokeWidth={2.2} />
  </svg>
)

/** Gallina: cuerpo redondo, cresta, pico y patas. */
export const IconChicken = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <ellipse cx="13.4" cy="18.6" rx="7.4" ry="6.6" />
    <path d="M7.2 15.4C4.7 13.1 3 10.8 2.4 8.2c3.1.4 5.5 2.1 7.2 4.8M8.6 13.8c-1.9-2.6-2.7-4.8-2.5-6.9 2.1.7 3.8 2.3 5.1 4.5" />
    <path d="M10.2 17.2c2.6-1.6 5.3-1.5 7.6.2-2.3 2.2-5 2.6-7.6.9z" />
    <circle cx="21.3" cy="10.1" r="3.2" />
    <path d="M19.1 7.3c-.4-1.4-.1-2.6.8-3.4.5.7.8 1.4.9 2.2.4-1 1.2-1.7 2.2-2 .3 1 .1 2-.4 2.8" />
    <path d="M24.4 10.1l3.2 1-3.2 1.2z" />
    <path d="M22.9 12.8c.4 1.2.2 2.2-.5 2.9" />
    <path d="M21.5 9.5h.01" strokeWidth={2.6} />
    <path d="M12.4 24.9v3.5M16.2 24.9v3.5M10.8 28.4h3.2M14.6 28.4h3.2" />
  </svg>
)

/** Huella de pata (fallback para especies desconocidas). */
export const IconPawPrint = (props: AnimalIconProps) => (
  <svg {...baseSvgProps} {...props}>
    <ellipse cx="16" cy="20.5" rx="4.6" ry="4" />
    <path d="M16 17.2c1.3 1.1 1.3 3.6 0 4.7-1.3-1.1-1.3-3.6 0-4.7z" />
    <ellipse cx="8" cy="12.5" rx="2.2" ry="2.9" transform="rotate(-18 8 12.5)" />
    <ellipse cx="12.8" cy="8.6" rx="2.2" ry="2.9" transform="rotate(-6 12.8 8.6)" />
    <ellipse cx="19.2" cy="8.6" rx="2.2" ry="2.9" transform="rotate(6 19.2 8.6)" />
    <ellipse cx="24" cy="12.5" rx="2.2" ry="2.9" transform="rotate(18 24 12.5)" />
  </svg>
)

// Mapa de especies a iconos
export const getAnimalIcon = (species: string) => {
  const s = normalizeSpecies(species)
  if (s.includes('perro') || s.includes('dog')) return IconDog
  if (s.includes('gato') || s.includes('cat')) return IconCat
  if (s.includes('tortuga') || s.includes('turtle')) return IconTurtle
  if (s.includes('huron') || s.includes('ferret')) return IconFerret
  if (s.includes('hamster')) return IconHamster
  if (s.includes('ave') || s.includes('bird') || s.includes('pajaro')) return IconBird
  if (s.includes('pez') || s.includes('fish')) return IconFish
  if (s.includes('conejo') || s.includes('rabbit')) return IconRabbit
  if (s.includes('caballo') || s.includes('horse')) return IconHorse
  if (s.includes('vaca') || s.includes('cow') || s.includes('bovino')) return IconCow
  if (s.includes('gallina') || s.includes('chicken') || s.includes('pollo') || s.includes('hen')) return IconChicken
  return IconPawPrint
}

type AnimalAvatarProps = {
  species: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const AVATAR_SIZES = {
  sm: { box: 'w-12 h-12', icon: 'w-6 h-6' },
  md: { box: 'w-14 h-14', icon: 'w-9 h-9' },
  lg: { box: 'w-24 h-24', icon: 'w-12 h-12' },
} as const

/** Avatar circular reutilizable con el icono SVG de la especie. */
export const AnimalAvatar = ({ species, size = 'md', className = '' }: AnimalAvatarProps) => {
  const AnimalIcon = getAnimalIcon(species)
  const dims = AVATAR_SIZES[size]
  return (
    <div className={`${ANIMAL_AVATAR} ${dims.box} ${className}`} aria-hidden='true'>
      <AnimalIcon className={dims.icon} />
    </div>
  )
}
