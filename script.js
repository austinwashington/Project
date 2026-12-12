const NAMES = { redbull: "Red Bull", celsius: "Celsius" };
const TOPICS = ["Economic", "Legal", "Ethical", "Philanthropic", "Environmental"];
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const money = (n) => "$" + n.toFixed(2);
const banner = $("#status-banner");

async function load(files) {
  banner.textContent = "Loading data…";
  try {
    const out = await Promise.all(files.map(async (f) => {
      const r = await fetch(f);
      if (!r.ok) throw new Error(f + " returned " + r.status);
      return r.json();
    }));
    banner.textContent = "";
    return out;
  } catch (err) {
    banner.textContent = "Could not load data (" + err.message + "). Open this site through a local server such as VS Code Live Server, not by double-clicking the file.";
    return null;
  }
}

// Filter button groups: returns a function to read the active value
function filterGroup(id, options, onChange) {
  const box = $(id); let value = "all";
  options.forEach(([val, label]) => {
    const b = el("button", "filter-btn" + (val === "all" ? " active" : ""), label);
    b.type = "button";
    b.setAttribute("aria-pressed", val === "all");
    b.onclick = () => {
      value = val;
      box.querySelectorAll("button").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
      onChange();
    };
    box.append(b);
  });
  return () => value;
}
const companyOpts = [["all", "All"], ["redbull", "Red Bull"], ["celsius", "Celsius"]];
const tag = (c) => `<span class="tag ${c}">${NAMES[c] || c}</span>`;

async function initCSR() {
  const res = await load(["data.json"]); if (!res) return;
  const [facts] = res, list = $("#fact-list"), count = $("#fact-count"), search = $("#fact-search");
  const render = () => {
    const c = getC(), t = getT(), q = search.value.trim().toLowerCase();
    const shown = facts.filter((f) => (c === "all" || f.company === c) && (t === "all" || f.topic === t) &&
      (!q || [f.headline, f.detail, f.source, f.topic, f.type].join(" ").toLowerCase().includes(q)));
    count.textContent = `Showing ${shown.length} of ${facts.length}`;
    list.innerHTML = "";
    if (!shown.length) list.append(el("p", "empty", "No facts match. Clear the search or pick a different filter."));
    shown.forEach((f) => {
      const row = el("article", "fact " + f.company, `
        <div class="tags">${tag(f.company)}<span class="tag">${f.topic}</span><span class="tag ${f.type.toLowerCase()}">${f.type}</span><span class="tag">${f.year}</span></div>
        <h3>${esc(f.headline)}</h3>
        <p class="detail" hidden>${esc(f.detail)}</p>
        <p class="source">Source: ${esc(f.source)}</p>`);
      const b = el("button", "fact-btn", "Show detail"); b.type = "button"; b.setAttribute("aria-expanded", "false");
      b.onclick = () => { const d = row.querySelector(".detail"); d.hidden = !d.hidden; b.textContent = d.hidden ? "Show detail" : "Hide detail"; b.setAttribute("aria-expanded", !d.hidden); };
      row.append(b); list.append(row);
    });
  };
  const getC = filterGroup("#company-filters", companyOpts, render);
  const getT = filterGroup("#topic-filters", [["all", "All"], ["Economic", "Econ"], ["Legal", "Legal"], ["Ethical", "Eth"], ["Philanthropic", "Phil"], ["Environmental", "Env"]], render);
  search.addEventListener("input", render); render();
}

async function initCards(file, makeCard) {
  const res = await load([file]); if (!res) return;
  const [items] = res, grid = $("#card-grid");
  const render = () => { grid.innerHTML = ""; items.filter((i) => getC() === "all" || i.company === getC()).forEach((i) => grid.append(makeCard(i))); };
  const getC = filterGroup("#company-filters", companyOpts, render); render();
}
const initPeople = () => initCards("people.json", (p) => el("article", "card " + p.company, `
  <div class="avatar ${p.company}" aria-hidden="true">${p.name.split(" ").map((w) => w[0]).join("")}</div>
  ${tag(p.company)}<h3>${esc(p.name)}</h3><p class="role">${esc(p.role)}</p><p class="since">${esc(p.since)}</p>
  <p>${esc(p.detail)}</p><p class="source">Source: ${esc(p.source)}</p>`));
const initProducts = () => initCards("products.json", (p) => el("article", "card " + p.company, `
  ${tag(p.company)}<h3>${esc(p.name)}</h3><p class="price">${money(p.price)}</p>
  <p><strong>Key features:</strong> ${esc(p.features)}</p><p><strong>Made / sold:</strong> ${esc(p.origin)}</p>
  <p><strong>Impact:</strong> ${esc(p.impact)}</p><p class="source">Sources: ${esc(p.source)}</p>`));

async function initCompare() {
  const res = await load(["data.json", "products.json"]); if (!res) return;
  const [facts, prods] = res, YEAR = 2026;
  const founded = { redbull: 1984, celsius: 2004 }, employees = { redbull: 21924, celsius: 1721 };
  const avg = (c) => { const p = prods.filter((x) => x.company === c); return p.reduce((s, x) => s + x.price, 0) / p.length; };
  const cr = (c) => { const f = facts.filter((x) => x.company === c); return `${f.filter((x) => x.type === "Claim").length} / ${f.filter((x) => x.type === "Record").length}`; };
  const topics = (c) => TOPICS.map((t) => `${t.slice(0, 5)}: ${facts.filter((x) => x.company === c && x.topic === t).length}`).join(" · ");
  const rows = [
    ["Employees", (c) => employees[c].toLocaleString()],
    ["Years in business", (c) => YEAR - founded[c]],
    ["Avg product price", (c) => money(avg(c))],
    ["Claims vs records (claims / records)", cr],
    ["Facts by topic", topics],
  ];
  const extras = [
    ["Annual revenue", { redbull: "EUR 12.196 billion (2025)", celsius: "Over $1.3 billion" }],
    ["Caffeine per standard can", { redbull: "80 mg (8.4 fl oz)", celsius: "200 mg (12 fl oz)" }],
    ["Global reach", { redbull: "178 countries; 13.969 billion cans sold in 2025", celsius: "U.S., expanding internationally via PepsiCo" }],
  ];
  const body = $("#compare-body");
  const add = (label, fn, cls) => body.append(el("tr", cls, `<th scope="row">${label}</th><td>${fn("redbull")}</td><td>${fn("celsius")}</td>`));
  rows.forEach(([l, fn]) => add(l, fn));
  body.append(el("tr", "group", `<th colspan="3" scope="colgroup">Team extras</th>`));
  extras.forEach(([l, v]) => add(l, (c) => v[c]));
  $("#compare-note").textContent = "Extras sources: Red Bull Company Profile; Celsius Executive Management; Celsius Form 10-K/A (SEC.gov); Red Bull Energy Drink Ingredients. Years in business counted from founding to 2026.";
}

({ csr: initCSR, people: initPeople, products: initProducts, compare: initCompare })[document.body.dataset.page]?.();
