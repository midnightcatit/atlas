<script lang="ts">
	import BigOGrowth from '$lib/components/figures/BigOGrowth.svelte';
	import SpeedOfLight from '$lib/components/figures/SpeedOfLight.svelte';
	import TimelineStepper from '$lib/components/interactive/TimelineStepper.svelte';
	import Racer from '$lib/components/interactive/Racer.svelte';

	const request = [
		{ label: 'Browser', detail: 'Click handler runs, fetch to /api/run' },
		{ label: 'DNS', detail: 'Resolve api.example.com, about 20 ms cold' },
		{ label: 'Load balancer', detail: 'TLS handshake, route to an app server' },
		{ label: 'App server', detail: 'Authenticate, validate, run the handler' },
		{ label: 'Cache', detail: 'Session and cache lookup, about 0.4 ms' },
		{ label: 'Database', detail: 'Read and write the row, about 4 ms' },
		{ label: 'Render', detail: 'The browser paints a frame' },
	];

	const racers = [
		{ label: 'Light in vacuum', speed: 30, color: 'var(--chart-2)' },
		{ label: 'Signal in fibre', speed: 20, color: 'var(--chart-5)' },
	];
</script>

<svelte:head>
	<title>Lab · metal to market</title>
	<meta
		name="description"
		content="The interactive primitives: a slider-and-curve, a racer, a timeline stepper, and a spatial animation, shown on real concepts."
	/>
</svelte:head>

<header class="head">
	<p class="eyebrow">Interactive</p>
	<h1>Lab</h1>
	<p class="lede">
		The interactive primitives, in one place, each shown on a real concept. These are what every
		module will draw on: a slider-and-curve, a racer, a timeline stepper, and a spatial animation.
	</p>
</header>

<section class="block">
	<h2>Slider and curve</h2>
	<p class="note">A parameter drives one or more functions of it, with a live readout.</p>
	<BigOGrowth />
</section>

<section class="block">
	<h2>Racer</h2>
	<p class="note">Two agents cross the same distance at different speeds, so a scale becomes visceral.</p>
	<Racer distance={30} unitLabel="cm" agents={racers} formatTime={(t) => `${t.toFixed(2)} ns`} />
</section>

<section class="block">
	<h2>Timeline stepper</h2>
	<p class="note">Play, pause, and step through a sequence, with the current step shown.</p>
	<TimelineStepper steps={request} />
</section>

<section class="block">
	<h2>Spatial animation</h2>
	<p class="note">A mechanism drawn in space and time: a clock cycle as a length.</p>
	<SpeedOfLight />
</section>

<style>
	.head {
		max-width: 46rem;
		margin-bottom: 2rem;
	}
	.head h1 {
		font-size: clamp(1.8rem, 4vw, 2.6rem);
		margin: 0.5rem 0 0.7rem;
	}
	.lede {
		color: var(--steel);
		max-width: 44rem;
	}
	.block {
		max-width: 46rem;
		margin-bottom: 2.4rem;
	}
	.block h2 {
		font-size: 1.2rem;
	}
	.note {
		margin: 0.3rem 0 0.8rem;
		font-size: 0.88rem;
		color: var(--steel);
	}
</style>
