/**
 * dsh-mini-games — browser half (lazy-CJS factory bundle).
 *
 * Wire contract (verified against @deepseek-ai/dsh-client-modules 0.1.0-rc.6):
 *  - executing this script only REGISTERS the factory via
 *    window.__ModuleLoader__.load({ id, factory }); every side effect (CSS
 *    injection included) lives inside the factory and runs at materialization.
 *  - the factory receives a synchronous `require` bound to the client module
 *    table. Only platform-singleton words (react, react/jsx-runtime, cordis,
 *    dsh-client-ui-slots, ...) and other plugins' `./client` entries are
 *    resolvable — cross-plugin value imports are a build-time error, so this
 *    bundle requires nothing but `react`.
 *  - the module exports the cordis client plugin face: `apply(ctx)` and
 *    `inject` (service names the fiber waits on — `slots` comes from
 *    @deepseek-ai/dsh-client-runtime).
 *
 * The plugin contributes GameHubPanel into the `details` slot declared by
 * @deepseek-ai/dsh-client-ui-layout ({ kind: 'single', scope: 'session' }).
 * Because the declaration arrives from a sibling entry (ui-layout) with no
 * ordering edge, registration goes through ctx.slots.inject('details', ...),
 * which waits for the declaration and disposes the entry when it collapses.
 */
