/*
 * The sample data book on the home page.
 *
 * One small set of books (databook-data.js, 214 entries) and four ways to read it. No
 * figure is typed here: each one is a sum over the entries, so whatever is on the screen
 * opens the entries that make it up. source/gen_sample.py writes them and refuses books that do not tie.
 *
 * No library and no inline style: bars are SVG widths. With no script the page still
 * shows the first view, which build.mjs renders from this same file.
 */
import { B, C } from "./databook-data.js";

const [SALES, MATERIALS, , , PEOPLE] = [0, 1, 2, 3, 4];
const DAY = 864e5, EPOCH = Date.UTC(2025, 3, 1), YEAR = 4;
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const QUARTERS = ["Apr to Jun", "Jul to Sep", "Oct to Dec", "Jan to Mar", "Full year"];

const E = B.rows.map((r, n) => {
  const [l, d, p, item, sub, a, qty, rate, unit, f, bill, pay, v] = r;
  const date = new Date(EPOCH + d * DAY), m = (date.getUTCFullYear() - 2025) * 12 + date.getUTCMonth() - 3;
  return { n, l, d, party: B.parties[p], item, sub: sub || item, a, qty, rate, unit, f, bill, pay: pay < 0 ? null : d + pay, v, q: m < 12 ? Math.floor(m / 3) : 5 };
});
const issue = Object.fromEntries(C.issues.map((i) => [i.f, i]));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const neg = (n, s) => (n < 0 ? `(${s})` : s);
const rs = (n) => { const s = String(Math.abs(n)), h = s.slice(0, -3); return neg(n, h ? `${h.replace(/\B(?=(\d\d)+$)/g, ",")},${s.slice(-3)}` : s); };
const lakh = (n, dp = 1) => neg(n, (Math.abs(n) / 1e5).toFixed(dp).replace(/^(\d+)(\d{3})\./, "$1,$2."));
const date = (d) => { const x = new Date(EPOCH + d * DAY); return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };
const inQ = (e, q) => (q === YEAR ? e.q < 4 : e.q === q);
const pick = (l, q, sub) => E.filter((e) => e.l === l && inQ(e, q) && (!sub || e.sub === sub));
const add = (list) => list.reduce((t, e) => t + e.a, 0);
const sum = (l, q, sub) => add(pick(l, q, sub));
const costs = B.lines.map((_, i) => i).slice(1);
const ebitda = (q) => sum(SALES, q) - costs.reduce((t, l) => t + sum(l, q), 0);
const flagged = (f) => E.filter((e) => e.f === f);
/* An adjustment takes the cost out; a cost not yet booked (u) comes in. March's sits in Q4. */
const adj = (f, q) => flagged(f).reduce((t, e) => t + (f === "u" ? (q > 2 ? -e.a : 0) : inQ(e, q) ? e.a : 0), 0);
const ADJ = ["c", "x", "o", "p", "d", "u"];
const adjusted = (q) => ebitda(q) + ADJ.reduce((t, f) => t + adj(f, q), 0);

