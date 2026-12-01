<!-- BestPlans under a layout that gives it a client of the stand-in's. -->
<script lang="ts">
	import { BestPlans, setDatacircleClient } from '../../src/lib/index.js';

	let { baseUrl, api, limit }: { baseUrl: string; api: string; limit?: number } = $props();

	setDatacircleClient({ baseUrl });
</script>

<BestPlans {api} {limit} />