window.__ModuleLoader__.load({
	id: "dsh-mini-games",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const React = require("react");
		const { useState, useEffect, useRef, useCallback } = React;

		// ── styles (injected once at materialization; DSH alias tokens) ────────
		const CSS = `
.dmg-root{display:flex;flex-direction:column;height:100%;box-sizing:border-box;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.45;overflow:hidden;background:transparent}
.dmg-header{padding:12px 14px 8px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}
.dmg-title{margin:0;font-size:15px;font-weight:600;letter-spacing:.2px}
.dmg-sub{margin:2px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px}
.dmg-tabs{display:flex;gap:6px;padding:8px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:none}
.dmg-tab{flex:1;min-width:0;padding:6px 2px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:12.5px;font-family:inherit;transition:background .15s ease,color .15s ease,border-color .15s ease}
.dmg-tab:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dmg-tab[data-active=true]{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:#fff}
.dmg-body{flex:1;min-height:0;overflow:auto;padding:12px 14px}
.dmg-pane{display:none}
.dmg-pane[data-active=true]{display:block}
.dmg-foot{padding:6px 14px 10px;border-top:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);font-size:11.5px;flex:none}
.dmg-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);cursor:pointer;font-size:12.5px;font-family:inherit;transition:background .15s ease,border-color .15s ease}
.dmg-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dmg-btn[data-primary=true]{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:#fff}
.dmg-btn[data-primary=true]:hover{filter:brightness(1.08)}
.dmg-stat-row{display:flex;gap:10px;align-items:center;margin-bottom:10px;color:var(--dsw-alias-label-secondary);font-size:12px;flex-wrap:wrap}
.dmg-stat{display:inline-flex;align-items:center;gap:4px}
.dmg-stat b{color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}

/* guess-number */
.dmg-guess-input{display:flex;gap:8px;margin:10px 0}
.dmg-input{flex:1;min-width:0;padding:7px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:13px;font-family:inherit}
.dmg-input:focus{outline:none;border-color:var(--dsw-alias-brand-primary)}
.dmg-guess-list{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:4px}
.dmg-guess-item{display:flex;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:6px;background:var(--dsw-alias-bg-layer-1);font-size:12px}
.dmg-guess-item[data-hot=true]{color:var(--dsw-alias-state-warn-primary)}
.dmg-guess-item[data-cold=true]{color:var(--dsw-alias-label-secondary)}
.dmg-win{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--dsw-alias-state-success-primary);border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);margin-top:10px}

/* 2048 */
.dmg-2048-board{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;max-width:340px;margin:0 auto;padding:8px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);box-sizing:border-box}
.dmg-2048-cell{aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;border-radius:6px;font-size:clamp(14px,5.5vw,24px);font-weight:700;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);transition:background .12s ease,color .12s ease;user-select:none}
.dmg-2048-cell[data-v="2"]{background:#eee4da;color:#776e65}
.dmg-2048-cell[data-v="4"]{background:#ede0c8;color:#776e65}
.dmg-2048-cell[data-v="8"]{background:#f2b179;color:#f9f6f2}
.dmg-2048-cell[data-v="16"]{background:#f59563;color:#f9f6f2}
.dmg-2048-cell[data-v="32"]{background:#f67c5f;color:#f9f6f2}
.dmg-2048-cell[data-v="64"]{background:#f65e3b;color:#f9f6f2}
.dmg-2048-cell[data-v="128"]{background:#edcf72;color:#f9f6f2}
.dmg-2048-cell[data-v="256"]{background:#edcc61;color:#f9f6f2}
.dmg-2048-cell[data-v="512"]{background:#edc850;color:#f9f6f2}
.dmg-2048-cell[data-v="1024"]{background:#edc53f;color:#f9f6f2}
.dmg-2048-cell[data-v="2048"]{background:#edc22e;color:#f9f6f2}
.dmg-2048-pad{display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap}
.dmg-2048-over{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--dsw-alias-state-warn-primary);border-radius:8px;margin-top:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent)}
.dmg-2048-hint{text-align:center;color:var(--dsw-alias-label-secondary);font-size:11.5px;margin-top:8px}

/* minesweeper */
.dmg-ms-board{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:2px;width:100%;max-width:330px;margin:0 auto;box-sizing:border-box}
.dmg-ms-cell{aspect-ratio:1/1;min-width:0;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:3px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:clamp(11px,3.6vw,15px);font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;user-select:none;font-family:inherit}
.dmg-ms-cell:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dmg-ms-cell[data-revealed=true]{background:var(--dsw-alias-bg-layer-1);cursor:default;border-color:transparent}
.dmg-ms-cell[data-mine=true]{background:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary);color:#fff}
.dmg-ms-cell[data-n="1"]{color:#1976d2}
.dmg-ms-cell[data-n="2"]{color:#388e3c}
.dmg-ms-cell[data-n="3"]{color:#d32f2f}
.dmg-ms-cell[data-n="4"]{color:#7b1fa2}
.dmg-ms-cell[data-n="5"]{color:#e65100}
.dmg-ms-cell[data-n="6"]{color:#00838f}
.dmg-ms-cell[data-n="7"]{color:#000}
.dmg-ms-cell[data-n="8"]{color:#616161}
.dmg-ms-banner{margin-top:10px;text-align:center}
.dmg-ms-banner .dmg-btn{margin-left:8px}
/* details opener button (shell.overlay) — the stock UI cannot reopen a closed
   details panel by mouse, so this floating button is the only opener */
.dmg-open-details{position:absolute;top:12px;right:12px;pointer-events:auto;z-index:21;width:32px;height:32px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:50%;background:var(--dsw-alias-button-floating-fill);color:var(--dsw-alias-label-primary);font-size:15px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.18);transition:background .15s ease,transform .15s ease;font-family:inherit}
.dmg-open-details:hover{background:var(--dsw-alias-button-floating-hover);transform:scale(1.08)}
.dmg-toast{position:absolute;top:50px;right:12px;z-index:22;pointer-events:none;max-width:230px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.45;box-shadow:0 4px 16px rgba(0,0,0,.22);animation:dmg-toast-in 2.4s ease forwards}
@keyframes dmg-toast-in{0%{opacity:0;transform:translateY(-4px)}8%{opacity:1;transform:translateY(0)}82%{opacity:1}100%{opacity:0}}
`;
		const CSS_ID = "dsh-mini-games/main.css";
		if (typeof document !== "undefined" && document.querySelector(`style[data-plugin-css="${CSS_ID}"]`) === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-mini-games";
			tag.dataset.pluginCss = CSS_ID;
			tag.textContent = CSS;
			document.head.appendChild(tag);
		}

		// ── tiny helpers ────────────────────────────────────────────────────────
		const el = (type, props, ...children) => React.createElement(type, props, ...children);
		const LS_PREFIX = "dsh-mini-games:";
		function lsGet(key, fallback) {
			try {
				const raw = localStorage.getItem(LS_PREFIX + key);
				return raw === null ? fallback : JSON.parse(raw);
			} catch {
				return fallback;
			}
		}
		function lsSet(key, value) {
			try {
				localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
			} catch {
				/* storage unavailable — best-effort persistence only */
			}
		}

		// ── game 1: 猜数字 ───────────────────────────────────────────────────────
		function newTarget() {
			return 1 + Math.floor(Math.random() * 100);
		}
		function GuessNumber() {
			const [target, setTarget] = useState(newTarget);
			const [guess, setGuess] = useState("");
			const [history, setHistory] = useState([]);
			const [won, setWon] = useState(false);
			const [best, setBest] = useState(() => lsGet("guess-best", null));
			const inputRef = useRef(null);

			const restart = useCallback(() => {
				setTarget(newTarget());
				setGuess("");
				setHistory([]);
				setWon(false);
				if (inputRef.current) inputRef.current.focus();
			}, []);

			const submit = useCallback(
				(e) => {
					e.preventDefault();
					const value = Number(guess);
					if (!Number.isInteger(value) || value < 1 || value > 100) return;
					const attempt = history.length + 1;
					let hint;
					if (value === target) hint = "正确";
					else if (value < target) hint = "小了";
					else hint = "大了";
					const next = [...history, { value, hint, attempt }];
					setHistory(next);
					setGuess("");
					if (value === target) {
						setWon(true);
						if (best === null || attempt < best) {
							setBest(attempt);
							lsSet("guess-best", attempt);
						}
					}
				},
				[guess, history, target, best]
			);

			const last = history[history.length - 1];
			return el(
				"div",
				null,
				el(
					"div",
					{ className: "dmg-stat-row" },
					el("span", { className: "dmg-stat" }, "范围：", el("b", null, "1–100")),
					el("span", { className: "dmg-stat" }, "最佳：", el("b", null, best === null ? "—" : `${best} 次`)),
					el(
						"span",
						{ className: "dmg-stat", style: { marginLeft: "auto" } },
						"已猜：",
						el("b", null, String(history.length))
					)
				),
				el(
					"form",
					{ className: "dmg-guess-input", onSubmit: submit },
					el("input", {
						ref: inputRef,
						className: "dmg-input",
						type: "number",
						min: 1,
						max: 100,
						value: guess,
						placeholder: "输入 1–100",
						disabled: won,
						autoFocus: true,
						onChange: (e) => setGuess(e.target.value),
					}),
					el(
						"button",
						{ className: "dmg-btn", "data-primary": true, type: "submit", disabled: won },
						"猜"
					),
					el("button", { className: "dmg-btn", type: "button", onClick: restart }, "重开")
				),
				won &&
					el(
						"div",
						{ className: "dmg-win" },
						el("span", null, `🎉 猜中了！答案是 ${target}，共 ${history.length} 次`),
						el("button", { className: "dmg-btn", type: "button", onClick: restart }, "再来一局")
					),
				el(
					"ul",
					{ className: "dmg-guess-list" },
					...history.map((h, i) =>
						el(
							"li",
							{
								key: i,
								className: "dmg-guess-item",
								"data-hot": h.hint === "大了" || undefined,
								"data-cold": h.hint === "小了" || undefined,
							},
							el("span", null, `#${h.attempt}  猜 ${h.value}`),
							el("span", null, h.hint === "正确" ? "✓ 正确" : h.hint)
						)
					)
				),
				!won && history.length === 0
					? el("p", { className: "dmg-2048-hint" }, "我随机想了一个 1–100 的数，来猜猜看。")
					: null,
				!won && last && last.hint === "大了"
					? el("p", { className: "dmg-2048-hint" }, `提示：比 ${last.value} 小`)
					: null,
				!won && last && last.hint === "小了"
					? el("p", { className: "dmg-2048-hint" }, `提示：比 ${last.value} 大`)
					: null
			);
		}

		// ── game 2: 2048 ─────────────────────────────────────────────────────────
		const G2048_SIZE = 4;
		function g2048Empty() {
			return Array.from({ length: G2048_SIZE }, () => Array(G2048_SIZE).fill(0));
		}
		function g2048Clone(grid) {
			return grid.map((row) => row.slice());
		}
		function g2048AddTile(grid) {
			const cells = [];
			for (let r = 0; r < G2048_SIZE; r++)
				for (let c = 0; c < G2048_SIZE; c++) if (grid[r][c] === 0) cells.push([r, c]);
			if (cells.length === 0) return grid;
			const [r, c] = cells[Math.floor(Math.random() * cells.length)];
			const next = g2048Clone(grid);
			next[r][c] = Math.random() < 0.9 ? 2 : 4;
			return next;
		}
		function g2048SlideRow(row) {
			const vals = row.filter((v) => v !== 0);
			const out = [];
			let gained = 0;
			for (let i = 0; i < vals.length; i++) {
				if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
					out.push(vals[i] * 2);
					gained += vals[i] * 2;
					i++;
				} else out.push(vals[i]);
			}
			while (out.length < G2048_SIZE) out.push(0);
			return { row: out, gained };
		}
		function g2048Transpose(grid) {
			return grid[0].map((_, c) => grid.map((row) => row[c]));
		}
		/** dir: 0 left, 1 right, 2 up, 3 down. Returns { grid, gained, changed }. */
		function g2048Move(grid, dir) {
			const horizontal = dir === 0 || dir === 1;
			const working = horizontal ? grid : g2048Transpose(grid);
			let gained = 0;
			const moved = working.map((row) => {
				const source = dir === 1 || dir === 3 ? [...row].reverse() : row;
				const { row: slid, gained: g } = g2048SlideRow(source);
				gained += g;
				const result = dir === 1 || dir === 3 ? slid.reverse() : slid;
				return result;
			});
			const result = horizontal ? moved : g2048Transpose(moved);
			const changed = JSON.stringify(result) !== JSON.stringify(grid);
			return { grid: changed ? g2048AddTile(result) : grid, gained, changed };
		}
		function g2048CanMove(grid) {
			for (let r = 0; r < G2048_SIZE; r++)
				for (let c = 0; c < G2048_SIZE; c++) {
					if (grid[r][c] === 0) return true;
					if (r + 1 < G2048_SIZE && grid[r][c] === grid[r + 1][c]) return true;
					if (c + 1 < G2048_SIZE && grid[r][c] === grid[r][c + 1]) return true;
				}
			return false;
		}
		function Game2048({ active }) {
			const [grid, setGrid] = useState(() => g2048AddTile(g2048AddTile(g2048Empty())));
			const [score, setScore] = useState(0);
			const [best, setBest] = useState(() => lsGet("2048-best", 0));
			const [over, setOver] = useState(false);
			// Refs mirror the latest state so `move` can stay dependency-free and
			// its updater functions stay pure (StrictMode double-invokes updaters;
			// nested setState inside an updater would double-count the score).
			const gridRef = useRef(grid);
			gridRef.current = grid;
			const scoreRef = useRef(score);
			scoreRef.current = score;

			const restart = useCallback(() => {
				const g = g2048AddTile(g2048AddTile(g2048Empty()));
				setGrid(g);
				setScore(0);
				setOver(false);
			}, []);

			const move = useCallback((dir) => {
				const { grid: next, gained, changed } = g2048Move(gridRef.current, dir);
				if (!changed) return;
				setGrid(next);
				const ns = scoreRef.current + gained;
				setScore(ns);
				setBest((b) => {
					const nb = ns > b ? ns : b;
					if (nb !== b) lsSet("2048-best", nb);
					return nb;
				});
				if (!g2048CanMove(next)) setOver(true);
			}, []);

			// `active` must be a real dependency: switching to this tab changes
			// `active` but not `move`, so without it the keydown listener is
			// never attached after a tab switch (arrow keys appear dead).
			useEffect(() => {
				if (!active) return;
				const onKey = (e) => {
					const map = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 };
					const dir = map[e.key];
					if (dir === undefined) return;
					e.preventDefault();
					move(dir);
				};
				window.addEventListener("keydown", onKey);
				return () => window.removeEventListener("keydown", onKey);
			}, [move, active]);

			const cells = [];
			for (let r = 0; r < G2048_SIZE; r++)
				for (let c = 0; c < G2048_SIZE; c++) {
					const v = grid[r][c];
					cells.push(
						el(
							"div",
							{ key: `${r}-${c}`, className: "dmg-2048-cell", "data-v": v > 0 ? String(v) : undefined },
							v > 0 ? String(v) : ""
						)
					);
				}
			return el(
				"div",
				null,
				el(
					"div",
					{ className: "dmg-stat-row" },
					el("span", { className: "dmg-stat" }, "分数：", el("b", null, String(score))),
					el("span", { className: "dmg-stat" }, "最高：", el("b", null, String(best))),
					el(
						"span",
						{ className: "dmg-stat", style: { marginLeft: "auto" } },
						el("button", { className: "dmg-btn", type: "button", onClick: restart }, "重开")
					)
				),
				el("div", { className: "dmg-2048-board" }, ...cells),
				el(
					"div",
					{ className: "dmg-2048-pad" },
					el("button", { className: "dmg-btn", type: "button", onClick: () => move(2) }, "↑"),
					el("button", { className: "dmg-btn", type: "button", onClick: () => move(0) }, "←"),
					el("button", { className: "dmg-btn", type: "button", onClick: () => move(1) }, "→"),
					el("button", { className: "dmg-btn", type: "button", onClick: () => move(3) }, "↓")
				),
				el("p", { className: "dmg-2048-hint" }, "方向键 / 按钮滑动合并方块，凑出 2048"),
				over &&
					el(
						"div",
						{ className: "dmg-2048-over" },
						el("span", null, "没有可移动的方块了，游戏结束"),
						el("button", { className: "dmg-btn", type: "button", onClick: restart }, "再来一局")
					)
			);
		}

		// ── game 3: 扫雷 ─────────────────────────────────────────────────────────
		const MS_ROWS = 9;
		const MS_COLS = 9;
		const MS_MINES = 10;
		function msCell() {
			return { mine: false, adj: 0, revealed: false, flagged: false };
		}
		function msMakeBoard(seedR, seedC) {
			const board = Array.from({ length: MS_ROWS }, () => Array.from({ length: MS_COLS }, msCell));
			let placed = 0;
			while (placed < MS_MINES) {
				const r = Math.floor(Math.random() * MS_ROWS);
				const c = Math.floor(Math.random() * MS_COLS);
				if (board[r][c].mine || (r === seedR && c === seedC)) continue;
				board[r][c].mine = true;
				placed++;
			}
			for (let r = 0; r < MS_ROWS; r++)
				for (let c = 0; c < MS_COLS; c++) {
					let adj = 0;
					for (let dr = -1; dr <= 1; dr++)
						for (let dc = -1; dc <= 1; dc++) {
							const nr = r + dr;
							const nc = c + dc;
							if (nr < 0 || nr >= MS_ROWS || nc < 0 || nc >= MS_COLS) continue;
							if (board[nr][nc].mine) adj++;
						}
					board[r][c].adj = adj;
				}
			return board;
		}
		function msClone(board) {
			return board.map((row) => row.map((cell) => ({ ...cell })));
		}
		/** Reveal from (r, c) with flood fill. Returns { board, hitMine, revealedAdded }. */
		function msReveal(board, r, c) {
			const next = msClone(board);
			let hitMine = false;
			let revealedAdded = 0;
			const stack = [[r, c]];
			while (stack.length) {
				const [cr, cc] = stack.pop();
				const cell = next[cr][cc];
				if (cell.revealed || cell.flagged) continue;
				cell.revealed = true;
				revealedAdded++;
				if (cell.mine) {
					hitMine = true;
					continue;
				}
				if (cell.adj === 0) {
					for (let dr = -1; dr <= 1; dr++)
						for (let dc = -1; dc <= 1; dc++) {
							const nr = cr + dr;
							const nc = cc + dc;
							if (nr < 0 || nr >= MS_ROWS || nc < 0 || nc >= MS_COLS) continue;
							const n = next[nr][nc];
							if (!n.revealed && !n.flagged && !n.mine) stack.push([nr, nc]);
						}
				}
			}
			return { board: next, hitMine, revealedAdded };
		}
		function Minesweeper({ active }) {
			const [board, setBoard] = useState(() => msMakeBoard(-1, -1));
			const [status, setStatus] = useState("idle"); // idle | playing | won | lost
			const [time, setTime] = useState(0);
			const [best, setBest] = useState(() => lsGet("ms-best", null));
			const boardRef = useRef(board);
			boardRef.current = board;
			const statusRef = useRef(status);
			statusRef.current = status;

			const finish = useCallback((finalStatus, boardAtEnd, elapsed) => {
				setStatus(finalStatus);
				if (finalStatus === "won") {
					const t = elapsed;
					setBest((prev) => {
						if (prev === null || t < prev) {
							lsSet("ms-best", t);
							return t;
						}
						return prev;
					});
				}
			}, []);

			const restart = useCallback(() => {
				setBoard(msMakeBoard(-1, -1));
				setStatus("idle");
				setTime(0);
			}, []);

			const onReveal = useCallback(
				(r, c) => {
					const current = boardRef.current;
					const cell = current[r][c];
					if (cell.revealed || cell.flagged) return;
					if (statusRef.current === "idle") {
						// first click: seed mines away from it, then reveal
						const seeded = msMakeBoard(r, c);
						const { board: after, hitMine, revealedAdded } = msReveal(seeded, r, c);
						setBoard(after);
						setStatus("playing");
						setTime(0);
						if (hitMine) return finish("lost", after, 0);
						if (revealedAdded >= MS_ROWS * MS_COLS - MS_MINES) return finish("won", after, 0);
						return;
					}
					if (statusRef.current !== "playing") return;
					const { board: after, hitMine, revealedAdded } = msReveal(current, r, c);
					setBoard(after);
					if (hitMine) {
						// reveal all mines for the losing frame
						const lost = msClone(after);
						for (const row of lost) for (const cell of row) if (cell.mine) cell.revealed = true;
						setBoard(lost);
						return finish("lost", lost, time);
					}
					const revealedTotal = after.reduce((n, row) => n + row.filter((cell) => cell.revealed).length, 0);
					if (revealedTotal >= MS_ROWS * MS_COLS - MS_MINES) return finish("won", after, time);
				},
				[finish, time]
			);

			const onFlag = useCallback(
				(r, c) => {
					const current = boardRef.current;
					const cell = current[r][c];
					if (cell.revealed) return;
					if (statusRef.current === "won" || statusRef.current === "lost") return;
					const next = msClone(current);
					next[r][c].flagged = !next[r][c].flagged;
					setBoard(next);
				},
				[]
			);

			const onContext = useCallback(
				(e, r, c) => {
					e.preventDefault();
					onFlag(r, c);
				},
				[onFlag]
			);

			useEffect(() => {
				if (status !== "playing" || !active) return;
				const t = setInterval(() => setTime((v) => v + 1), 1000);
				return () => clearInterval(t);
			}, [status, active]);

			const flags = board.reduce((n, row) => n + row.filter((cell) => cell.flagged).length, 0);
			const cells = [];
			for (let r = 0; r < MS_ROWS; r++)
				for (let c = 0; c < MS_COLS; c++) {
					const cell = board[r][c];
					let label = "";
					let dataN;
					if (cell.revealed && cell.mine) label = "💣";
					else if (cell.flagged) label = "🚩";
					else if (cell.revealed && cell.adj > 0) {
						label = String(cell.adj);
						dataN = String(cell.adj);
					}
					cells.push(
						el("button", {
							key: `${r}-${c}`,
							className: "dmg-ms-cell",
							type: "button",
							"data-revealed": cell.revealed || undefined,
							"data-mine": cell.revealed && cell.mine || undefined,
							"data-n": dataN,
							disabled: cell.revealed,
							onClick: () => onReveal(r, c),
							onContextMenu: (e) => onContext(e, r, c),
							children: label,
						})
					);
				}

			let banner = null;
			if (status === "won")
				banner = el(
					"div",
					{ className: "dmg-ms-banner" },
					el("span", null, `🏆 扫完了！用时 ${time}s`),
					el("button", { className: "dmg-btn", type: "button", onClick: restart }, "再来一局")
				);
			else if (status === "lost")
				banner = el(
					"div",
					{ className: "dmg-ms-banner" },
					el("span", null, "💥 踩到地雷了"),
					el("button", { className: "dmg-btn", type: "button", onClick: restart }, "再来一局")
				);

			return el(
				"div",
				null,
				el(
					"div",
					{ className: "dmg-stat-row" },
					el("span", { className: "dmg-stat" }, "地雷：", el("b", null, `${MS_MINES - flags}/${MS_MINES}`)),
					el("span", { className: "dmg-stat" }, "时间：", el("b", null, `${time}s`)),
					el("span", { className: "dmg-stat" }, "最佳：", el("b", null, best === null ? "—" : `${best}s`))
				),
				el("div", { className: "dmg-ms-board" }, ...cells),
				el("p", { className: "dmg-2048-hint" }, "左键翻开，右键插旗；9×9 共 10 颗雷"),
				banner
			);
		}

		// ── hub: tabbed details panel ────────────────────────────────────────────
		const GAMES = [
			{ id: "guess", label: "猜数字", component: GuessNumber },
			{ id: "2048", label: "2048", component: Game2048 },
			{ id: "minesweeper", label: "扫雷", component: Minesweeper },
		];
		function GameHubPanel() {
			const [active, setActive] = useState(() => {
				const saved = lsGet("tab", null);
				return GAMES.some((g) => g.id === saved) ? saved : "guess";
			});
			const switchTab = useCallback((id) => {
				setActive(id);
				lsSet("tab", id);
			}, []);
			return el(
				"div",
				{ className: "dmg-root" },
				el(
					"div",
					{ className: "dmg-header" },
					el("h2", { className: "dmg-title" }, "🎮 小游戏"),
					el("p", { className: "dmg-sub" }, "纯前端 · 最高分保存在本机")
				),
				el(
					"div",
					{ className: "dmg-tabs" },
					...GAMES.map((g) =>
						el(
							"button",
							{
								key: g.id,
								className: "dmg-tab",
								type: "button",
								"data-active": active === g.id || undefined,
								onClick: () => switchTab(g.id),
							},
							g.label
						)
					)
				),
				el(
					"div",
					{ className: "dmg-body" },
					...GAMES.map((g) =>
						el(
							"div",
							{ key: g.id, className: "dmg-pane", "data-active": active === g.id || undefined },
							el(g.component, { active: active === g.id })
						)
					)
				),
				el("div", { className: "dmg-foot" }, "拖拽右缘胶囊可调整本面板宽度")
			);
		}

		// ── details opener (shell.overlay floating button) ──────────────────────
		// ui-layout only mounts its details DragHandle while the panel is open and
		// nothing in the shipped UI calls layout.openDetails(), so a closed details
		// panel cannot be reopened by mouse. This additive overlay button is the
		// missing opener (and doubles as a close toggle).
		let detailsApi = null; // { open, close } bound in apply()
		// Read the REAL panel state off the frame's data attribute instead of
		// mirroring it in a local boolean: AppFrame closes the panel on session
		// switch (and on drag-to-zero) without going through this button, so a
		// mirrored boolean desyncs and the next click "closes" an already closed
		// panel (the click-twice symptom). ui-layout's AppFrame stamps
		// `data-details-collapsed` on the frame element whenever the details
		// track is zero-width, and the overlay layer (our ancestor) is its
		// direct child. Returns null when the frame cannot be found (layout
		// internals drifted).
		function readDetailsOpen(fromEl) {
			const overlay =
				fromEl && typeof fromEl.closest === "function" ? fromEl.closest("[data-shell-overlay]") : null;
			const frame = overlay ? overlay.parentElement : null;
			if (!frame || typeof frame.hasAttribute !== "function") return null;
			return !frame.hasAttribute("data-details-collapsed");
		}
		// `useSessions` is part of the GlobalStandardProps runtime share that every
		// slot entry receives (merged by dsh-client-runtime); mirror AppFrame's
		// detailsSession gate so a click without a usable session shows feedback
		// instead of silently doing nothing.
		function OpenDetailsButton({ useSessions }) {
			const [toast, setToast] = useState(null);
			const sessionKind = useSessions((s) => {
				const current = s.current;
				if (current === void 0) return "none";
				return s.byId[current]?.blank === false ? "usable" : "blank";
			});
			useEffect(() => {
				if (toast === null) return;
				const t = setTimeout(() => setToast(null), 2400);
				return () => clearTimeout(t);
			}, [toast]);
			const onClick = (e) => {
				if (typeof useSessions === "function" && sessionKind !== "usable") {
					setToast(sessionKind === "blank" ? "新会话发一条消息后即可打开" : "请先进入一个会话");
					return;
				}
				// Decide from the live frame state, never a mirrored boolean.
				// openDetails() is a documented no-op when already open, so the
				// structure-drift fallback (null) safely biases toward opening.
				if (readDetailsOpen(e.currentTarget) === true) detailsApi?.close();
				else detailsApi?.open();
			};
			return el(
				React.Fragment,
				null,
				el(
					"button",
					{
						className: "dmg-open-details",
						type: "button",
						title: "打开 / 收起小游戏面板",
						"aria-label": "打开 / 收起小游戏面板",
						onClick,
					},
					"🎮"
				),
				toast !== null
					? el(
							"div",
							{ className: "dmg-toast", role: "status" },
							toast
						)
					: null
			);
		}

		// ── cordis client plugin face ────────────────────────────────────────────
		function apply(ctx) {
			// shell.overlay is an additive list slot (root scope); the entry opts
			// into pointer events via CSS. The opener needs the layout service,
			// hence the `layout` inject edge (ui-layout) below.
			detailsApi = {
				open: () => ctx.layout.openDetails(),
				close: () => ctx.layout.closeDetails(),
			};
			ctx.effect(() => {
				const off = ctx.slots.inject("shell.overlay", () =>
					ctx.slots.register(
						{ name: "shell.overlay", id: "dsh-mini-games-open", order: 1000, registrant: "dsh-mini-games" },
						OpenDetailsButton
					)
				);
				return off;
			}, "dsh-mini-games: details opener");
			ctx.effect(() => {
				// Wait for ui-layout to declare `details` (it is a sibling entry with
				// no ordering edge to us); register our single entry, and let the
				// injection own its disposer so declaration collapse cleans it up.
				// `details` is a single slot: ui-conversation's DetailsPanel already
				// holds priority 0, so we must shadow it with a lower priority
				// (ascending, lowest renders).
				const off = ctx.slots.inject("details", () =>
					ctx.slots.register({ name: "details", registrant: "dsh-mini-games", priority: -100 }, GameHubPanel)
				);
				return off;
			}, "dsh-mini-games: details panel");
		}

		exports.apply = apply;
		exports.inject = ["slots", "layout"];
		// Test-only surface (ignored by the client runtime).
		exports.GameHubPanel = GameHubPanel;
		exports.OpenDetailsButton = OpenDetailsButton;
		exports.__test = {
			g2048SlideRow,
			g2048Move,
			g2048CanMove,
			msMakeBoard,
			msReveal,
			readDetailsOpen,
		};
		return module.exports;
	},
});
