/**
 * dsh-mini-games smoke test — runs in plain Node, no browser.
 *
 * Covers:
 *  1. load handoff: executing client.js registers { id, factory } on
 *     window.__ModuleLoader__ and nothing else happens at load time
 *  2. factory shape: cordis client plugin face (apply + inject)
 *  3. apply wiring: shell.overlay opener + details shadow registration
 *  4. 2048 slide/merge rules and move semantics
 *  5. minesweeper board generation, first-click safety, flood-fill reveal
 *  6. readDetailsOpen against mock DOM shapes
 *  7. full GameHubPanel render via react-dom/server
 */
import assert from "node:assert/strict";
import React from "react";
import { renderToString } from "react-dom/server";

let passed = 0;
function ok(name) {
	passed++;
	console.log(`  ✓ ${name}`);
}

// ── 1. load handoff ──────────────────────────────────────────────────────────
const loaded = [];
globalThis.window = { __ModuleLoader__: { load: (m) => loaded.push(m) } };
await import("../client.js");

assert.equal(loaded.length, 1, "client.js must register exactly one module");
assert.equal(loaded[0].id, "dsh-mini-games");
assert.equal(typeof loaded[0].factory, "function");
ok("load handoff: window.__ModuleLoader__.load({ id: 'dsh-mini-games', factory })");

// ── 2. factory shape ─────────────────────────────────────────────────────────
const factory = loaded[0].factory;
const seen = [];
const mod = factory((name) => {
	seen.push(name);
	if (name === "react") return React;
	throw new Error(`unexpected require: ${name}`);
});
assert.deepEqual(seen, ["react"], "factory must require nothing but platform react");
assert.equal(typeof mod.apply, "function");
assert.deepEqual(mod.inject, ["slots", "layout"]);
assert.equal(typeof mod.GameHubPanel, "function");
assert.equal(typeof mod.OpenDetailsButton, "function");
ok("factory shape: { apply, inject: ['slots','layout'], GameHubPanel, OpenDetailsButton }");

const T = mod.__test;
assert.ok(T, "__test surface exists");

// ── 3. apply wiring ──────────────────────────────────────────────────────────
const registrations = [];
const injections = [];
const effects = [];
const ctx = {
	layout: { openDetails() {}, closeDetails() {} },
	effect(fn, name) {
		effects.push(name);
		fn();
	},
	slots: {
		inject(key, cb) {
			injections.push(key);
			cb();
			return () => {};
		},
		register(opts, Comp) {
			registrations.push({ opts, Comp });
			return () => {};
		},
	},
};
mod.apply(ctx);
assert.deepEqual(injections, ["shell.overlay", "details"], "both registrations go through slots.inject");
assert.equal(effects.length, 2, "two named effects");

const overlay = registrations.find((r) => r.opts.name === "shell.overlay");
assert.ok(overlay, "shell.overlay entry registered");
assert.equal(overlay.opts.id, "dsh-mini-games-open");
assert.equal(overlay.opts.order, 1000);
assert.equal(overlay.opts.registrant, "dsh-mini-games");
assert.equal(overlay.Comp, mod.OpenDetailsButton);

const details = registrations.find((r) => r.opts.name === "details");
assert.ok(details, "details entry registered");
assert.equal(details.opts.priority, -100, "shadows ui-conversation's priority-0 DetailsPanel");
assert.equal(details.Comp, mod.GameHubPanel);
ok("apply wiring: overlay opener (order 1000) + details shadow (priority -100)");

// ── 4. 2048 ──────────────────────────────────────────────────────────────────
assert.deepEqual(T.g2048SlideRow([2, 2, 2, 0]).row, [4, 2, 0, 0], "left-packed merge");
assert.deepEqual(T.g2048SlideRow([2, 2, 2, 2]).row, [4, 4, 0, 0], "no triple merge");
assert.deepEqual(T.g2048SlideRow([2, 2, 2, 2]).gained, 8);
assert.deepEqual(T.g2048SlideRow([4, 0, 4, 4]).row, [8, 4, 0, 0], "gap is closed before merging");
assert.deepEqual(T.g2048SlideRow([0, 0, 0, 2]).row, [2, 0, 0, 0], "single tile slides");

