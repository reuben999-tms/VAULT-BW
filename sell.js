"use strict";

const form = document.querySelector("#sellForm");
const error = document.querySelector("#sellError");
const status = document.querySelector("#sellStatus");

form.addEventListener("submit", async event => {
  event.preventDefault();
  error.textContent = "";
  status.textContent = "";
  const data = Object.fromEntries(new FormData(form));
  try {
    const response = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, price: Number(data.price), description: data.desc })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not publish listing.");
    status.textContent = "Listing published.";
    form.reset();
  } catch (failure) {
    error.textContent = failure.message === "Please sign in." ? "Please sign in before publishing a listing." : failure.message;
  }
});
