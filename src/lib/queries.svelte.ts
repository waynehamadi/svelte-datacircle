// Reactive helpers for components, on Svelte 5's runes: each calls the API from the browser and calls again when an argument
// given as a function changes. Call them in a component's script, where `$effect` can run.
import { getContext, setContext, untrack } from 'svelte';
import { DatacircleCache } from './cache.js';
import { DatacircleClient, type DatacircleClientOptions } from './client.js';
import type {
	DatacircleApi,
	DatacircleBest,
	DatacircleBestParams,
	DatacirclePlans,
	DatacirclePlansParams,
	DatacircleProvider,
	DatacircleProviderParams
} from './types.js';

/** A value, or a function that reads it, like `() => slug`: the helper calls again when what it reads changes. */
export type MaybeGetter<T> = T | (() => T);

export interface DatacircleQueryOptions<T> {
	/**
	 * An answer you already have for the same call, like a load function's: shown at once, and no call made for it. Give it as
	 * a function, like `() => data.best`, to read a prop: the helper reads it once, as it starts.
	 */
	initial?: MaybeGetter<T | undefined>;
	/** The client to call: the one `setDatacircleClient` gave a component above, or else the default one. */
	client?: DatacircleClient;
}

/** A call's state, read in the markup: `{#if best.data}`. */
export interface DatacircleQuery<T> {
	/** The API's answer, once it came. Kept while the same address is called again. */
	readonly data: T | undefined;
	/** The last call's error: a DatacircleError with the API's status and words for its refusals. */
	readonly error: Error | undefined;
	/** Whether the answer is still to come. */
	readonly loading: boolean;
	/** The address called, null when there is nothing to call (an empty slug). */
	readonly url: string | null;
	/** Calls the address again. */
	refetch(): Promise<void>;
}

const KEY = Symbol.for('@datacircle/svelte');
const BROWSER = typeof window !== 'undefined';
const caches = new WeakMap<DatacircleClient, DatacircleCache>();
let fallback: DatacircleClient | undefined;

function read<T>(value: MaybeGetter<T>): T {
	return typeof value === 'function' ? (value as () => T)() : value;
}

/**
 * Gives the components below this one a client of yours, like one with a proxy's `baseUrl`. Call it in a layout's script.
 */
export function setDatacircleClient(client: DatacircleClient | DatacircleClientOptions): DatacircleClient {
	const given = client instanceof DatacircleClient ? client : new DatacircleClient(client);
	setContext(KEY, given);
	return given;
}

/** The client `setDatacircleClient` gave a component above, or else the default one. Call it in a component's script. */
export function getDatacircleClient(): DatacircleClient {
	let given: DatacircleClient | undefined;
	try {
		given = getContext<DatacircleClient | undefined>(KEY);
	} catch {
		// Outside a component's script: the default client.
	}
	return given ?? (fallback ??= new DatacircleClient());
}

// In the browser, a client's calls are shared by every component of the page. On a server, where no call is made, nothing is
// kept beyond one helper, so no answer passes from one visitor's page to another's.
function cacheOf(client: DatacircleClient): DatacircleCache {
	if (!BROWSER) return new DatacircleCache(client);
	let cache = caches.get(client);
	if (!cache) caches.set(client, (cache = new DatacircleCache(client)));
	return cache;
}

function query<T>(
	address: (client: DatacircleClient) => string | null,
	options: DatacircleQueryOptions<T> = {}
): DatacircleQuery<T> {
	const client = options.client ?? getDatacircleClient();
	const cache = cacheOf(client);
	const url = $derived(address(client));
	let version = $state(0);
	untrack(() => {
		const initial = read(options.initial);
		if (url !== null && initial !== undefined) cache.seed(url, { data: initial, isLoading: false });
	});
	$effect(() => {
		const current = url;
		if (current === null) return;
		return cache.subscribe(current, () => {
			version++;
		});
	});
	const entry = $derived.by(() => {
		void version;
		return url === null ? undefined : cache.get<T>(url);
	});
	return {
		get data() {
			return entry?.data;
		},
		get error() {
			return entry?.error;
		},
		get loading() {
			return url !== null && (entry?.isLoading ?? true);
		},
		get url() {
			return url;
		},
		refetch() {
			return url === null ? Promise.resolve() : cache.load(url);
		}
	};
}

function filled(slug: string | null | undefined): boolean {
	return String(slug ?? '').trim() !== '';
}

/** Every API on Datacircle's sheet: `GET /apis`. */
export function datacircleApis(options?: DatacircleQueryOptions<DatacircleApi[]>): DatacircleQuery<DatacircleApi[]> {
	return query((client) => client.apisUrl(), options);
}

/**
 * An API's plans, best first: `GET /apis/{slug}/best`.
 * @param slug The API's slug, like "email-finder", or a function that reads it. No call while it is empty.
 */
export function datacircleBest(
	slug: MaybeGetter<string>,
	params?: MaybeGetter<DatacircleBestParams | undefined>,
	options?: DatacircleQueryOptions<DatacircleBest>
): DatacircleQuery<DatacircleBest> {
	return query((client) => {
		const value = read(slug);
		return filled(value) ? client.bestUrl(value, read(params)) : null;
	}, options);
}

/** Plans found by API, words and price: `GET /plans`. */
export function datacirclePlans(
	params?: MaybeGetter<DatacirclePlansParams | undefined>,
	options?: DatacircleQueryOptions<DatacirclePlans>
): DatacircleQuery<DatacirclePlans> {
	return query((client) => client.plansUrl(read(params)), options);
}

/**
 * One provider on every API it sells: `GET /providers/{slug}`.
 * @param slug The provider's slug, like "bright-data", or a function that reads it. No call while it is empty.
 */
export function datacircleProvider(
	slug: MaybeGetter<string>,
	params?: MaybeGetter<DatacircleProviderParams | undefined>,
	options?: DatacircleQueryOptions<DatacircleProvider>
): DatacircleQuery<DatacircleProvider> {
	return query((client) => {
		const value = read(slug);
		return filled(value) ? client.providerUrl(value, read(params)) : null;
	}, options);
}