/* ---- pieces ---------------------------------------------------------- */
const go = (to, label, cls = "") => `<button type="button" class="dbk__go ${cls}" data-go="${esc(JSON.stringify(to))}">${label}</button>`;
const list = (title, q, l, sub, note) => ({ v: "list", title, q, l, sub, note });
const flags = (f) => ({ v: "flag", f, title: issue[f].name });
const table = (cap, head, rows, cls = "") => `<div class="dbk__scroll" tabindex="0" role="region" aria-label="${esc(cap)}"><table class="dbk__table ${cls}"><caption class="visually-hidden">${esc(cap)}</caption><thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
const tr = (th, cells, cls = "") => `<tr${cls ? ` class="${cls}"` : ""}><th scope="row">${th}</th>${cells.map((c) => `<td class="num">${c}</td>`).join("")}</tr>`;
const bar = (n, max, cls = "") => `<svg class="dbk__bar ${cls}" aria-hidden="true" height="12"><rect width="${((100 * Math.abs(n)) / max).toFixed(1)}%" height="12"/></svg>`;
const facts = (a) => `<dl class="dbk__facts">${a.map(([k, v, s]) => `<div><dt>${k}</dt><dd>${v}</dd>${s ? `<dd class="dbk__sub">${s}</dd>` : ""}</div>`).join("")}</dl>`;
const lead = (t) => `<p class="dbk__lead">${t}</p>`;

/* ---- the four uses --------------------------------------------------- */
const VIEWS = {
  "pre-diligence"() {
    const spend = E.filter((e) => e.q < 4 && e.l && e.l !== PEOPLE), miss = add(flagged("m")), all = E.filter((e) => e.f);
    return lead(`${((100 * (add(spend) - miss)) / add(spend)).toFixed(1)}% of supplier spend has a bill on file. ${all.length} entries need an answer before a buyer asks.`) +
      table("Open points, largest first", ["Open point", "Entries", "Rs"], C.issues.map((i) => {
        const x = flagged(i.f);
        return tr(`${go(flags(i.f), esc(i.name))}<span class="dbk__sub">${esc(i.todo)}</span>`, [x.length, rs(add(x))]);
      }));
  },
  diligence() {
    const qs = [YEAR, 0, 1, 2, 3];
    const cell = (l) => (q) => go(list(`${B.lines[l]}, ${QUARTERS[q]}`, q, l), lakh(sum(l, q)));
    const margin = (n, q) => `${((100 * n) / sum(SALES, q)).toFixed(1)}%`;
    return lead(`Reported EBITDA is Rs ${lakh(ebitda(YEAR))} lakh. After six adjustments, each with its evidence, it is Rs ${lakh(adjusted(YEAR))} lakh.`) +
      table("Reported to adjusted EBITDA by quarter, Rs lakh", ["Rs lakh", ...qs.map((q) => QUARTERS[q])], [
        ...B.lines.map((name, l) => tr(name, qs.map(cell(l)))),
        tr("Reported EBITDA", qs.map((q) => lakh(ebitda(q))), "is-total"),
        ...ADJ.map((f) => tr(go(flags(f), esc(issue[f].adj)), qs.map((q) => (adj(f, q) ? lakh(adj(f, q)) : "–")))),
        tr("Adjusted EBITDA", qs.map((q) => lakh(adjusted(q))), "is-total"),
        tr("Adjusted, % of sales", qs.map((q) => margin(adjusted(q), q))),
      ], "dbk__table--wide");
  },
  oversight(s) {
    const q = s.q ?? 3, rows = costs.map((l) => [l, sum(l, q)]).sort((a, b) => b[1] - a[1]), total = rows.reduce((t, r) => t + r[1], 0);
    const open = E.filter((e) => e.f && (e.f === "u" ? q > 2 : inQ(e, q)));
    return `<div class="dbk__seg" role="group" aria-label="Period">${QUARTERS.map((n, i) => `<button type="button" data-q="${i}" aria-pressed="${i === q}">${n}</button>`).join("")}</div>` +
      lead(`Rs ${lakh(total)} lakh of cost was booked. ${open.length ? `${open.length} ${open.length === 1 ? "entry is" : "entries are"} still open, Rs ${rs(add(open))}.` : "Nothing is open."}`) +
      `<ul class="dbk__bars">${rows.map(([l, n]) => `<li>${go({ v: "items", l, q, title: B.lines[l] }, `<span>${B.lines[l]}</span>${bar(n, rows[0][1])}<b>${lakh(n)}</b>`, "dbk__row")}</li>`).join("")}</ul><p class="dbk__sub">Rs lakh. Select a line to see the suppliers and the payments.</p>`;
  },
  "c-suite"() {
    const d = drivers(), max = Math.max(...d.map((x) => Math.abs(x.n)), ebitda(2));
    const dr = sum(SALES, 3) - sum(SALES, 2), de = ebitda(3) - ebitda(2), row = (n, label, cls) => `${label}${bar(n, max, cls)}<b>${cls === "is-end" ? lakh(n) : (n > 0 ? "+" : "") + lakh(n)}</b>`;
    return lead(`Sales grew by Rs ${lakh(dr)} lakh, but EBITDA fell by Rs ${lakh(-de)} lakh. A machine booked as repairs looks like the reason. Take the wrong and one-off items out of both quarters, and EBITDA still fell, by Rs ${lakh(adjusted(2) - adjusted(3))} lakh.`) +
      facts([["Sales, Jan to Mar", `Rs ${lakh(sum(SALES, 3))} lakh`, `+${lakh(dr)} on Oct to Dec`], ["EBITDA, Jan to Mar", `Rs ${lakh(ebitda(3))} lakh`, `${lakh(de)} on Oct to Dec`], ["Like for like", `Rs ${lakh(adjusted(3))} lakh`, `Rs ${lakh(adjusted(2))} lakh in Oct to Dec`]]) +
      `<ul class="dbk__bars"><li class="dbk__row is-end">${row(ebitda(2), "<span>EBITDA, Oct to Dec</span>", "is-end")}</li>${d.map((x, i) => `<li>${go({ v: "driver", i, title: x.name }, row(x.n, `<span>${x.name}</span>`, x.n < 0 ? "is-down" : "is-up"), "dbk__row")}</li>`).join("")}<li class="dbk__row is-end">${row(ebitda(3), "<span>EBITDA, Jan to Mar</span>", "is-end")}</li></ul><p class="dbk__sub">Rs lakh. Select a driver to see how it is worked out.</p>`;
  },
};

/* What moved EBITDA between the last two quarters. The parts add up to the whole. */
function drivers() {
  const V = (q) => B.vol.reduce((t, c) => t + c[q], 0), v0 = V(2), v1 = V(3), r0 = sum(SALES, 2), m0 = sum(MATERIALS, 2);
  const atOld = B.vol.reduce((t, c, i) => t + c[3] * B.price[i][2], 0), item = (l) => sum(l, 2) - sum(l, 3), named = [2, 3, 6];
  return [
    { name: "More cases sold", n: ((v1 - v0) * (r0 - m0)) / v0, how: `${rs(v1 - v0)} more cases, at the Oct to Dec margin of Rs ${rs((r0 - m0) / v0)} a case after materials.`, sales: 1 },
    { name: "Mix of channels", n: atOld - (r0 * v1) / v0, how: "More of the cases went online, where a case sells for more.", sales: 1 },
    { name: "Selling price", n: sum(SALES, 3) - atOld, how: "The online price came down by Rs 50 a case. The price to institutions went up by Rs 50.", sales: 1 },
    { name: "Cost of materials", n: -(sum(MATERIALS, 3) - (m0 * v1) / v0), how: "Mango pulp went from Rs 76 to Rs 80 a kg, and cartons from Rs 40 to Rs 45 each. Extra cases are left out of this line.", rates: 1 },
    ...named.map((l) => ({ name: B.lines[l], n: item(l), l, how: { 2: "Courier cost rose with the online orders.", 3: "Online advertising went up, and one bill is booked twice.", 6: "A labelling machine of Rs 16.0 lakh sits in this line." }[l] })),
    { name: "Other costs", n: costs.slice(1).filter((l) => !named.includes(l)).reduce((t, l) => t + item(l), 0), how: "The one-off legal cost and the family travel of Oct to Dec did not repeat.", ls: [4, 5, 7, 8] },
  ];
}

/* ---- the levels under a figure --------------------------------------- */
const entries = (x) => table("Entries", ["Entry", "Rs"], x.map((e) => tr(`${go({ v: "entry", n: e.n, title: `Entry ${e.v}` }, esc(e.item))}<span class="dbk__sub">${date(e.d)} · ${esc(e.party)}</span>${e.f ? `<span class="dbk__tag">${esc(issue[e.f].name)}</span>` : ""}`, [rs(e.a)])).concat(x.length > 1 ? tr(`Total of ${x.length} entries`, [rs(add(x))], "is-total") : []), "dbk__table--entries");
const subs = (l, qs) => [...new Set(E.filter((e) => e.l === l && qs.some((q) => inQ(e, q))).map((e) => e.sub))];
const compare = (l) => table(`${B.lines[l]}, quarter by quarter, Rs lakh`, ["Rs lakh", QUARTERS[2], QUARTERS[3], "Change"], subs(l, [2, 3]).map((s) => {
  const a = sum(l, 2, s), b = sum(l, 3, s), c = (q, n) => (n ? go(list(`${s}, ${QUARTERS[q]}`, q, l, s), lakh(n, 2)) : "–");
  return tr(esc(s), [c(2, a), c(3, b), lakh(b - a, 2)]);
}).concat(tr(B.lines[l], [lakh(sum(l, 2), 2), lakh(sum(l, 3), 2), lakh(sum(l, 3) - sum(l, 2), 2)], "is-total")));

const rates = () => {
  const r = subs(MATERIALS, [3]).map((s) => { const a = pick(MATERIALS, 2, s)[0], b = pick(MATERIALS, 3, s), qty = b.reduce((t, e) => t + e.qty, 0); return [s, `${rs(qty)} ${a.unit}`, a.rate, b[0].rate, (b[0].rate - a.rate) * qty]; });
  return table("Rates before and after, Jan to Mar quantities", ["Item", "Quantity bought", "Rs each, before", "Rs each, after", "Effect, Rs lakh"], r.map(([s, qty, a, b, n]) => tr(go(list(`${s}, ${QUARTERS[3]}`, 3, MATERIALS, s), esc(s)), [qty, a, b, n ? lakh(-n) : "–"])).concat(tr("Cost of materials", ["", "", "", lakh(-r.reduce((t, x) => t + x[4], 0))], "is-total")));
};

const LEVELS = {
  flag: (s) => { const x = flagged(s.f); return lead(esc(issue[s.f].todo) + ".") + entries(x); },
  list: (s) => entries(pick(s.l, s.q, s.sub)),
  items: (s) => { const r = subs(s.l, [s.q]).map((n) => [n, sum(s.l, s.q, n)]).sort((a, b) => b[1] - a[1]);
    return lead(r.length > 1 ? `The books show one ledger, Rs ${lakh(sum(s.l, s.q))} lakh. The documents split it into ${r.length} codes.` : `Rs ${lakh(sum(s.l, s.q))} lakh, ${QUARTERS[s.q]}.`) + `<ul class="dbk__bars">${r.map(([n, a]) => `<li>${go(list(n, s.q, s.l, n), `<span>${esc(n)}</span>${bar(a, r[0][1])}<b>${lakh(a, 2)}</b>`, "dbk__row")}</li>`).join("")}</ul>`; },
  driver: (s) => { const d = drivers()[s.i];
    return lead(`${d.n > 0 ? "Added" : "Took off"} Rs ${lakh(Math.abs(d.n))} lakh. ${d.how}`) + (d.sales
      ? table("Cases and prices by channel", ["Channel", "Cases, Oct to Dec", "Cases, Jan to Mar", "Rs a case, before", "Rs a case, after"], B.channels.map((c, i) => tr(go(list(`${c}, Jan to Mar`, 3, SALES, c), c), [rs(B.vol[i][2]), rs(B.vol[i][3]), rs(B.price[i][2]), rs(B.price[i][3])])))
      : d.rates ? rates() : (d.ls || [d.l]).map(compare).join("")); },
  entry: (s) => evidence(E[s.n]),
};

/* ---- the evidence: the entry, the bill and the bank line, side by side ---- */
function evidence(e) {
  const sale = e.l === SALES, pay = e.l === PEOPLE, bad = issue[e.f], qty = e.qty ? `${rs(e.qty)} ${e.unit} at Rs ${rs(e.rate)}` : "";
  const doc = (n, title, body, cls = "") => `<section class="dbk__doc ${cls}"><h4><span>${n}</span>${title}</h4>${body}</section>`;
  const line = (a, b, c = "") => `<tr${c ? ` class="${c}"` : ""}><td>${a}</td><td class="num">${b}</td></tr>`;
  const dl = (a) => `<dl>${a.filter((x) => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  const other = pay ? "Salaries payable" : e.party, acc = sale ? "Sales" : B.lines[e.l];
  const book = dl([["Entry", e.v], ["Date", date(e.d)]]) + `<table><thead><tr><th>Account</th><th class="num">Dr, Rs</th><th class="num">Cr, Rs</th></tr></thead><tbody><tr><td>${esc(sale ? other : acc)}</td><td class="num">${rs(e.a)}</td><td></td></tr><tr><td>${esc(sale ? acc : other)}</td><td></td><td class="num">${rs(e.a)}</td></tr></tbody></table>`;
  const twin = e.f === "d" ? E.find((x) => x.bill === e.bill && x !== e) : null;
  const paper = e.f === "m" ? `<p class="dbk__none">No bill on file</p><p>Asked for: a bill from ${esc(e.party.toLowerCase().startsWith("local") ? "the transporter" : e.party)} for Rs ${rs(e.a)}.</p>`
    : `<p class="dbk__from">${esc(sale ? C.company : pay ? `${C.company}, payroll` : e.party)}</p>` + dl([[sale ? "To" : pay ? "For" : "Bill to", esc(sale ? e.party : pay ? e.item : C.company)], ["Number", e.bill], ["Date", twin ? date(twin.d) : e.f === "u" ? "31 Mar 2026" : e.f === "p" ? "29 Mar 2025" : date(e.d)]]) + `<table><tbody>${line(`${esc(pay ? "Net and statutory pay" : e.item)}${qty ? `<span class="dbk__sub">${qty}</span>` : ""}`, rs(e.a))}${line("Total", rs(e.a), "is-total")}</tbody></table>`;
  const paid = E.filter((x) => x.pay !== null).sort((a, b) => a.pay - b.pay || a.n - b.n), at = paid.indexOf(e);
  const bank = at < 0 ? `<p class="dbk__none">No second payment</p><p>One payment of Rs ${rs(e.a)} left the bank on ${date(twin.pay)}, for entry ${twin.v}.</p>`
    : `<table><thead><tr><th>Bank statement</th><th class="num">Rs</th></tr></thead><tbody>${paid.slice(Math.max(0, at - 1), at + 2).map((x) => line(`<span class="dbk__sub">${date(x.pay)}</span>${x.l ? "" : "From "}${esc(x.l === PEOPLE ? "Salary transfer" : x.party)}`, `${x.l ? "−" : "+"}${rs(x.a)}`, x === e ? "is-match" : "")).join("")}</tbody></table>`;
  return lead(`${esc(e.item)}, Rs ${rs(e.a)}${qty ? ` (${qty})` : ""}.`) +
    `<div class="dbk__docs">${doc(1, "In the books", book)}${doc(2, sale ? "The sales summary" : pay ? "The payroll register" : "The bill", paper, e.f === "m" ? "is-open" : "")}${doc(3, "In the bank", bank, e.f === "d" ? "is-open" : "")}</div>` +
    `<div class="dbk__result ${bad ? "is-open" : ""}"><strong>${bad ? esc(bad.name) : "All three agree"}</strong><p>${bad ? `${esc(bad.found)} ${esc(bad.next)}` : "The amount is the same in the books, on the document and in the bank."}</p></div>`;
}

/* ---- navigation ------------------------------------------------------ */
function start(root) {
  const body = root.querySelector("[data-body]"), tabs = [...root.querySelectorAll("[role=tab]")];
  let use = C.uses[0].id, q = 3, trail = [];
  const paint = (focus) => {
    const now = trail[trail.length - 1], u = C.uses.find((x) => x.id === use);
    tabs.forEach((t) => { const on = t.dataset.use === use; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
    body.setAttribute("aria-labelledby", `sample-${use}`);
    const path = trail.length ? `<nav class="dbk__path" aria-label="Where you are"><button type="button" class="dbk__back" data-up="${trail.length - 1}">Back</button><ol><li><button type="button" data-up="0">${u.name}</button></li>${trail.map((t, i) => (i < trail.length - 1 ? `<li><button type="button" data-up="${i + 1}">${esc(t.title)}</button></li>` : "")).join("")}</ol></nav>` : "";
    body.innerHTML = `${path}<h3 tabindex="-1">${esc(now ? now.title : u.question)}</h3>${now ? LEVELS[now.v](now) : VIEWS[use]({ q })}`;
    if (!focus) return;
    if (root.getBoundingClientRect().top < parseFloat(getComputedStyle(root).scrollMarginTop) - 8) root.scrollIntoView();
    body.querySelector(focus).focus({ preventScroll: true });
  };
  const open = (id, focus) => { use = id; trail = []; paint(focus); };
  body.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.go) { trail = trail.concat(JSON.parse(b.dataset.go)); paint("h3"); }
    else if (b.dataset.up) { trail = trail.slice(0, +b.dataset.up); paint("h3"); }
    else if (b.dataset.q) { q = +b.dataset.q; paint(`[data-q="${q}"]`); }
  });
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => open(t.dataset.use));
    t.addEventListener("keydown", (ev) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[ev.key];
      if (to === undefined) return;
      ev.preventDefault();
      const next = tabs[(to + tabs.length) % tabs.length];
      open(next.dataset.use); next.focus();
    });
  });
  /* "See it in the sample", and links from a message: /data-books/#sample-oversight */
  const hash = () => { const id = location.hash.replace("#sample-", ""); if (C.uses.some((u) => u.id === id)) { open(id); root.scrollIntoView(); } };
  addEventListener("hashchange", hash);
  document.querySelectorAll('a[href^="#sample-"]').forEach((a) => a.addEventListener("click", () => { if (a.hash === location.hash) hash(); }));
  root.classList.add("is-live");
  paint();
  hash();
}

export const firstView = () => `<h3 tabindex="-1">${C.uses[0].question}</h3>${VIEWS[C.uses[0].id]({})}`;
export { start };
export const figures = { E, sum, ebitda, adjusted, lakh, rs, B, C };
if (typeof document !== "undefined") { const root = document.querySelector("[data-databook]"); if (root) start(root); }
