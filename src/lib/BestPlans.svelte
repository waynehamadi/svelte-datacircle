<!-- An API's best plans, called from the browser with `datacircleBest`, shown as `BestPlansTable`. A refusal shows the API's words. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import BestPlansTable from './BestPlansTable.svelte';
	import { datacircleBest } from './queries.svelte.js';
	import type { DatacircleBest } from './types.js';

	interface Props {
		/** The API's slug, like "email-finder". */
		api: string;
		/** How many plans to show, 1 to 50: 5 when left out. */
		limit?: number;
		/** An answer you already have for the same API and limit, like a load function's: shown at once, no call made. */
		initial?: DatacircleBest;
		/** The table's caption: "Best <API> plans" when left out, none when null. */
		caption?: string | Snippet | null;
		/** A class of yours, beside `datacircle-best`. */
		class?: string;
		/** What shows while the call is under way: "Loading…" when left out. */
		fallback?: Snippet;
	}

	let { api, limit = 5, initial, caption, class: className, fallback }: Props = $props();

	const best = datacircleBest(
		() => api,
		() => ({ limit }),
		{ initial: () => initial }
	);
</script>

{#if best.data}
	<BestPlansTable best={best.data} {caption} class={className} />
{:else if best.error}
	<p class="datacircle-error" role="alert">{best.error.message}</p>
{:else if fallback}
	{@render fallback()}
{:else}
	<p class="datacircle-loading" aria-busy="true">Loading…</p>
{/if}
