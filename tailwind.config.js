/** Design tokens live in app/globals.css as space-separated RGB channels so Tailwind opacity
 *  modifiers keep working. The legacy `slate`, `white` and accent names are remapped to the light
 *  theme, so older staff pages follow the same system without being rewritten. */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
const scale = (name, steps) => Object.fromEntries(steps.map((s) => [s, v(`${name}-${s}`)]));

module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
      },
      colors: {
        white: v('ink'),
        slate: scale('slate', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
        brand: scale('brand', [300, 400, 500, 600]),
        cyan: scale('brand', [300, 400, 500, 600]),
        teal: scale('brand', [300, 400, 500, 600]),
        emerald: scale('ok', [300, 400, 500, 600]),
        green: scale('ok', [300, 400, 500, 600]),
        amber: scale('warn', [300, 400, 500, 600]),
        yellow: scale('warn', [300, 400, 500, 600]),
        orange: scale('warn', [300, 400, 500, 600]),
        red: scale('bad', [300, 400, 500, 600]),
        rose: scale('bad', [300, 400, 500, 600]),
        purple: scale('pred', [300, 400, 500, 600]),
        violet: scale('pred', [300, 400, 500, 600]),
        indigo: scale('pred', [300, 400, 500, 600]),
        // Provenance classes: the one colour system that must mean the same thing everywhere.
        observed: v('c-observed'), estimated: v('c-estimated'),
        calculated: v('c-calculated'), predicted: v('c-predicted'),
        surface: v('surface'), page: v('page'),
      },
    },
  },
  plugins: [],
};
