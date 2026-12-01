<!-- A link to https://datacircle.dev that says "Data from Datacircle": the credit the API's data asks for (CC BY 4.0). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { HOME } from './constants.js';

	interface Props extends Omit<HTMLAnchorAttributes, 'href' | 'class' | 'children'> {
		/** The page the link opens, like an answer's `bestPage`: https://datacircle.dev when left out or null. */
		href?: string | null;
		/** A class of yours, beside `datacircle-credit`. */
		class?: string;
		/** The link's words: "Data from Datacircle" when left out. */
		children?: Snippet;
	}

	let { href, class: className, children, ...rest }: Props = $props();
</script>

<a {...rest} href={href || HOME} class={className ? `datacircle-credit ${className}` : 'datacircle-credit'}
	>{#if children}{@render children()}{:else}Data from Datacircle{/if}</a
>