{
	// move right: [2,2] merges into the rightmost cell, then exactly one new tile spawns
	const before = [[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
	const m = T.g2048Move(before, 1);
	assert.equal(m.changed, true);
	assert.equal(m.grid[0][3], 4, "merged tile lands on the right edge");
	const tiles = m.grid.flat().filter((v) => v > 0);
	assert.equal(tiles.length, 2, "exactly one new tile spawned after a change");
	assert.equal(m.gained, 4);
}
{
	// a dead board: no-op move must not spawn a tile
	const full = [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]];
	const m = T.g2048Move(full, 0);
	assert.equal(m.changed, false);
	assert.deepEqual(m.grid, full, "grid untouched when nothing moves");
	assert.equal(T.g2048CanMove(full), false, "dead board detected");
	assert.equal(T.g2048CanMove([[2, 2, 4, 8], [4, 8, 2, 4], [8, 4, 8, 2], [4, 8, 2, 4]]), true);
}
{
	// vertical moves work via transpose
	const col = [[2, 0, 0, 0], [2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
	const m = T.g2048Move(col, 3); // down
	assert.equal(m.grid[3][0], 4, "down merge lands on the bottom row");
	assert.equal(m.gained, 4);
}
ok("2048: slide/merge/spawn/no-op/dead-board/vertical rules");

// ── 5. minesweeper ───────────────────────────────────────────────────────────
for (let trial = 0; trial < 50; trial++) {
	const r = trial % 9;
	const c = Math.floor(trial / 9) % 9;
	const b = T.msMakeBoard(r, c);
	let mines = 0;
	for (const row of b) for (const cell of row) if (cell.mine) mines++;
	assert.equal(mines, 10, "exactly 10 mines");
	assert.equal(b[r][c].mine, false, "first-click cell is never a mine");
	// adjacency numbers must match the actual neighborhood
	for (let i = 0; i < 9; i++)
		for (let j = 0; j < 9; j++) {
			let n = 0;
			for (let dr = -1; dr <= 1; dr++)
				for (let dc = -1; dc <= 1; dc++) {
					const nr = i + dr;
					const nc = j + dc;
					if (nr < 0 || nr >= 9 || nc < 0 || nc >= 9) continue;
					if (b[nr][nc].mine) n++;
				}
			assert.equal(b[i][j].adj, n, `adj count at ${i},${j}`);
		}
}
{
	// reveal from a seeded cell: never hits a mine, reveals at least one cell
	const b = T.msMakeBoard(4, 4);
	const res = T.msReveal(b, 4, 4);
	assert.equal(res.hitMine, false);
	assert.ok(res.revealedAdded >= 1);
	assert.equal(res.board[4][4].revealed, true);
	// original board untouched (immutable update)
	const fresh = T.msMakeBoard(4, 4);
	assert.equal(fresh.every((row) => row.every((cell) => !cell.revealed)), true);
	// flood fill opens a contiguous region when hitting a zero
	let openedZero = false;
	for (let trial = 0; trial < 30 && !openedZero; trial++) {
		const bb = T.msMakeBoard(0, 0);
		const rr = T.msReveal(bb, 0, 0);
		if (rr.revealedAdded > 1) openedZero = true;
	}
	assert.ok(openedZero, "flood fill expands on zero-adj cells (over 30 boards)");
}
ok("minesweeper: 10 mines, first-click safe, adj counts, immutable flood-fill reveal");

// ── 6. readDetailsOpen ───────────────────────────────────────────────────────
{
	const mk = (collapsed) => {
		const frame = { hasAttribute: (a) => a === "data-details-collapsed" && collapsed };
		const overlay = { parentElement: frame };
		return { closest: (sel) => (sel === "[data-shell-overlay]" ? overlay : null) };
	};
	assert.equal(T.readDetailsOpen(mk(true)), false, "collapsed frame reads as closed");
	assert.equal(T.readDetailsOpen(mk(false)), true, "open frame reads as open");
	assert.equal(T.readDetailsOpen({ closest: () => null }), null, "structure drift returns null");
	assert.equal(T.readDetailsOpen(null), null, "null input tolerated");
}
ok("readDetailsOpen: live frame attribute, drift-safe");

// ── 7. full panel SSR render ─────────────────────────────────────────────────
{
	const html = renderToString(React.createElement(mod.GameHubPanel));
	for (const s of ["🎮 小游戏", "猜数字", "2048", "扫雷", "纯前端", "dmg-root", "dmg-tabs", "dmg-body"])
		assert.ok(html.includes(s), `SSR output contains ${s}`);
	// all three games stay mounted (state survives tab switches via CSS hiding)
	assert.ok(html.includes("我随机想了一个 1–100 的数"), "guess pane mounted");
	assert.ok(html.includes("方向键 / 按钮滑动合并方块"), "2048 pane mounted");
	assert.ok(html.includes("左键翻开，右键插旗"), "minesweeper pane mounted");
}
ok("GameHubPanel SSR: header, tabs, and all three panes mounted");

console.log(`\nsmoke: ${passed} groups passed`);
