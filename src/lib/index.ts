// @datacircle/svelte: Svelte 5 components and functions on Datacircle's open API, https://api.datacircle.dev/v1, no key.
// The client alone, with nothing of Svelte, is @datacircle/svelte/client.
export { DatacircleClient, DatacircleError } from './client.js';
export type { DatacircleClientOptions, DatacircleRequestOptions } from './client.js';
export { BASE_URL, HOME, VERSION } from './constants.js';
export { formatPerThousand } from './format.js';
export {
	datacircleApis,
	datacircleBest,
	datacirclePlans,
	datacircleProvider,
	getDatacircleClient,
	setDatacircleClient
} from './queries.svelte.js';
export type { DatacircleQuery, DatacircleQueryOptions, MaybeGetter } from './queries.svelte.js';
export { default as BestPlans } from './BestPlans.svelte';
export { default as BestPlansTable } from './BestPlansTable.svelte';
export { default as DatacircleCredit } from './DatacircleCredit.svelte';
export type * from './types.js';
