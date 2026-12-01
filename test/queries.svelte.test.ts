// The helpers and components in a browser (happy-dom), against a stand-in of the API.
import { flushSync, mount, unmount } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	BestPlansTable,
	DatacircleClient,
	datacircleApis,
	datacircleBest,
	datacirclePlans,
	datacircleProvider,
	getDatacircleClient,
	type DatacircleBest,
	type DatacirclePlans
} from '../src/lib/index.js';import BestPlansUnder from './components/BestPlansUnder.svelte';
import Context from './components/Context.svelte';
import Probe from './components/Probe.svelte';
import best from './fixtures/best-email-finder.json';
import { standIn, type StandIn } from './standin.js';

let api: StandIn;
let client: DatacircleClient;
const problems: string[] = [];
const mounted: Record<string, any>[] = [];
const { error: consoleError, warn: consoleWarn } = console;

beforeAll(async () => {
	api = await standIn();
	console.error = (...args: unknown[]) => {
		problems.push(args.map(String).join(' '));
		consoleError(...args);
	};
	console.warn = (...args: unknown[]) => {
		problems.push(args.map(String).join(' '));
		consoleWarn(...args);
	};
});
afterAll(async () => {
	console.error = consoleError;
	console.warn = consoleWarn;
	await api.close();
});
beforeEach(() => {
	api.seen.length = 0;
	api.delay = 0;
	problems.length = 0;
	// Each test its own client, so its own calls.
	client = new DatacircleClient({ baseUrl: api.base });
});
afterEach(() => {
	for (const component of mounted.splice(0)) unmount(component);
	document.body.innerHTML = '';
	expect(problems).toEqual([]);
});

function show(component: any, props: Record<string, unknown>) {
	const target = document.createElement('div');
	document.body.append(target);
	const instance = mount(component, { target, props });
	mounted.push(instance);
	flushSync();
	return { target, instance, text: () => target.textContent };
}

const paths = () => api.seen.map((s) => s.path);
const firstOf = (data: DatacircleBest) => `${data.api}: ${data.plans[0].provider}`;
const plansOf = (data: DatacirclePlans) => `${data.plans[0].api}: ${data.total}`;

