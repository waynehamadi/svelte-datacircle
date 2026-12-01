import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

// Two runs: a server's (Node, components rendered by svelte/server) and a browser's (happy-dom, components mounted).
export default defineConfig({
	plugins: [svelte()],
	test: {
		testTimeout: 15_000,
		projects: [
			{
				extends: true,
				test: { name: 'server', environment: 'node', include: ['test/**/*.server.test.ts', 'test/live.test.ts'] }
			},
			{
				extends: true,
				resolve: { conditions: ['browser'] },
				test: { name: 'browser', environment: 'happy-dom', include: ['test/**/*.svelte.test.ts'] }
			}
		]
	}
});
