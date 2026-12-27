// =====================================
// DIA DATA HUB - AUTHENTICATION
// YOUR TRUSTED DATA PLUG
// =====================================

const SUPABASE_URL = "https://brptpaoegpsfsupanwna.supabase.co";

const SUPABASE_KEY = "sb_publishable_VfKDdigI_WFNBjz18rwPOg_-4BzgwWq";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// HTML ELEMENTS
const authSection = document.getElementById("authSection");
const dashboard = document.getElementById("dashboard");
const authMessage = document.getElementById("authMessage");
const logoutBtn = document.getElementById("logoutBtn");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const tabs = document.querySelectorAll(".tab");

// MESSAGE
function showMessage(message, error = false) {
  authMessage.textContent = message;
  authMessage.style.color = error ? "#ff7777" : "#d6b46a";
}

// SWITCH LOGIN AND REGISTER
tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(item => item.classList.remove("active"));
    tab.classList.add("active");

    if (tab.dataset.tab === "login") {
      loginForm.classList.remove("hidden");
      registerForm.classList.add("hidden");
    } else {
      registerForm.classList.remove("hidden");
      loginForm.classList.add("hidden");
    }

    showMessage("");
  });
});

// REGISTER CUSTOMER
registerForm.addEventListener("submit", async event => {
  event.preventDefault();

  const fullName = document.getElementById("fullName").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const email = document.getElementById("registerEmail").value.trim();
  const password = document.getElementById("registerPassword").value;

  if (!fullName || !email || password.length < 8) {
    showMessage("Enter your name, valid email and password of at least 8 characters.", true);
    return;
  }

  const submitButton = registerForm.querySelector("button");
  submitButton.disabled = true;
  submitButton.textContent = "Creating account...";

  try {
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    });

    if (error) throw error;

    if (data.user && !data.session) {
      showMessage("Account created! Check your email to confirm it before login.");
    } else if (data.session) {
      showMessage("Account created successfully!");
    }

    registerForm.reset();

  } catch (error) {
    showMessage(error.message, true);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Create Account";
  }
});

// CUSTOMER LOGIN
loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const submitButton = loginForm.querySelector("button");
  submitButton.disabled = true;
  submitButton.textContent = "Signing in...";

  try {
    const { error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    showMessage("Login successful!");

  } catch (error) {
    showMessage(error.message, true);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Login Securely";
  }
});

// SHOW CUSTOMER DASHBOARD
async function showDashboard(session) {
  if (!session) {
    authSection.classList.remove("hidden");
    dashboard.classList.add("hidden");
    logoutBtn.classList.add("hidden");
    return;
  }

  const { data: profile, error } = await db
    .from("profiles")
    .select("full_name, role")
    .eq("id", session.user.id)
    .single();

  if (error) {
    showMessage("Could not load your profile. Please contact support.", true);
    await db.auth.signOut();
    return;
  }

  // This public customer dashboard does not grant admin privileges.
  authSection.classList.add("hidden");
  dashboard.classList.remove("hidden");
  logoutBtn.classList.remove("hidden");

  document.getElementById("userName").textContent =
    profile.full_name || "Customer";

  document.getElementById("userEmail").textContent =
    session.user.email || "";

  if (profile.role === "admin") {
    document.getElementById("userName").textContent =
      profile.full_name + " (Admin)";
  }
}

// LOGOUT
logoutBtn.addEventListener("click", async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    showMessage(error.message, true);
    return;
  }

  loginForm.reset();
  registerForm.reset();
  showMessage("You have logged out.");
});

// SESSION CHECK
db.auth.onAuthStateChange((event, session) => {
  if (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "TOKEN_REFRESHED") {
    setTimeout(() => showDashboard(session), 0);
  }
});

// INITIAL SESSION
(async function initializeApp() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    showMessage(error.message, true);
    return;
  }

  await showDashboard(data.session);
})();
