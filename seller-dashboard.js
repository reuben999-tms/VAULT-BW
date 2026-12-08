"use strict";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pula = value => "P" + Number(value).toLocaleString("en-US");
const panel = document.querySelector("#dashboardPanel");

function renderItems(items, kind) {
  if (!items.length) return `<p>No ${kind} yet.</p>`;
  return `<div class="grid">${items.map(item => `
    <article class="card">
      <p class="tag">${esc(item.status || "pending")}</p>
      <h3>${esc(item.title)}</h3>
      ${item.price ? `<p class="price">${pula(item.price)}</p>` : ""}
      ${item.buyer ? `<p class="by">Buyer: ${esc(item.buyer)}</p>` : ""}
      ${item.name ? `<p class="by">From: ${esc(item.name)}</p>` : ""}
      ${item.brief ? `<p class="desc">${esc(item.brief)}</p>` : ""}
      <p class="by">${esc(item.created_at || "")}</p>
    </article>
  `).join("")}</div>`;
}

async function load() {
  try {
    const meResponse = await fetch("/api/auth/me");
    const me = await meResponse.json();
    if (!me.user) {
      document.querySelector("#dashboardTitle").textContent = "Sign in required";
      document.querySelector("#dashboardLede").textContent = "Sign in to manage your listings.";
      panel.innerHTML = '<a class="btn solid" href="sign-in.html">Sign in</a>';
      return;
    }

    document.querySelector("#dashboardTitle").textContent = `Hello, ${me.user.name}`;
    document.querySelector("#dashboardLede").textContent = "Manage your listings, orders and custom requests.";
    const response = await fetch("/api/seller/dashboard");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Seller access is required.");

    document.querySelector("#dashboardStats").innerHTML = `
      <article class="card"><p>Listings</p><strong>${data.listings.length}</strong></article>
      <article class="card"><p>Orders</p><strong>${data.orders.length}</strong></article>
      <article class="card"><p>Custom requests</p><strong>${data.requests.length}</strong></article>
    `;
    panel.innerHTML = `
      <div class="dashboard-section"><div class="section-heading"><h2>Your listings</h2><a class="btn solid" href="sell.html">Add listing</a></div>${renderItems(data.listings, "listings")}</div>
      <div class="dashboard-section"><h2>Orders</h2>${renderItems(data.orders, "orders")}</div>
      <div class="dashboard-section"><h2>Custom requests</h2>${renderItems(data.requests, "custom requests")}</div>
    `;
  } catch (error) {
    panel.innerHTML = `<p class="err">${esc(error.message || "Could not load your dashboard.")}</p>`;
  }
}

load();
