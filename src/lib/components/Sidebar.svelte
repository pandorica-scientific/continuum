<script lang="ts">
	// SPDX-License-Identifier: AGPL-3.0-or-later
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import BrandMark from './BrandMark.svelte';
	import Icon from './Icon.svelte';
	import {
		areaForPath,
		SETTINGS_PATH,
		visibleAreas,
		type ModuleToggles
	} from '#lib/modules/registry.ts';
	import type { Theme } from '#lib/theme.ts';

	interface Props {
		modules: ModuleToggles;
		householdLabel: string;
		signedIn: { name: string; initials: string; hue: string } | null;
		netWorth: string | null;
		netWorthDelta: string | null;
		netWorthDeltaPositive: boolean;
		/** How big this month's change is against the biggest on record, 0–1. */
		netWorthDeltaShare: number | null;
		baseCurrency: string;
		importBadge: number;
		/** A currency converts at an approximate rate; the note is in Settings › Money. */
		approximateRates?: boolean;
		version: string;
		runtime: 'docker' | 'node';
		onNavigate?: () => void;
	}

	let {
		modules,
		householdLabel,
		signedIn,
		netWorth,
		netWorthDelta,
		netWorthDeltaPositive,
		netWorthDeltaShare,
		baseCurrency,
		importBadge,
		approximateRates = false,
		version,
		runtime,
		onNavigate
	}: Props = $props();

	const areas = $derived(visibleAreas(modules));
	// Active when the current screen belongs to the area, not when its own
	// path matches — /loans lights up Assets.
	const activeArea = $derived(areaForPath(page.url.pathname)?.key);

	// Seeded from what the pre-paint script already applied (from the theme cookie).
	let theme: Theme = $state(
		browser && document.documentElement.dataset.ledgerTheme === 'light' ? 'light' : 'dark'
	);

	// Applied to the document first and persisted after, so colours change on
	// click rather than waiting on the round trip; a failed write only costs
	// this tab's choice.
	function setTheme(next: Theme) {
		theme = next;
		if (next === 'light') {
			document.documentElement.setAttribute('data-ledger-theme', 'light');
		} else {
			document.documentElement.removeAttribute('data-ledger-theme');
		}
		// The browser paints pull-to-refresh/status-bar chrome from this meta tag,
		// not any stylesheet, so it must be updated by hand.
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute('content', next === 'light' ? '#eeeae2' : '#0e1117');
		void fetch('/settings/theme', {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ theme: next })
		});
	}

	// /settings belongs to no area, so nothing in the nav lights up for it —
	// the gear does instead.
	const onSettings = $derived(
		page.url.pathname === SETTINGS_PATH || page.url.pathname.startsWith(SETTINGS_PATH + '/')
	);

	// The Money area, or wherever Import lives. Still resolves when Import is
	// switched off, since the same dot also flags a missing exchange rate.
	const badgeArea = $derived(
		areas.find((area) => area.screens.some((screen) => screen.path === '/import'))?.key ??
			areas.find((area) => area.key === 'money')?.key
	);

	const initials = $derived(signedIn?.initials || signedIn?.name.slice(0, 1).toUpperCase() || '·');
</script>

