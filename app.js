"use strict";

const TYPES = ["Websites", "Web apps", "Mobile apps", "Business tools"];
const PAYMENTS = ["Orange Money", "MyZaka", "Smega", "Bank transfer"];

// Built-in seed is also loaded by the backend until database listings are available.
const SEED = [
  { id: 1, title: "School Management System", type: "Web apps", seller: "Neo Kgosi", stack: "PHP, MySQL", price: 2500, demo: "https://example.com", desc: "Student records, fees, timetables and report cards for primary and junior secondary schools." },
  { id: 2, title: "Salon Booking Website", type: "Websites", seller: "Tebogo Molefe", stack: "HTML, CSS, JavaScript", price: 900, demo: "https://example.com", desc: "Clients pick a service and a time slot. The owner gets the booking by WhatsApp." },
  { id: 3, title: "Shop Stock and Sales Tracker", type: "Business tools", seller: "Kagiso Seretse", stack: "Next.js, Supabase", price: 1800, demo: "https://example.com", desc: "Track stock, daily sales and low-stock alerts for a small retail shop." },
  { id: 4, title: "Bus Route Finder", type: "Mobile apps", seller: "Lorato Dube", stack: "Flutter", price: 3200, demo: "https://example.com", desc: "Find combi and bus routes between towns, with stops and fares." },
  { id: 5, title: "Church Website with Events", type: "Websites", seller: "Thabo Mokgosi", stack: "WordPress, PHP", price: 700, demo: "https://example.com", desc: "Service times, an events calendar, sermon uploads and a contact page." },
  { id: 6, title: "Rental Property Manager", type: "Web apps", seller: "Mpho Phiri", stack: "Laravel, MySQL", price: 2200, demo: "https://example.com", desc: "Tenants, rent due dates, receipts and maintenance requests in one place." }
];

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pula = n => "P" + Number(n).toLocaleString("en-US");

// localStorage can be blocked, so every call is guarded.
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } }
};

// Only http(s) links are allowed, which blocks javascript: URLs in seller input.
const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };

const storedListings = store.get("kg_listings", []);
let mine = [];
let listings = [];
let type = "All";
let query = "";

function card(l) {
  const demo = safeUrl(l.demo);
  return `<article class="card">
    <p class="tag">${esc(l.type)}</p>
    <h2>${esc(l.title)}</h2>
    <p class="by">by ${esc(l.seller)}. Built with ${esc(l.stack)}.</p>
    <p class="desc">${esc(l.desc)}</p>
    ${demo ? `<a class="demo" href="${esc(demo)}" target="_blank" rel="noopener noreferrer">View live demo</a>` : ""}
    <a class="demo" href="listing.html?id=${encodeURIComponent(l.id)}">View listing details</a>
    <p class="price">${pula(l.price)}</p>
    <div class="acts">
      <button class="btn solid" data-act="buy" data-id="${l.id}" type="button">Buy original</button>
      <button class="btn" data-act="custom" data-id="${l.id}" type="button">Request custom version</button>
    </div>
  </article>`;
}

function render() {
  const list = listings.filter(l =>
    (type === "All" || l.type === type) &&
    [l.title, l.desc, l.stack, l.seller, l.type].join(" ").toLowerCase().includes(query));
  $("#count").textContent = `${list.length} ${list.length === 1 ? "listing" : "listings"}`;
  $("#grid").innerHTML = list.length
    ? list.map(card).join("")
    : `<p class="empty">Nothing matches that search. Try another word or clear the filter.</p>`;
}

function renderChips() {
  $("#chips").innerHTML = ["All", ...TYPES].map(t =>
    `<button class="chip" type="button" data-type="${t}" aria-pressed="${t === type}">${t}</button>`).join("");
}

/* Dialog helpers */
const dlg = $("#dlg"), body = $("#dlgBody");
const field = (n, l, t = "text", req = true) => t === "textarea"
  ? `<label>${l}<textarea name="${n}" rows="4" ${req ? "required" : ""}></textarea></label>`
  : `<label>${l}<input name="${n}" type="${t}" ${t === "number" ? 'min="1"' : ""} ${req ? "required" : ""}></label>`;
