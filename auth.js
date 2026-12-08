"use strict";

const form = document.querySelector("#authForm");
const modeIn = document.querySelector("#modeIn");
const modeUp = document.querySelector("#modeUp");
const upOnly = document.querySelector("#upOnly");
const termsRow = document.querySelector("#termsRow");
const pwHint = document.querySelector("#pwHint");
const forgotRow = document.querySelector("#forgotRow");
const submit = document.querySelector("#submit");
const title = document.querySelector("#title");
const lede = document.querySelector("#lede");
const password = document.querySelector("#pw");
const showPw = document.querySelector("#showPw");
const error = document.querySelector("#err");
const status = document.querySelector("#status");

let mode = "in";
let dashboardPath = "buyer-dashboard.html";

function dashboardForRole(role) {
  if (role === "admin") return "dashboard.html";
  if (role === "seller") return "seller-dashboard.html";
  if (role === "both") return "dashboard.html";
  return "buyer-dashboard.html";
}

const readStore = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The page remains usable if browser storage is unavailable.
  }
};

const setMode = nextMode => {
  mode = nextMode;
  const creating = mode === "up";

  modeIn.setAttribute("aria-pressed", String(!creating));
  modeUp.setAttribute("aria-pressed", String(creating));
  upOnly.hidden = !creating;
  termsRow.hidden = !creating;
  pwHint.hidden = !creating;
  forgotRow.hidden = creating;
  password.autocomplete = creating ? "new-password" : "current-password";
  title.textContent = creating ? "Create your account" : "Welcome back";
  lede.textContent = creating
    ? "Join VaultBW to buy or sell digital work."
    : "Sign in to manage your orders and listings.";
  submit.textContent = creating ? "Create account" : "Sign in";
  error.textContent = "";
  status.textContent = "";
};

modeIn.addEventListener("click", () => setMode("in"));
modeUp.addEventListener("click", () => setMode("up"));

showPw.addEventListener("click", () => {
  const visible = password.type === "text";
  password.type = visible ? "password" : "text";
  showPw.textContent = visible ? "Show" : "Hide";
  showPw.setAttribute("aria-pressed", String(!visible));
  password.focus();
});

document.querySelector("#forgot").addEventListener("click", async event => {
  event.preventDefault();
  const email = form.elements.email.value.trim();
  if (!email) {
    error.textContent = "Enter your email address first.";
    form.elements.email.focus();
    return;
  }
  try {
    const response = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await response.json();
    status.textContent = data.message || "If an account exists, reset instructions will be sent.";
    error.textContent = "";
  } catch {
    error.textContent = "Could not connect to the server.";
  }
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  error.textContent = "";
  status.textContent = "";

  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim().toLowerCase();
  const pass = String(data.get("password") || "");

  if (!email || !pass) {
    error.textContent = "Enter both your email and password.";
    return;
  }

  if (mode === "up") {
    if (!name) {
      error.textContent = "Enter your full name.";
      form.elements.name.focus();
      return;
    }
    if (pass.length < 8) {
      error.textContent = "Use at least 8 characters for your password.";
      password.focus();
      return;
    }
    if (!data.get("terms")) {
      error.textContent = "Please agree to the terms and privacy policy.";
      return;
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password: pass, role: String(data.get("role") || "buyer") })
      });
      const result = await response.json();
      if (!response.ok) {
        error.textContent = result.error || "Could not create your account.";
        return;
      }
      dashboardPath = dashboardForRole(result.user.role);
      status.textContent = "Account created. You are now signed in.";
    } catch {
      error.textContent = "Could not connect to the server.";
      return;
    }
  } else {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: pass })
      });
      const result = await response.json();
      if (!response.ok) {
        error.textContent = result.error || "Email or password is incorrect.";
        password.focus();
        return;
      }
      dashboardPath = dashboardForRole(result.user.role);
      status.textContent = "Signed in successfully.";
    } catch {
      error.textContent = "Could not connect to the server.";
      return;
    }
  }

  form.reset();
  window.location.assign(dashboardPath);
});