<aside>
	<div class="brand">
		<span class="brand-tile"><BrandMark size={18} /></span>
		<span class="wordmark">Continuum</span>
		<a
			class="settings"
			href={SETTINGS_PATH}
			aria-label="Settings"
			aria-current={onSettings ? 'page' : undefined}
			class:active={onSettings}
			onclick={onNavigate}
		>
			<Icon name="gear" size={16} />
		</a>
	</div>

	{#if netWorth !== null}
		<!-- The one lit surface in the product: white type in both themes so
		     the number reads the same either way. -->
		<div class="hero" class:down={!netWorthDeltaPositive}>
			{#if netWorthDeltaShare !== null}
				<!-- The month as a tide: rises and darkens against the biggest month
				     on record, since a share of net worth alone says nothing. Two
				     circles turning slowly in opposite directions so the crest never
				     repeats; app.css's reduced-motion block stops them after one frame. -->
				<span class="tide" style:--share={netWorthDeltaShare} aria-hidden="true">
					<span class="swell"></span>
					<span class="swell alt"></span>
				</span>
			{/if}
			<span class="hero-label">Net worth</span>
			<span class="hero-figure display">
				{netWorth}<span class="hero-ccy">{baseCurrency}</span>
			</span>
			{#if netWorthDelta}
				<span
					class="hero-delta mono"
					title={netWorthDeltaShare === null
						? undefined
						: `${Math.round(netWorthDeltaShare * 100)}% of the biggest month on record`}
				>
					{netWorthDelta}
				</span>
				<span class="hero-note">this month</span>
			{/if}
		</div>
	{/if}

	<nav>
		{#each areas as area (area.key)}
			<!-- Opens on the first live screen, never a switched-off module. -->
			<a
				href={area.screens[0].path}
				class="nav-item"
				class:active={activeArea === area.key}
				aria-current={activeArea === area.key ? 'page' : undefined}
				onclick={onNavigate}
				title={area.label}
				style:--row-hue="var(--{area.hue})"
			>
				<!-- Not IconTile: an idle nav tile's ground is a surface, not a hue
				     mix, so the two states differ in kind, not just strength. -->
				<span class="nav-tile"><Icon name={area.icon} size={17} /></span>
				<span class="label">{area.label}</span>
				{#if area.key === badgeArea && (importBadge > 0 || approximateRates)}
					<!-- A dot, not a count — the rail has no room for digits. Also
					     lights up when a currency's exchange rate is approximate. -->
					{@const why = [
						importBadge > 0
							? `${importBadge} transaction${importBadge === 1 ? '' : 's'} waiting to be reviewed on Import`
							: null,
						approximateRates
							? 'a currency has no exchange rate at all — see Settings › Money'
							: null
					]
						.filter(Boolean)
						.join('; ')}
					<span class="badge" role="status" aria-label={why} title={why}></span>
				{/if}
			</a>
		{/each}
	</nav>

	<div class="foot">
		<div class="themes" role="group" aria-label="Theme">
			<button
				type="button"
				class:active={theme === 'dark'}
				aria-pressed={theme === 'dark'}
				title="Dark"
				onclick={() => setTheme('dark')}
			>
				<Icon name="moon" size={14} /><span class="theme-label">Dark</span>
			</button>
			<button
				type="button"
				class:active={theme === 'light'}
				aria-pressed={theme === 'light'}
				title="Light"
				onclick={() => setTheme('light')}
			>
				<Icon name="sun" size={14} /><span class="theme-label">Light</span>
			</button>
		</div>
		<div class="person">
			<span
				class="avatar"
				style:--person-hue="var({signedIn?.hue ?? '--fg3'})"
				title={signedIn?.name ?? householdLabel}
			>
				{initials}
			</span>
			<span class="who">
				<span class="name">{signedIn?.name ?? householdLabel}</span>
				<span class="household">{householdLabel}</span>
			</span>
			<form method="POST" action="/logout">
				<button type="submit" class="btn btn-sm btn-ghost sign-out">Sign out</button>
			</form>
		</div>
		<a class="install" href="/settings" onclick={onNavigate}>
			<span class="mono">v{version}</span>
			<span aria-hidden="true">·</span>
			<span>{runtime === 'docker' ? 'Docker' : 'Node'}</span>
		</a>
	</div>
</aside>

<style>
	aside {
		background: var(--side);
		border-right: 1px solid var(--bd);
		padding: var(--space-9) var(--space-7) var(--space-10);
		display: flex;
		flex-direction: column;
		gap: var(--space-9);
		/* Fills the wrapper's height rather than its own 100vh — this element
		   must reach the bottom of the screen since the background lives here. */
		height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: var(--space-5);
		padding: 0 var(--space-1);
	}
	.brand-tile {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-lg);
		background: color-mix(in srgb, var(--brand) var(--tile-alpha), transparent);
		color: var(--brand);
		flex: none;
	}
	.wordmark {
		font-size: var(--display-xs);
		font-weight: 650;
		letter-spacing: -0.015em;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
	}
	.settings {
		margin-left: auto;
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border-radius: 9px;
		color: var(--fg3);
		flex: none;
		transition: background-color var(--dur) var(--ease);
	}
	.settings:hover,
	.settings.active {
		color: var(--fg1);
		background: var(--surface-2);
	}

	.hero {
		position: relative;
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 0 var(--space-3);
		padding: var(--space-6) var(--space-7) var(--space-7);
		border-radius: var(--radius-card);
		background: var(--hero-bg);
		box-shadow: var(--shadow-hero);
		overflow: hidden;
		/* Fixed white rather than --fg1: the gradient is dark in both themes. */
		color: #fff;
	}
	.hero-label {
		position: relative;
		z-index: 1;
		grid-column: 1 / -1;
		font-size: var(--text-xs);
		text-transform: uppercase;
		letter-spacing: 0.1em;
		opacity: 0.75;
	}
	.hero-figure {
		position: relative;
		z-index: 1;
		grid-column: 1 / -1;
		font-size: var(--display-hero);
		margin: var(--space-1) 0 var(--space-3);
	}
	.hero-ccy {
		font-size: var(--text-sm);
		font-weight: 400;
		letter-spacing: 0;
		opacity: 0.7;
		margin-left: var(--space-2);
	}
	/* Translucent, not green or red — the sign is already in the number. */
	.hero-delta {
		position: relative;
		z-index: 1;
		justify-self: start;
		font-size: var(--text-xs);
		padding: var(--space-1) var(--space-4);
		border-radius: var(--radius-pill);
		background: rgba(8, 12, 24, 0.42);
		border: 1px solid rgba(255, 255, 255, 0.14);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}
	.hero-note {
		position: relative;
		z-index: 1;
		font-size: var(--text-xs);
		opacity: 0.85;
		margin-left: var(--space-2);
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
	}

	/* Fixed height, so a quiet month is a low wave in the same strip rather
	   than a differently shaped panel. */
	.tide {
		position: absolute;
		inset: auto 0 0;
		height: 46px;
		overflow: hidden;
		pointer-events: none;
		--tide-ink: var(--tide-up);
		/* Floor keeps a quiet month visibly a tide, not a rendering fault. */
		opacity: calc(0.42 + 0.3 * var(--share));
	}
	.hero.down .tide {
		--tide-ink: var(--tide-down);
	}
	/* Far wider than the panel: only the top of a large circle crosses the
	   band, so the edge reads as a swell rather than a bubble. */
	.swell {
		position: absolute;
		left: 50%;
		width: 520px;
		height: 520px;
		margin-left: -260px;
		/* Not 50%: a true circle would turn without changing shape. */
		border-radius: 44%;
		/* `closest-side` puts 100% on the rim so the edge reaches transparent. */
		background: radial-gradient(
			circle closest-side,
			color-mix(in srgb, var(--tide-ink) 78%, transparent) 0 86%,
			color-mix(in srgb, var(--tide-ink) 48%, transparent) 93%,
			color-mix(in srgb, var(--tide-ink) 18%, transparent) 98%,
			transparent 100%
		);
		/* Between 10px and 40px shows, by the size of the month. */
		bottom: calc(-520px + 10px + 30px * var(--share));
		/* Turn plus a slow drift, so the crest visibly travels rather than
		   just changing shape in place. */
		animation:
			tide-roll 9s linear infinite,
			tide-drift 6.5s ease-in-out infinite alternate;
	}
	.swell.alt {
		width: 480px;
		height: 480px;
		margin-left: -240px;
		border-radius: 47%;
		background: radial-gradient(
			circle closest-side,
			color-mix(in srgb, var(--tide-ink) 50%, transparent) 0 86%,
			color-mix(in srgb, var(--tide-ink) 28%, transparent) 93%,
			color-mix(in srgb, var(--tide-ink) 10%, transparent) 98%,
			transparent 100%
		);
		bottom: calc(-480px + 6px + 26px * var(--share));
		animation:
			tide-roll 7s linear infinite reverse,
			tide-drift 5s ease-in-out infinite alternate-reverse;
	}
	/* The drift and rotation don't fight over one property since they
	   compose: the swell rotates, its position slides. */
	.swell {
		animation-composition: add;
	}
	@keyframes tide-roll {
		from {
			transform: rotate(0turn);
		}
		to {
			transform: rotate(1turn);
		}
	}
	@keyframes tide-drift {
		from {
			transform: translateX(-22px);
		}
		to {
			transform: translateX(22px);
		}
	}

	/* One row per area, no group headings: the areas are the grouping now. */
	nav {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.nav-item {
		position: relative;
		display: grid;
		grid-template-columns: 32px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-6);
		height: 42px;
		padding: 0 var(--space-5) 0 var(--space-2);
		border-radius: var(--radius-xl);
		color: var(--fg2);
		font-size: var(--text-lg);
		font-weight: 500;
		transition:
			background-color var(--dur) var(--ease),
			color var(--dur) var(--ease);
	}
	.nav-tile {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 9px;
		background: var(--surface-2);
		color: var(--row-hue);
		flex: none;
		transition: background-color var(--dur) var(--ease);
	}
	/* Tinted with the row's own hue rather than a neutral grey — the icon
	   already carries that colour. */
	.nav-item:hover {
		background: color-mix(in srgb, var(--row-hue) 9%, transparent);
		text-decoration: none;
	}
	.nav-item.active {
		background: color-mix(in srgb, var(--row-hue) 14%, transparent);
		color: var(--fg1);
		font-weight: 600;
	}
	.nav-item.active .nav-tile {
		background: color-mix(in srgb, var(--row-hue) var(--tile-alpha-active), transparent);
	}
	.label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.badge {
		width: 7px;
		height: 7px;
		border-radius: var(--radius-pill);
		background: var(--yellow);
		flex: none;
	}

	.foot {
		margin-top: auto;
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		border-top: 1px solid var(--bd);
		padding-top: var(--space-7);
	}

	.themes {
		display: flex;
		gap: var(--space-1);
		padding: var(--space-1);
		border: 1px solid var(--bd2);
		border-radius: var(--radius-ctl);
		background: var(--card);
	}
	.themes button {
		flex: 1 1 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-3);
		min-width: 0;
		/* 28px segments in a 36px track, the same as the segmented control. */
		min-height: var(--control-h-sm);
		border: 0;
		background: transparent;
		color: var(--fg3);
		border-radius: var(--radius-md);
		padding: 0 var(--space-3);
		font-size: var(--text-sm);
		font-family: inherit;
		cursor: pointer;
		transition: background-color var(--dur) var(--ease);
	}
	.themes button.active {
		background: var(--surface-3);
		color: var(--fg1);
		font-weight: 600;
	}
	.themes button:focus-visible {
		outline: 2px solid var(--blue);
		outline-offset: 2px;
	}

	.person {
		display: flex;
		align-items: center;
		gap: var(--space-5);
		padding: 0 var(--space-2);
	}
	.avatar {
		width: 28px;
		height: 28px;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--person-hue) 26%, transparent);
		color: var(--fg1);
		display: grid;
		place-items: center;
		font-size: var(--text-xs);
		font-weight: 600;
		flex: 0 0 auto;
	}
	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
		flex: 1;
		line-height: 1.25;
	}
	.name {
		font-size: var(--text-md);
		font-weight: 500;
		color: var(--fg1);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.household {
		font-size: var(--text-xs);
		color: var(--fg3);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.sign-out {
		color: var(--fg2);
		font-weight: 500;
	}

	.install {
		display: flex;
		align-items: baseline;
		gap: var(--space-2);
		font-size: var(--text-xs);
		color: var(--fg3);
		text-decoration: none;
		letter-spacing: 0.01em;
	}
	.install:hover {
		color: var(--fg2);
		text-decoration: none;
	}

	/* ── Rail ───────────────────────────────────────────────────────────────
	 * 720–1179px (tablet): same markup with words hidden — every row keeps
	 * its `title`, so the label is a hover away and still read aloud. A media
	 * query rather than a variant prop, since a server can't know the width. */
	@media (min-width: 720px) and (max-width: 1179px) {
		aside {
			padding: var(--space-9) var(--space-5) var(--space-10);
			align-items: center;
			gap: var(--space-7);
		}
		.brand {
			flex-direction: column;
			gap: var(--space-5);
		}
		.wordmark,
		.hero,
		.label,
		.theme-label,
		.who,
		.install,
		.sign-out {
			display: none;
		}
		.settings {
			margin-left: 0;
		}
		nav {
			gap: var(--space-3);
			width: 100%;
			align-items: center;
		}
		.nav-item {
			grid-template-columns: 44px;
			justify-content: center;
			height: 44px;
			width: 44px;
			padding: 0;
		}
		.nav-tile {
			width: 44px;
			height: 44px;
			border-radius: var(--radius-xl);
		}
		/* Pinned to the tile's corner — no column for it in the rail layout. */
		.badge {
			position: absolute;
			top: 4px;
			right: 4px;
		}
		.foot {
			width: 100%;
			align-items: center;
			gap: var(--space-6);
		}
		.themes {
			flex-direction: column;
			gap: var(--space-1);
		}
		.themes button {
			padding: var(--space-3);
		}
		.person {
			padding: 0;
		}
		.avatar {
			width: 32px;
			height: 32px;
		}
	}
</style>
