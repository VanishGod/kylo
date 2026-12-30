// @ts-check
import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

const VIRTUAL_ID = 'virtual:kylo-catalogs';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

function readJson(relativePath) {
  const url = new URL(relativePath, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), 'utf8'));
}

function normalizeSpecies(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/s$/, '');
}

/**
 * Expone recuentos y sugerencias ligeras calculados en tiempo de compilación
 * para que el bundle inicial (Home, Nav) no tenga que importar los catálogos
 * completos de alimentos, salud, conducta y entretenimiento.
 */
function kyloCatalogsPlugin() {
  return {
    name: 'kylo-catalogs',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      const foods = readJson('./src/mocks/foods.json');
      const health = readJson('./src/mocks/health.json');
      const behaviors = readJson('./src/mocks/behaviors.json');
      const entertainment = readJson('./src/mocks/entertainment.json');

      /** @type {Record<string, { activities: {id:string,name:string}[], behaviors: {id:string,name:string}[] }>} */
      const suggestions = {};
      const species = [
        'perro', 'gato', 'tortuga', 'hamster', 'huron', 'ave', 'pez',
        'conejo', 'caballo', 'vaca', 'gallina',
      ];
      for (const speciesKey of species) {
        const speciesDisplay = speciesKey.charAt(0).toUpperCase() + speciesKey.slice(1);
        const matchingBehaviors = behaviors.filter(
          behavior => normalizeSpecies(behavior.species) === speciesKey
        );
        const matchingActivities = entertainment.filter(activity =>
          (activity.species ?? []).some(sp => normalizeSpecies(sp) === speciesKey)
        );
        // Selección determinista y ligera (no depende de Math.random).
        const pickBehaviors = matchingBehaviors
          .filter((_, index) => index % Math.max(1, Math.floor(matchingBehaviors.length / 6)) === 0)
          .slice(0, 6)
          .map(item => ({ id: item.id, name: item.name }));
        const pickActivities = matchingActivities
          .filter((_, index) => index % Math.max(1, Math.floor(matchingActivities.length / 6)) === 0)
          .slice(0, 6)
          .map(item => ({ id: item.id, name: item.name }));
        suggestions[speciesDisplay.toLowerCase()] = {
          activities: pickActivities,
          behaviors: pickBehaviors,
        };
      }

      const payload = {
        counts: {
          foods: foods.length,
          health: health.length,
          behaviors: behaviors.length,
          entertainment: entertainment.length,
        },
        suggestions,
      };
      return `export default ${JSON.stringify(payload)};`;
    },
  };
}

// https://astro.build/config
export default defineConfig({
  integrations: [react()],

  vite: {
    plugins: [tailwindcss(), kyloCatalogsPlugin()],
  },
});