describe('the helpers', () => {
	it("give an API's best plans after one call", async () => {
		const { text } = show(Probe, { make: () => datacircleBest('email-finder', { limit: 3 }, { client }), show: firstOf });
		expect(text()).toBe('loading ');
		await vi.waitFor(() => expect(text()).toBe('Employee email: GetProspect'));
		expect(paths()).toEqual(['/apis/email-finder/best?limit=3']);
	});

	it('share one call between components', async () => {
		const a = show(Probe, { make: () => datacircleBest('email-finder', undefined, { client }), show: firstOf });
		const b = show(Probe, { make: () => datacircleBest('email-finder', undefined, { client }), show: firstOf });
		await vi.waitFor(() => expect(b.text()).toBe('Employee email: GetProspect'));
		expect(a.text()).toBe('Employee email: GetProspect');
		expect(paths()).toEqual(['/apis/email-finder/best']);
	});

	it('call again when what a function reads changes, and keep each answer', async () => {
		const state = $state({ api: 'email-finder' });
		const { text } = show(Probe, {
			make: () => datacirclePlans(() => ({ api: state.api, sort: 'price', limit: 5 }), { client }),
			show: plansOf
		});
		await vi.waitFor(() => expect(text()).toMatch(/^Employee email: /));
		state.api = 'phone-finder';
		flushSync();
		await vi.waitFor(() => expect(paths()).toHaveLength(2));
		state.api = 'email-finder';
		flushSync();
		await vi.waitFor(() => expect(text()).toMatch(/^Employee email: /));
		await new Promise((resolve) => setTimeout(resolve, 100));
		expect(paths()).toEqual([
			'/plans?api=email-finder&sort=price&limit=5',
			'/plans?api=phone-finder&sort=price&limit=5'
		]);
	});

	it('cancel a call no component waits for any more', async () => {
		api.delay = 500;
		const state = $state({ slug: 'email-finder' });
		const { text } = show(Probe, { make: () => datacircleBest(() => state.slug, undefined, { client }), show: firstOf });
		await vi.waitFor(() => expect(api.seen).toHaveLength(1));
		state.slug = 'phone-finder';
		flushSync();
		await vi.waitFor(() => expect(text()).toBe('Employee phone: MillionPhones'), { timeout: 3000 });
		expect(api.seen[0].closed).toBe(true);
		expect(paths()).toEqual(['/apis/email-finder/best', '/apis/phone-finder/best']);
	});

	it('call nothing while a slug is empty', async () => {
		const state = $state({ slug: '' });
		const { text, instance } = show(Probe, {
			make: () => datacircleProvider(() => state.slug, { plans: 'none' }, { client }),
			show: (data) => `${data.provider} on ${data.apis.length}`
		});
		expect(text()).toBe('');
		expect(instance.query.url).toBe(null);
		expect(instance.query.loading).toBe(false);
		state.slug = 'bright-data';
		flushSync();
		await vi.waitFor(() => expect(text()).toMatch(/^Bright Data on \d+$/));
		expect(paths()).toEqual(['/providers/bright-data?plans=none']);
	});

	it('show an answer you have at once, and call nothing for it', async () => {
		const { text } = show(Probe, {
			make: () => datacircleBest('email-finder', undefined, { client, initial: best as unknown as DatacircleBest }),
			show: firstOf
		});
		expect(text()).toBe('Employee email: GetProspect');
		await new Promise((resolve) => setTimeout(resolve, 100));
		expect(paths()).toEqual([]);
	});

	it('read an initial answer given as a function once', async () => {
		let reads = 0;
		const { text } = show(Probe, {
			make: () =>
				datacircleBest('email-finder', undefined, {
					client,
					initial: () => {
						reads++;
						return best as unknown as DatacircleBest;
					}
				}),
			show: firstOf
		});
		expect(text()).toBe('Employee email: GetProspect');
		await new Promise((resolve) => setTimeout(resolve, 100));
		expect([reads, paths()]).toEqual([1, []]);
	});

	it("give the API's refusal, and call again on refetch", async () => {
		const { text, instance } = show(Probe, {
			make: () => datacircleBest('nope', undefined, { client }),
			show: firstOf
		});
		await vi.waitFor(() => expect(text()).toBe('error 404 no API has the slug nope'));
		await instance.query.refetch();
		flushSync();
		expect(text()).toBe('error 404 no API has the slug nope');
		expect(paths()).toEqual(['/apis/nope/best', '/apis/nope/best']);
	});

	it('list every API', async () => {
		const { text } = show(Probe, {
			make: () => datacircleApis({ client }),
			show: (data) => `${data.length} APIs, first ${data[0].slug}`
		});
		await vi.waitFor(() => expect(text()).toBe('4 APIs, first linkedin-profile'));
	});

	it('call through the client a layout above gave', async () => {
		const { text, instance } = show(Context, {
			baseUrl: api.base,
			make: () => datacircleBest('email-finder'),
			show: firstOf
		});
		await vi.waitFor(() => expect(text()).toBe('Employee email: GetProspect'));
		expect(instance.client.baseUrl).toBe(api.base);
		expect(paths()).toEqual(['/apis/email-finder/best']);
	});

	it('give the default client outside a component', () => {
		expect(getDatacircleClient().baseUrl).toBe('https://api.datacircle.dev/v1');
		expect(getDatacircleClient()).toBe(getDatacircleClient());
	});
});

describe('the components', () => {
	it('BestPlans calls once, then shows the ranked table and its credit', async () => {
		const own = show(BestPlansUnder, { baseUrl: api.base, api: 'email-finder', limit: 3 });
		expect(own.target.querySelector('.datacircle-loading')?.textContent).toBe('Loading…');
		await vi.waitFor(() => expect(own.target.querySelectorAll('tbody tr')).toHaveLength(best.plans.length));
		expect(own.target.querySelector('caption')?.textContent).toBe('Best Employee email plans');
		expect(own.target.querySelector('a.datacircle-credit')?.getAttribute('href')).toBe(
			'https://datacircle.dev/best-email-finder-api'
		);
		expect(own.target.querySelector('tbody a')?.getAttribute('href')).toBe(best.plans[0].page);
		expect(paths()).toEqual(['/apis/email-finder/best?limit=3']);
	});

	it("BestPlans shows the API's refusal in its words", async () => {
		const { target } = show(BestPlansUnder, { baseUrl: api.base, api: 'nope' });
		await vi.waitFor(() =>
			expect(target.querySelector('[role=alert]')?.textContent).toBe('no API has the slug nope')
		);
		expect(paths()).toEqual(['/apis/nope/best?limit=5']);
	});

	it('BestPlansTable renders an answer you have', () => {
		const { target } = show(BestPlansTable, { best, caption: null });
		expect(target.querySelector('caption')).toBe(null);
		expect([...target.querySelectorAll('tbody tr')][0].textContent).toMatch(/^1GetProspect/);
	});
});