const select = (n, l, opts) => `<label>${l}<select name="${n}">${opts.map(o => `<option>${esc(o)}</option>`).join("")}</select></label>`;

function ask(title, sub, fields, label, done) {
  body.innerHTML = `<h2>${esc(title)}</h2><p class="sub">${esc(sub)}</p>
    <form>${fields}<div class="row">
      <button class="btn" type="button" data-close>Cancel</button>
      <button class="btn solid">${esc(label)}</button></div></form>`;
  body.querySelector("form").onsubmit = e => {
    e.preventDefault();
    done(Object.fromEntries(new FormData(e.target)));
    dlg.close();
  };
  dlg.showModal();
}

let timer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(timer);
  timer = setTimeout(() => t.classList.remove("on"), 3500);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data;
}

async function loadListings() {
  try {
    const data = await api("/api/listings");
    listings = data.listings || [];
  } catch (error) {
    listings = [...SEED];
  }
  render();
}

/* Actions */
function buy(l) {
  ask(`Buy ${l.title}`, `${pula(l.price)}. You get the original app and its source files.`,
    select("pay", "Pay with", PAYMENTS) + field("name", "Your name") + field("phone", "Phone number", "tel"),
    `Pay ${pula(l.price)}`,
    async d => {
      try {
        await api("/api/orders", {
          method: "POST",
          body: JSON.stringify({ listingId: l.id, pay: d.pay, name: d.name, phone: d.phone })
        });
        toast("Order submitted.");
      } catch (error) {
        toast(error.message === "Please sign in." ? "Please sign in before placing an order." : error.message);
      }
    });
}

function custom(l) {
  ask(`Request a custom ${l.title}`, `${l.seller} will reply with a price and a timeline.`,
    field("name", "Your name") + field("email", "Email", "email") +
    field("brief", "What should be different?", "textarea") + field("budget", "Budget in Pula", "number", false),
    "Send request",
    async d => {
      try {
        await api("/api/requests", {
          method: "POST",
          body: JSON.stringify({ listingId: l.id, ...d, budget: d.budget ? Number(d.budget) : null })
        });
        toast(`Request sent to ${l.seller}.`);
      } catch (error) {
        toast(error.message === "Please sign in." ? "Please sign in before sending a request." : error.message);
      }
    });
}

function sell() {
  ask("Sell your work", "Your listing appears on the page straight away.",
    field("title", "Name of the app or website") + select("type", "Type", TYPES) +
    field("seller", "Your name") + field("stack", "Tech stack") +
    field("price", "Price in Pula", "number") + field("demo", "Live demo link", "url", false) +
    field("desc", "What does it do?", "textarea"),
    "Publish listing",
    async d => {
      const l = { ...d, id: Date.now(), price: Math.max(1, Number(d.price) || 1) };
      try {
        await api("/api/listings", {
          method: "POST",
          body: JSON.stringify({ ...d, price: l.price, desc: d.desc })
        });
        await loadListings();
        toast("Published.");
      } catch (error) {
        toast(error.message === "Please sign in." ? "Please sign in before publishing a listing." : error.message);
      }
    });
}

/* Events */
$("#grid").addEventListener("click", e => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const l = listings.find(x => String(x.id) === b.dataset.id);
  if (l) (b.dataset.act === "buy" ? buy : custom)(l);
});
$("#chips").addEventListener("click", e => {
  const b = e.target.closest("[data-type]");
  if (!b) return;
  type = b.dataset.type;
  renderChips();
  loadListings();
});
$("#search").addEventListener("input", e => { query = e.target.value.trim().toLowerCase(); render(); });
if ($("#sellBtn")) $("#sellBtn").addEventListener("click", sell);
dlg.addEventListener("click", e => { if (e.target.closest("[data-close]")) dlg.close(); });

renderChips();
loadListings();
