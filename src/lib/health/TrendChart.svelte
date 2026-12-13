<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	//
	// One analyte over time: markup over `trend.ts`, which holds every decision.
	// Measures its own box and draws at real pixels, like `LineChart`, so the
	// stroke and type are the same size on a phone and a monitor.
	import {
		nearestPoint,
		trendGeometry,
		type TrendLimit,
		type TrendMarker,
		type TrendPoint,
		type TrendSpan
	} from './trend';

	let {
		points,
		markers = [],
		limits = [],
		span = null,
		unit,
		decimals,
		title,
		height = 300
	}: {
		points: TrendPoint[];
		markers?: TrendMarker[];
		limits?: TrendLimit[];
		/** Shaded behind the readings, such as while a condition lasted. */
		span?: TrendSpan | null;
		unit: string;
		decimals: number;
		title: string;
		height?: number;
	} = $props();

	let box = $state<HTMLDivElement | null>(null);
	let width = $state(0);
	let hover = $state<number | null>(null);

	$effect(() => {
		const element = box;
		if (!element) return;
		width = element.getBoundingClientRect().width;
		const observer = new ResizeObserver(([entry]) => {
			width = entry.contentRect.width;
		});
		observer.observe(element);
		return () => observer.disconnect();
	});

	const g = $derived(
		// A tick is a round number already; printing it as one drops the noise.
		trendGeometry(points, markers, width, height, (v) => String(Number(v.toFixed(4))), limits, span)
	);
	const active = $derived(hover === null ? null : g.points[hover]);
	const flip = $derived(active !== null && active.x > g.plot.x + g.plot.w / 2);

	function move(event: PointerEvent) {
		const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
		hover = nearestPoint(g.points, event.clientX - rect.left);
	}
</script>

<div class="trend" bind:this={box} style:height="{height}px">
	{#if width > 0}
		<svg
			{width}
			{height}
			role="img"
			aria-label={title}
			onpointermove={move}
			onpointerleave={() => (hover = null)}
		>
			{#if g.span}
				<rect x={g.span.x} y={g.plot.y} width={g.span.w} height={g.plot.h} class="span" />
			{/if}
			{#each g.bands as band, i (i)}
				<path d={band.path} class="band" class:typical={band.typical} />
			{/each}

			{#each g.yTicks as tick (tick.value)}
				<line x1={g.plot.x} x2={g.plot.x + g.plot.w} y1={tick.y} y2={tick.y} class="grid" />
				<text x={g.plot.x - 10} y={tick.y + 4} class="axis mono" text-anchor="end">
					{tick.label}
				</text>
			{/each}
			{#each g.xTicks as tick (tick.x)}
				<text x={tick.x} y={g.plot.y + g.plot.h + 22} class="axis mono" text-anchor="middle">
					{tick.label}
				</text>
			{/each}

			{#each g.limits as limit, i (i)}
				<line x1={g.plot.x} x2={g.plot.x + g.plot.w} y1={limit.y} y2={limit.y} class="limit" />
				<text x={g.plot.x + g.plot.w} y={limit.y - 5} class="limit-label" text-anchor="end">
					{limit.label}
				</text>
			{/each}

			{#each g.markers as marker, i (i)}
				<line
					x1={marker.x}
					x2={marker.x}
					y1={g.plot.y}
					y2={g.plot.y + g.plot.h}
					class="marker"
					class:stop={marker.kind === 'stop'}
				/>
				<text x={marker.x + 4} y={g.plot.y + 10 + marker.lane * 13} class="marker-label">
					{marker.kind === 'start' ? '▸' : '◂'}
					{marker.label}
				</text>
			{/each}

			<path d={g.path} class="line" />
			{#each g.points as p, i (i)}
				<circle
					cx={p.x}
					cy={p.y}
					r={hover === i ? 6 : 4.5}
					class="dot"
					class:flagged={p.flagged}
					class:bound={p.bound}
				/>
			{/each}

			{#if active}
				<line x1={active.x} x2={active.x} y1={g.plot.y} y2={g.plot.y + g.plot.h} class="guide" />
			{/if}
		</svg>
		{#if active}
			<div
				class="readout"
				style:left="{flip ? active.x - 12 : active.x + 12}px"
				style:top="{Math.max(0, active.y - 30)}px"
				style:transform={flip ? 'translateX(-100%)' : undefined}
			>
				<span class="mono">{active.on}</span>
				<strong class="mono">{active.value.toFixed(decimals)} {unit}</strong>
				{#if active.low !== null || active.high !== null}
					<span class="mono quiet">
						{active.typical ? 'typical range' : 'range'}
						{active.low?.toFixed(decimals) ?? '…'}–{active.high?.toFixed(decimals) ?? '…'}
					</span>
				{/if}
			</div>
		{/if}
	{/if}
</div>

<style>
	.trend {
		position: relative;
		width: 100%;
	}
	svg {
		display: block;
		touch-action: pan-y;
	}
	/* Behind the band, and fainter than it: when, not what is normal. */
	.span {
		fill: var(--teal-wash);
	}
	.band {
		fill: var(--green-wash);
		stroke: color-mix(in srgb, var(--green) 35%, transparent);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	/* The catalogue's range for this person's sex and age: a guess, so grey. */
	.band.typical {
		fill: color-mix(in srgb, var(--fg3) 12%, transparent);
		stroke: color-mix(in srgb, var(--fg3) 45%, transparent);
	}
	.limit {
		stroke: color-mix(in srgb, var(--red) 55%, transparent);
		stroke-width: 1;
		stroke-dasharray: 2 4;
	}
	.limit-label {
		fill: color-mix(in srgb, var(--red) 75%, var(--fg3));
		font-size: var(--text-xs);
	}
	.grid {
		stroke: var(--bd);
		stroke-width: 1;
	}
	.axis {
		fill: var(--fg3);
		font-size: var(--text-xs);
	}
	.line {
		fill: none;
		stroke: var(--series-health);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.dot {
		fill: var(--series-health);
		stroke: var(--bg);
		stroke-width: 2;
	}
	.dot.flagged {
		fill: var(--red);
	}
	.dot.bound {
		fill: var(--bg);
		stroke: var(--series-health);
	}
	.marker {
		stroke: var(--orange);
		stroke-width: 1;
		stroke-dasharray: 4 3;
	}
	.marker.stop {
		stroke: var(--fg3);
	}
	.marker-label {
		fill: var(--fg2);
		font-size: var(--text-2xs);
	}
	.guide {
		stroke: var(--bd2);
		stroke-width: 1;
	}
	.readout {
		position: absolute;
		pointer-events: none;
		display: grid;
		gap: var(--space-1);
		padding: var(--space-3) var(--space-5);
		background: var(--bg);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-float);
		font-size: var(--text-sm);
		white-space: nowrap;
	}
	.quiet {
		color: var(--fg3);
	}
</style>
