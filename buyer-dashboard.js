"use strict";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pula = value => "P" + Number(value).toLocaleString("en-US");
const panel = document.querySelector("#dashboardPanel");

function renderRows(items, kind) {
  if (!items.length) return `<p>No ${kind} yet. <a href="browse.html">Browse listings</a> to get started.</p>`;
  return `<div class="grid">${items.map(item => `
    <article class="card">
      <p class="tag">${esc(item.status)}</p>
      <h3>${esc(item.title)}</h3>
      ${kind === "orders"
        ? `<p class="price">${pula(item.price)}</p><p class="by">Payment: ${esc(item.payment)}</p>`
        : `<p class="desc">${esc(item.brief)}</p>${item.budget ? `<p class="price">Budget: ${pula(item.budget)}</p>` : ""}`}
      <p class="by">Submitted ${esc(item.created_at)}</p>
    </article>
  `).join("")}</div>`;
}

async function load() {
  try {
    const meResponse = await fetch("/api/auth/me");
    const me = await meResponse.json();
    if (!me.user) {
      document.querySelector("#dashboardTitle").textContent = "Sign in required";
      document.querySelector("#dashboardLede").textContent = "Sign in to view your orders and requests.";
      panel.innerHTML = '<a class="btn solid" href="sign-in.html">Sign in</a>';
      return;
    }

    document.querySelector("#dashboardTitle").textContent = `Hello, ${me.user.name}`;
    document.querySelector("#dashboardLede").textContent = "Your purchases and custom project requests.";
    const response = await fetch("/api/buyer/dashboard");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load your buyer dashboard.");

    document.querySelector("#dashboardStats").innerHTML = `
      <article class="card"><p>Orders</p><strong>${data.orders.length}</strong></article>
      <article class="card"><p>Custom requests</p><strong>${data.requests.length}</strong></article>
    `;
    panel.innerHTML = `
      <div class="dashboard-section"><h2>Your orders</h2>${renderRows(data.orders, "orders")}</div>
      <div class="dashboard-section"><h2>Your custom requests</h2>${renderRows(data.requests, "requests")}</div>
    `;
  } catch (error) {
    panel.innerHTML = `<p class="err">${esc(error.message || "Could not load your dashboard.")}</p>`;
  }
}

load();
