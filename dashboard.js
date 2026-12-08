"use strict";

async function load() {
  const panel = document.querySelector("#dashboardPanel");
  try {
    const meResponse = await fetch("/api/auth/me");
    const me = await meResponse.json();
    if (!me.user) {
      document.querySelector("#dashboardTitle").textContent = "Sign in required";
      document.querySelector("#dashboardLede").textContent = "Sign in to view your dashboard.";
      panel.innerHTML = '<a class="btn solid" href="sign-in.html">Sign in</a>';
      return;
    }
    if (me.user.role === "seller") {
      window.location.replace("seller-dashboard.html");
      return;
    }
    if (me.user.role === "buyer") {
      window.location.replace("buyer-dashboard.html");
      return;
    }
    document.querySelector("#dashboardTitle").textContent = `Welcome, ${me.user.name}`;
    document.querySelector("#dashboardLede").textContent = me.user.role === "both"
      ? "Choose the dashboard that matches what you want to manage."
      : "Manage your VaultBW account.";
    if (me.user.role === "admin") {
      const response = await fetch("/api/admin/dashboard");
      const data = await response.json();
      document.querySelector("#dashboardStats").innerHTML = `<article class="card"><p>Users</p><strong>${data.users.length}</strong></article><article class="card"><p>Listings</p><strong>${data.listings.length}</strong></article><article class="card"><p>Orders</p><strong>${data.orders.length}</strong></article>`;
      panel.innerHTML = '<p>You are viewing the admin dashboard.</p>';
      return;
    }
    document.querySelector("#dashboardStats").innerHTML = "";
    panel.innerHTML = `
      <div class="dashboard-choices">
        <a class="card dashboard-choice" href="buyer-dashboard.html"><h2>Buyer dashboard</h2><p>Review your orders and custom requests.</p><span class="btn solid">Open buyer dashboard</span></a>
        <a class="card dashboard-choice" href="seller-dashboard.html"><h2>Seller dashboard</h2><p>Manage your listings, orders and buyer requests.</p><span class="btn solid">Open seller dashboard</span></a>
      </div>
    `;
  } catch {
    panel.innerHTML = '<p class="err">Could not load the dashboard.</p>';
  }
}

load();
