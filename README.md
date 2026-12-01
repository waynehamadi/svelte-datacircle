# Datacircle for Svelte

Find the best GTM APIs. We benchmark all the GTM APIs and we put the results on our website.

Our website: https://datacircle.dev

This package gives your Svelte app four functions, a client and three components. The three components are `BestPlans`, `BestPlansTable` and `DatacircleCredit`. They call Datacircle's open API, https://api.datacircle.dev/v1. You need no key and no account.

| Function | What you get | Call |
| --- | --- | --- |
| `datacircleApis()` | Every GTM API on Datacircle, with the API's slug, number of plans, number of providers and best plan | `GET /apis` |
| `datacircleBest(slug, { limit })` | One API's plans, sorted by score out of 100, best first. Each plan comes with a rank | `GET /apis/{slug}/best` |
| `datacirclePlans({ api, query, sort, limit, offset })` | Search plans by API, provider name or plan name. You can sort them by score, provider or price | `GET /plans` |
| `datacircleProvider(slug, { plans })` | The APIs a provider sells, and the provider's rank and plans on each API | `GET /providers/{slug}` |

## Install

```bash
npm install @datacircle/svelte
```

The package works with Svelte 5. The package runs in SvelteKit 2, in SvelteKit 3, or in a Svelte app without SvelteKit.

## Show the best plans

`BestPlans` shows an API's best plans as a table:

```svelte
<script>
	import { BestPlans } from '@datacircle/svelte';
</script>

<BestPlans api="email-finder" limit={5} />
```

The table shows each plan's rank, provider, name, score and price for 1,000 results. Each plan name links to the plan's page on datacircle.dev. A credit line under the table links to the page of the API's best plans. `BestPlans` calls the Datacircle API from the browser.

## Load the data in SvelteKit

`DatacircleClient` has four methods, one for each API call. Use the client in a load function:

```ts
// src/routes/+page.ts
import { DatacircleClient } from '@datacircle/svelte';

export async function load({ fetch }) {
	const datacircle = new DatacircleClient({ fetch });
	return { best: await datacircle.best('email-finder', { limit: 5 }) };
}
```

```svelte
<!-- src/routes/+page.svelte -->
<script>
	import { BestPlansTable } from '@datacircle/svelte';

	let { data } = $props();
</script>

<BestPlansTable best={data.best} />
```

Give the client the `fetch` of the load function. The server puts the API's answers in the page. The browser makes no second call. The client works in `+page.server.ts`, `+server.ts` and other server code too.

The client's methods are `apis()`, `best(slug, { limit })`, `plans({ api, query, sort, limit, offset })` and `provider(slug, { plans })`. Each method takes the options of `fetch`, like `signal`, as a final argument.

`BestPlansTable` and `DatacircleCredit` make no API call. The server can render both. Outside Svelte, in a Node script, import the client from `@datacircle/svelte/client`.

## Use the functions

```svelte
<script>
	import { datacirclePlans } from '@datacircle/svelte';

	let api = $state('email-finder');
	const plans = datacirclePlans(() => ({ api, sort: 'price', limit: 5 }));
</script>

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
```

Each function returns `data`, `error`, `loading` and `refetch()`. Call the functions in a component's script.

- **datacircleApis()** lists every API on our sheet, with the best plan for each.
- **datacircleBest(slug, { limit })** gives one API's plans, best first. Set `slug` to an API's slug, like `email-finder`. Set `limit` from 1 to 50 plans. Leave `limit` out and you get 10.
- **datacirclePlans({ api, query, sort, limit, offset })** searches every plan. Set `api` to an API's slug or name. Set `query` to words that must all be in the provider name or the plan name, like `bright data`. Sort by `score`, `provider` or `price`. Set `limit` from 1 to 50. Leave `limit` out and you get 10. Set `offset` to the number of plans to skip.
- **datacircleProvider(slug, { plans })** gives one provider, like `bright-data`, with the provider's rank on each API. Set `plans` to `all` for every plan on each API. Set `plans` to `best` for the best plan alone. Set `plans` to `none` for no plans.

Pass a slug or the parameters as a function, like `() => slug`. Change `slug` and the function calls the API again. The functions make no call for an empty slug.

Components that ask for the same call share one call. The page keeps the answer in memory until the page closes. Ask again from another component and the answer shows at once. `refetch()` calls the API again. A call stops when no component waits for the answer any more.

The functions call the API from the browser. On the server, the functions make no call and `loading` stays true. Set `initial` to a function, like `() => data.best`. The page then shows the load function's answer at once:

```svelte
<script>
	import { BestPlans, datacircleBest } from '@datacircle/svelte';

	let { data } = $props();
	const best = datacircleBest('email-finder', { limit: 5 }, { initial: () => data.best });
</script>

<p>First: {best.data?.plans[0]?.provider}</p>
<BestPlans api="email-finder" limit={5} initial={data.best} />
```

With `initial`, `datacircleBest` and `BestPlans` make no new call.

## Credit

The API's data is under the CC BY 4.0 license. `<DatacircleCredit />` gives the credit: a link to https://datacircle.dev that says "Data from Datacircle". Set `href` to the data's source page, like `best.bestPage`. To change the link text, put your words between the tags.

## Types

Each answer from the API has a TypeScript type. You can import the types:

```ts
import type { DatacircleApi, DatacirclePlan, DatacircleProvider } from '@datacircle/svelte';
```

Each plan comes with `provider`, `plan`, `rank`, `score` and `perThousand`, the price of 1,000 results in dollars. Plans hold `pay`, the price of the plan, and `currency`, the currency of `pay`. The `page` field holds the link to the plan's page on datacircle.dev. The `pricingPage` and `docs` fields link the provider's pages. Read what each key means at https://datacircle.dev/fields.

## Errors

On a refused call, the function's `error` is a `DatacircleError`. `error.status` holds the status, like 404. `error.message` holds the API's words, like `no API has the slug nope`. The client's methods throw the same error. On a failed connection to the API, `error.status` is 0.

## Network

Each call is one HTTPS GET request to https://api.datacircle.dev/v1. The request holds only the call's parameters, and no key. The API takes up to 60 calls a minute from one IP address. After a 429, the client waits for the delay in the API's answer. The client waits 30 seconds at most. Then the client calls again once. A call fails after 30 seconds without an answer. The package stores nothing outside the page's memory.

To call the API through a proxy, call `setDatacircleClient({ baseUrl: 'https://your-proxy.example/v1' })` in a layout's script. The components and functions under that layout use this client. To use a client of yours in one function, pass the client as the `client` option.

## Links

- Datacircle: https://datacircle.dev
- The API: https://datacircle.dev/api
- The API's spec: https://api.datacircle.dev/v1/openapi.json
- What each key means: https://datacircle.dev/fields

MIT license.
