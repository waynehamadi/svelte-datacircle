<!-- Shows one helper's state: `make` calls the helper in this component's script. -->
<script lang="ts">
	import type { DatacircleError, DatacircleQuery } from '../../src/lib/index.js';

	let {
		make,
		show,
		id = 'probe'
	}: { make: () => DatacircleQuery<any>; show: (data: any) => string; id?: string } = $props();

	export const query = make();
</script>

<p data-testid={id}>{query.loading ? 'loading ' : ''}{query.data ? show(query.data) : ''}{query.error
		? `error ${(query.error as DatacircleError).status} ${query.error.message}`
		: ''}</p>
