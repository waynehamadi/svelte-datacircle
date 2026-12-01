<!-- A layout of a client of its own, given to the Probe below it by setDatacircleClient. -->
<script lang="ts">
	import { setDatacircleClient } from '../../src/lib/index.js';
	import Probe from './Probe.svelte';

	let { baseUrl, make, show }: { baseUrl: string; make: () => any; show: (data: any) => string } = $props();

	export const client = setDatacircleClient({ baseUrl });
</script>

<Probe {make} {show} />
