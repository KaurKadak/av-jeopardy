import { readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const videos = readdirSync(new URL('./public/media/videos/', import.meta.url))
  .filter(name => /^[\w -]+\.(mp4|webm)$/i.test(name))
  .sort((a, b) => a.localeCompare(b));

export default defineConfig({
  base: './',
  plugins: [svelte()],
  define: { __EVENT_VIDEOS__: JSON.stringify(videos) },
});
