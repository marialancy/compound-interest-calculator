import { defineConfig, type Plugin } from 'vitest/config';

const BASE = '/compound-interest-calculator/';

/** Preload the fonts the first screen needs so text doesn't flash in a fallback face. */
function preloadFonts(): Plugin {
  const critical = /(fraunces-latin-wght|inter-latin-wght|caveat-latin-500|jetbrains-mono-latin-400)-normal.*\.woff2$/;
  return {
    name: 'preload-critical-fonts',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        if (!ctx.bundle) return [];
        return Object.keys(ctx.bundle)
          .filter((file) => critical.test(file))
          .map((file) => ({
            tag: 'link',
            injectTo: 'head' as const,
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: `${BASE}${file}` },
          }));
      },
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [preloadFonts()],
  build: { target: 'es2022' },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
