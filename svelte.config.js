import adapter from '@sveltejs/adapter-node';
import { execSync } from 'node:child_process';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  // Consult https://kit.svelte.dev/docs/integrations#preprocessors
  // for more information about preprocessors
  preprocess: [vitePreprocess()],

  kit: {
    adapter: adapter(),
    csp: {
      mode: 'auto',
      directives: {
        'script-src': ['self', 'https://analytics.polyflowbuilder.io']
      }
    },
    version: {
      name: execSync('git rev-parse --short HEAD').toString().trim()
    },
    alias: {
      $test: './tests',
      $src: './src'
    }
  }
};

export default config;
