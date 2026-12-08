"use strict";

const esc = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pula = value => "P" + Number(value).toLocaleString("en-US");
const id = new URLSearchParams(location.search).get("id");
const detail = document.querySelector("#listingDetail");
const buyDialog = document.querySelector("#buyDialog");
const buyForm = document.querySelector("#buyForm");
let currentListing;

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("on");
  setTimeout(() => toast.classList.remove("on"), 3500);
}

async function load() {
  if (!id) {
    document.querySelector("#listingTitle").textContent = "Listing not found";
    document.querySelector("#listingSummary").textContent = "Choose a listing from Browse.";
    detail.innerHTML = '<a class="btn solid" href="browse.html">Browse listings</a>';
    return;
  }
  try {
    const response = await fetch("/api/listings");
    const data = await response.json();
    const listing = (data.listings || []).find(item => String(item.id) === id);
    if (!listing) throw new Error("Listing not found");
    currentListing = listing;
    document.querySelector("#listingTitle").textContent = listing.title;
    document.querySelector("#listingSummary").textContent = listing.desc;
    detail.innerHTML = `
      <p class="tag">${esc(listing.type)}</p>
      <h2>${esc(listing.title)}</h2>
      <p class="by">by ${esc(listing.seller)} · Built with ${esc(listing.stack)}</p>
      <p class="desc">${esc(listing.desc)}</p>
      <p class="price">${pula(listing.price)}</p>
      ${listing.demo ? `<a class="btn" href="${esc(listing.demo)}" target="_blank" rel="noopener noreferrer">View live demo</a>` : ""}
      <button class="btn solid" id="buyListing" type="button">Buy original</button>
    `;
  } catch (error) {
    document.querySelector("#listingTitle").textContent = "Listing unavailable";
    document.querySelector("#listingSummary").textContent = "Please return to Browse and try again.";
  }
}

detail.addEventListener("click", event => {
  if (!event.target.closest("#buyListing") || !currentListing) return;
  document.querySelector("#buySummary").textContent = `${currentListing.title} · ${pula(currentListing.price)}`;
  document.querySelector("#buyError").textContent = "";
  buyDialog.showModal();
});

document.querySelector("#cancelBuy").addEventListener("click", () => buyDialog.close());

buyForm.addEventListener("submit", async event => {
  event.preventDefault();
  const error = document.querySelector("#buyError");
  error.textContent = "";
  const formData = new FormData(buyForm);
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: currentListing.id,
        name: String(formData.get("name") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        pay: String(formData.get("pay") || "")
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not place your order.");
    buyDialog.close();
    buyForm.reset();
    showToast("Order submitted.");
  } catch (failure) {
    error.textContent = failure.message === "Please sign in."
      ? "Please sign in before placing an order."
      : failure.message;
  }
});

load();
