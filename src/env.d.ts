/// <reference types="astro/client" />

declare module 'virtual:kylo-catalogs' {
  const catalogs: {
    counts: {
      foods: number
      health: number
      behaviors: number
      entertainment: number
    }
    suggestions: Record<
      string,
      {
        activities: { id: string; name: string }[]
        behaviors: { id: string; name: string }[]
      }
    >
  }
  export default catalogs
}
