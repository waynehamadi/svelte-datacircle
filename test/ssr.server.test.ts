// A server's render: the components and helpers call nothing there, and a table from an answer you have is in the HTML.
import { render } from 'svelte/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BestPlans, BestPlansTable, DatacircleCredit, datacircleBest, type DatacircleBest } from '../src/lib/index.js';
import Probe from './components/Probe.svelte';
import best from './fixtures/best-email-finder.json';

const answer = best as unknown as DatacircleBest;
let fetched: unknown[];

// The HTML without the markers Svelte leaves for hydration.
function html(component: any, props: Record<string, unknown> = {}): string {
	return render(component, { props }).body.replace(/<!--[^>]*-->/g, '');
}

beforeEach(() => {
	fetched = [];
	vi.stubGlobal('fetch', async (...args: unknown[]) => {
		fetched.push(args[0]);
		throw new Error('no call on a server render');
	});
});
afterEach(() => {
	vi.unstubAllGlobals();
	expect(fetched).toEqual([]);
});

describe('on a server', () => {
	it('renders a table from an answer you have, each plan linking its page, with the credit', () => {
		const body = html(BestPlansTable, { best: answer });
		expect(body).toContain('<caption>Best Employee email plans</caption>');
		expect(body.match(/<tr>/g)).toHaveLength(answer.plans.length + 1);
		expect(body).toContain(`<a href="${answer.plans[0].page}">${answer.plans[0].plan}</a>`);
		expect(body).toContain('<a href="https://datacircle.dev/best-email-finder-api" class="datacircle-credit">Data from Datacircle</a>');
		expect(body).toContain('<td>1</td><td>GetProspect</td>');
		expect(body).toContain('<figure class="datacircle-best">');
	});

	it('takes a caption, none, and a class', () => {
		expect(html(BestPlansTable, { best: answer, caption: 'Email finders' })).toContain(
			'<caption>Email finders</caption>'
		);
		const bare = html(BestPlansTable, { best: answer, caption: null, class: 'mine' });
		expect(bare).not.toContain('<caption>');
		expect(bare).toContain('<figure class="datacircle-best mine">');
	});

	it('links datacircle.dev in the credit, or the page given', () => {
		expect(html(DatacircleCredit)).toContain(
			'<a href="https://datacircle.dev" class="datacircle-credit">Data from Datacircle</a>'
		);
		expect(html(DatacircleCredit, { href: null, class: 'x', target: '_blank' })).toContain(
			'<a target="_blank" href="https://datacircle.dev" class="datacircle-credit x">Data from Datacircle</a>'
		);
	});

	it('shows "Loading…" for BestPlans, and the table at once with an answer you have', () => {
		expect(html(BestPlans, { api: 'email-finder' })).toContain(
			'<p class="datacircle-loading" aria-busy="true">Loading…</p>'
		);
		const given = html(BestPlans, { api: 'email-finder', initial: answer });
		expect(given).toContain('<td>1</td><td>GetProspect</td>');
		expect(given).not.toContain('Loading');
	});

	it('gives a helper its initial answer, and calls nothing', () => {
		const show = (data: DatacircleBest) => `${data.api}: ${data.plans[0].provider}`;
		expect(html(Probe, { make: () => datacircleBest('email-finder'), show })).toContain(
			'>loading </p>'
		);
		expect(
			render(Probe, { props: { make: () => datacircleBest('email-finder', undefined, { initial: answer }), show } })
				.body
		).toContain('>Employee email: GetProspect</p>');
		expect(html(Probe, { make: () => datacircleBest(''), show })).toContain('"probe"></p>');
	});
});
