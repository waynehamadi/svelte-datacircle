<!-- An API's best plans as a table, from an answer you have, like a load function's. It calls nothing: a server renders it. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import DatacircleCredit from './DatacircleCredit.svelte';
	import { formatPerThousand } from './format.js';
	import type { DatacircleBest } from './types.js';

	interface Props {
		/** The answer of `best()` or `datacircleBest`. */
		best: DatacircleBest;
		/** The table's caption: "Best <API> plans" when left out, none when null. */
		caption?: string | Snippet | null;
		/** A class of yours, beside `datacircle-best`. */
		class?: string;
	}

	let { best, caption, class: className }: Props = $props();
</script>

<figure class={className ? `datacircle-best ${className}` : 'datacircle-best'}>
	<table>
		{#if caption !== null}
			<caption
				>{#if typeof caption === 'function'}{@render caption()}{:else}{caption ?? `Best ${best.api} plans`}{/if}</caption
			>
		{/if}
		<thead>
			<tr>
				<th scope="col">Rank</th>
				<th scope="col">Provider</th>
				<th scope="col">Plan</th>
				<th scope="col">Score /100</th>
				<th scope="col">$ per 1,000</th>
			</tr>
		</thead>
		<tbody>
			{#each best.plans as plan}
				<tr>
					<td>{plan.rank ?? '–'}</td>
					<td>{plan.provider}</td>
					<td>{#if plan.page}<a href={plan.page}>{plan.plan}</a>{:else}{plan.plan}{/if}</td>
					<td>{plan.score ?? '–'}</td>
					<td>{formatPerThousand(plan.perThousand)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<figcaption>
		<DatacircleCredit href={best.bestPage} />
	</figcaption>
</figure>
