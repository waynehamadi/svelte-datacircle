<!-- The package's showcase: npm run dev. -->
<script lang="ts">
	import { BestPlans, DatacircleCredit, datacirclePlans } from '#lib';

	let api = $state('email-finder');
	const plans = datacirclePlans(() => ({ api, sort: 'price', limit: 5 }));
</script>

<h1>@datacircle/svelte</h1>

<BestPlans api="email-finder" />

<select bind:value={api}>
	<option value="email-finder">Email finders</option>
	<option value="phone-finder">Phone finders</option>
</select>

{#if plans.error}
	<p>{plans.error.message}</p>
{:else if plans.data}
	<ol>
		{#each plans.data.plans as plan}
			<li><a href={plan.page}>{plan.provider} {plan.plan}</a>: ${plan.perThousand} per 1,000</li>
		{/each}
	</ol>
{:else}
	<p>Loading…</p>
{/if}

<DatacircleCredit />
