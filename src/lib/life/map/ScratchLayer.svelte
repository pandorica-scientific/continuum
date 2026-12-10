<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	/**
	 * The gold coating over an opened country, and the pointer that takes it off.
	 *
	 * A canvas laid over the region SVG. Everything that moves lives in the
	 * `Foil` engine, not in reactive state: a `$state` list of flakes would
	 * re-render this component sixty times a second to move some rectangles.
	 *
	 * `prefers-reduced-motion` drops the residue and the frame loop, and the
	 * scratch still works. It is the interaction, not decoration.
	 */
	import { untrack } from 'svelte';
	import { Foil, type Cell } from '#lib/life/map/foil.ts';

	interface Props {
		cells: Cell[];
		/** Regions already visited when this opened: no coating over them. */
		clear: number[];
		/** A region has just been scratched through. */
		oncleared: (index: number, name: string) => void;
		/** A double tap on the sea, which is how somebody leaves. */
		onexit?: () => void;
		/**
		 * Draw the coating but do not let anybody through it.
		 *
		 * The household view: a union of everybody's visits, which belongs to
		 * nobody and so cannot be added to. The foil still draws, because the
		 * unscratched area IS the progress the screen is reporting — a bare
		 * outline would say "nothing to see here" about the very thing being
		 * measured.
		 */
		readonly?: boolean;
	}

	let { cells, clear, oncleared, onexit, readonly = false }: Props = $props();

	/**
	 * Put a region's coating back, for undo.
	 *
	 * Exported rather than driven by a prop: the coating is canvas state that
	 * the engine owns, and a `recoat` prop would have to be a value that changes
	 * — which means inventing a token, and re-coating twice if it ever repeated.
	 */
	export function recoat(index: number) {
		foil?.recoat(index);
	}

	/**
	 * Take a region's coating off again, for an undo the server refused.
	 *
	 * The inverse of the line above and the same reasoning: undo recoats before
	 * it asks, so a refusal has to be able to put the screen back where the
	 * server says it is.
	 */
	export function uncoat(index: number) {
		foil?.clear(index);
	}

	let canvas = $state<HTMLCanvasElement | null>(null);
	let foil: Foil | null = null;

	$effect(() => {
		// Rebuilt when the COUNTRY changes, and only then. Switching PERSON is a
		// different coating entirely and cannot be patched into this one — the
		// parent keys the whole component on it, which destroys this canvas and
		// builds the new reading from scratch.
		const list = cells;
		const element = canvas;
		if (!element || list.length === 0) return;

		// `clear` is read untracked deliberately. It grows every time a region is
		// scratched through, and tracking it rebuilt the whole coating on each
		// one — which threw away half-finished scratching on every other region.
		// The engine punches a cleared region out itself; it does not need
		// telling again.
		const engine = new Foil(element, list, new Set(untrack(() => clear)), oncleared);
		foil = engine;
		return () => {
			engine.destroy();
			if (foil === engine) foil = null;
		};
	});

	/** Where a pointer landed, in the map's own 960 × 480 space. */
	function pointIn(event: PointerEvent): [number, number] {
		const box = (event.currentTarget as Element).getBoundingClientRect();
		return [
			((event.clientX - box.left) * 960) / box.width,
			((event.clientY - box.top) * 480) / box.height
		];
	}

	/** A single tap on the sea must not bail out mid-scratch. Two does. */
	let lastSeaTap = 0;

	function down(event: PointerEvent) {
		if (!foil || readonly) return;
		const [x, y] = pointIn(event);
		if (foil.begin(x, y)) {
			try {
				(event.currentTarget as Element).setPointerCapture(event.pointerId);
			} catch {
				// A synthetic pointer has no capture to take. Not a problem.
			}
			return;
		}

		const now = Date.now();
		if (now - lastSeaTap < 320) {
			lastSeaTap = 0;
			onexit?.();
		} else {
			lastSeaTap = now;
		}
	}
</script>

<canvas
	bind:this={canvas}
	width="960"
	height="480"
	aria-hidden="true"
	class:readonly
	onpointerdown={down}
	onpointermove={(event) => !readonly && foil?.move(...pointIn(event))}
	onpointerup={() => foil?.end()}
	onpointercancel={() => foil?.end()}
	onpointerleave={() => foil?.end()}
></canvas>

<style>
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		/* The coin, near enough: a scratch is a drag, and the cursor should not
		   promise a click. */
		cursor: crosshair;
		touch-action: none;
	}

	/* Nothing to aim at, so nothing that looks aimable. `pointer-events` as well
	   as the guards above: a stray synthetic event cannot get through either. */
	canvas.readonly {
		cursor: default;
		pointer-events: none;
	}
</style>
