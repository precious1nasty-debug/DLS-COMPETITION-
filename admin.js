// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 2 — FIREBASE, AUTHENTICATION & CORE DATA
// =========================================================

import {
  initializeApp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  deleteDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBbknvIO-87ff0lOCSUHtJlPs_CyhkTDnE",
  authDomain: "dls-competition.firebaseapp.com",
  projectId: "dls-competition",
  storageBucket: "dls-competition.firebasestorage.app",
  messagingSenderId: "855283628558",
  appId: "1:855283628558:web:c7c4335e13da16a8775a5f",
  measurementId: "G-1CFJFVHBXZ"
};

const firebaseApp = initializeApp(firebaseConfig);
const firebaseDb = getFirestore(firebaseApp);
const firebaseAuth = getAuth(firebaseApp);

window.db = firebaseDb;
window.auth = firebaseAuth;
window.firebaseReady = true;

const ADMIN_EMAIL = "obakimoprecious07@gmail.com";

let teams = [];
let fixtures = [];
let registrations = [];

let season = {
  format: "league",
  started: false,
  formatLocked: false,
  phase: "registration",
  startDate: "",
  endDate: "",
  legs: 1,
  matchesPerTeam: 4,
  knockoutLegs: 1,
  qualificationCount: 0
};

let knockout = {
  enabled: false,
  qualificationCount: 0,
  drawLocked: false,
  roundOf16: [],
  quarterFinals: [],
  semiFinals: [],
  thirdPlace: null,
  final: null
};

let champions = {
  champion: "",
  runnerUp: "",
  thirdPlace: ""
};

let trophyCabinet = [];

let competitionUnsubscribe = null;
let registrationUnsubscribe = null;

const adminLogin = document.getElementById("adminLogin");
const adminDashboard = document.getElementById("adminDashboard");

const adminLoginForm =
  document.getElementById("adminLoginForm");

const adminLoginButton =
  document.getElementById("adminLoginButton");

const adminEmail =
  document.getElementById("adminEmail");

const adminPassword =
  document.getElementById("adminPassword");

const adminLoginMessage =
  document.getElementById("adminLoginMessage");

const pendingRegistrations =
  document.getElementById("pendingRegistrations");

const adminSeasonDetails =
  document.getElementById("adminSeasonDetails");

const competitionFormat =
  document.getElementById("competitionFormat");

const seasonStart =
  document.getElementById("seasonStart");

const seasonEnd =
  document.getElementById("seasonEnd");

const legFormat =
  document.getElementById("legFormat");

const leagueSettings =
  document.getElementById("leagueSettings");

const championsSettings =
  document.getElementById("championsSettings");

const matchesPerTeam =
  document.getElementById("matchesPerTeam");

const matchesPerTeamSuggestion =
  document.getElementById("matchesPerTeamSuggestion");

const knockoutLegFormat =
  document.getElementById("knockoutLegFormat");

const championsQualificationInfo =
  document.getElementById("championsQualificationInfo");

const generateFixturesButton =
  document.getElementById("generateFixturesButton");

const startSeasonButton =
  document.getElementById("startSeasonButton");

const reopenRegistrationButton =
  document.getElementById("reopenRegistrationButton");

const manageTeamsButton =
  document.getElementById("manageTeamsButton");

const adminTeamList =
  document.getElementById("adminTeamList");

const adminTableTitle =
  document.getElementById("adminTableTitle");

const qualificationLegend =
  document.getElementById("qualificationLegend");

const adminLeagueTable =
  document.getElementById("adminLeagueTable");

const adminFixtureTitle =
  document.getElementById("adminFixtureTitle");

const adminFixtureList =
  document.getElementById("adminFixtureList");

const adminKnockoutSection =
  document.getElementById("adminKnockoutSection");

const knockoutQualificationStatus =
  document.getElementById("knockoutQualificationStatus");

const drawKnockoutButton =
  document.getElementById("drawKnockoutButton");

const knockoutDrawStatus =
  document.getElementById("knockoutDrawStatus");

const adminKnockoutList =
  document.getElementById("adminKnockoutList");

const adminChampionsSection =
  document.getElementById("adminChampionsSection");

const adminChampionsResults =
  document.getElementById("adminChampionsResults");

const championsPrizeAmount =
  document.getElementById("championsPrizeAmount");

const championsPrizeCurrency =
  document.getElementById("championsPrizeCurrency");

const saveChampionsPrizeButton =
  document.getElementById("saveChampionsPrizeButton");

const championsPrizeMessage =
  document.getElementById("championsPrizeMessage");

const championsPrizeEnabled =
  document.getElementById("championsPrizeEnabled");

// LOGIN HANDLER IS ATTACHED EARLY SO DASHBOARD CODE CANNOT BLOCK IT.
if (adminLoginButton) {
  adminLoginButton.addEventListener("click", handleAdminLogin);
}

const forgotPasswordButton =
  document.getElementById("forgotPasswordButton");

if (forgotPasswordButton) {
  forgotPasswordButton.addEventListener("click", handleAdminPasswordReset);
}


const clearCompetitionButton =
  document.getElementById("clearCompetitionButton");

const logoutButton =
  document.getElementById("logoutButton");

const seasonControlMessage =
  document.getElementById("seasonControlMessage");


const trophyTeamNameInput = document.getElementById("trophyTeamName");
const addTrophyButton = document.getElementById("addTrophyButton");
const trophyCabinetMessage = document.getElementById("trophyCabinetMessage");
const adminTrophyCabinetList = document.getElementById("adminTrophyCabinetList");

// =========================================================
// ADMIN NAVIGATION — restored from the known-working baseline
// =========================================================

const adminNavButtons =
  document.querySelectorAll(".admin-nav-button");

const adminPageSections =
  document.querySelectorAll(".admin-page-section");

function showAdminPage(page) {
  adminPageSections.forEach(function(section) {
    section.style.display =
      section.dataset.adminPageSection === page ? "" : "none";
  });

  adminNavButtons.forEach(function(button) {
    button.classList.toggle(
      "active",
      button.dataset.adminPage === page
    );
  });
}

adminNavButtons.forEach(function(button) {
  button.addEventListener("click", function() {
    showAdminPage(button.dataset.adminPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

showAdminPage("registrations");


// Required HTML escaping helper used throughout admin rendering.
function escapeHTML(value) {
  const div = document.createElement("div");
  div.textContent = String(value ?? "");
  return div.innerHTML;
}


function getCabinetTeam(record) {
  return String(record?.teamName || record?.champion || "").trim();
}
function getCabinetCount(record) {
  const value = Number(record?.trophies);
  return Number.isInteger(value) && value >= 0 ? value : (record?.champion ? 1 : 0);
}
function mergeLegacyTrophyRecords(data) {
  const totals = new Map();
  for (const record of [
    ...(Array.isArray(data?.leagueHistory) ? data.leagueHistory : []),
    ...(Array.isArray(data?.championsHistory) ? data.championsHistory : [])
  ]) {
    const teamName = getCabinetTeam(record);
    if (!teamName) continue;
    const key = teamName.toLocaleLowerCase();
    const previous = totals.get(key);
    totals.set(key, {
      id: previous?.id || "cabinet-" + key.replace(/[^a-z0-9]+/g, "-"),
      teamName: previous?.teamName || teamName,
      trophies: (previous?.trophies || 0) + getCabinetCount(record)
    });
  }
  return [...totals.values()];
}
function renderAdminTrophyCabinet() {
  if (!adminTrophyCabinetList) return;
  const rows = [...trophyCabinet].sort((a, b) =>
    getCabinetCount(b) - getCabinetCount(a) ||
    getCabinetTeam(a).localeCompare(getCabinetTeam(b))
  );
  if (!rows.length) {
    adminTrophyCabinetList.innerHTML = "<p>No trophy records yet.</p>";
    return;
  }
  adminTrophyCabinetList.innerHTML = `
    <table class="trophy-record-table">
      <thead><tr><th>Team Name</th><th>Total Trophies</th><th>Action</th></tr></thead>
      <tbody>${rows.map(record => `
        <tr>
          <td>${escapeHTML(getCabinetTeam(record))}</td>
          <td><strong>🏆 ${getCabinetCount(record)}</strong></td>
          <td>
            <button type="button" class="increase-team-trophy-button" data-increase-team-trophy="${escapeHTML(record.id)}">➕ Increase +1 Trophy</button>
            <button type="button" class="rename-team-trophy-button" data-rename-team-trophy="${escapeHTML(record.id)}">✏️ Edit Name</button>
          </td>
        </tr>
      `).join("")}</tbody>
    </table>`;
}
async function increaseOneTrophy(recordId) {
  const existing = trophyCabinet.find(record => String(record.id) === String(recordId));
  if (!existing) {
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "Team record not found. Refresh and try again.";
    return;
  }
  const teamName = getCabinetTeam(existing);
  const count = getCabinetCount(existing);
  if (!window.confirm("Are you sure you want to add 1 trophy to " + teamName + "? Their total will increase from " + count + " to " + (count + 1) + ". This cannot be undone.")) return;

  const nextCabinet = trophyCabinet.map(record =>
    String(record.id) === String(recordId)
      ? { ...record, trophies: count + 1, updatedAt: Date.now() }
      : record
  );

  if (adminTrophyCabinetList) {
    adminTrophyCabinetList.querySelectorAll("button").forEach(button => button.disabled = true);
  }
  try {
    await setDoc(doc(window.db, "competition", "main"), { trophyCabinet: nextCabinet }, { merge: true });
    trophyCabinet = nextCabinet;
    renderAdminTrophyCabinet();
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "✅ One trophy added to " + teamName + ".";
  } catch (error) {
    console.error("Trophy Cabinet increment failed:", error);
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "❌ Could not add trophy: " + (error?.message || "Unknown error.");
    renderAdminTrophyCabinet();
  }
}
async function renameCabinetTeam(recordId) {
  const existing = trophyCabinet.find(record => String(record.id) === String(recordId));
  if (!existing) {
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "Team record not found. Refresh and try again.";
    return;
  }

  const oldName = getCabinetTeam(existing);
  const enteredName = window.prompt("Enter the new name for " + oldName + ":", oldName);
  if (enteredName === null) return;

  const newName = enteredName.trim().replace(/\\s+/g, " ");
  if (!newName) {
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "Team name cannot be empty.";
    return;
  }
  if (newName === oldName) return;

  const duplicate = trophyCabinet.find(record =>
    String(record.id) !== String(recordId) &&
    getCabinetTeam(record).toLocaleLowerCase() === newName.toLocaleLowerCase()
  );
  if (duplicate) {
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "Another team already uses that name. Choose a different name.";
    return;
  }
  if (!window.confirm("Change the team name from " + oldName + " to " + newName + "? Its trophy total will remain unchanged.")) return;

  const nextCabinet = trophyCabinet.map(record =>
    String(record.id) === String(recordId)
      ? { ...record, teamName: newName, updatedAt: Date.now() }
      : record
  );

  if (adminTrophyCabinetList) {
    adminTrophyCabinetList.querySelectorAll("button").forEach(button => button.disabled = true);
  }
  try {
    await setDoc(doc(window.db, "competition", "main"), { trophyCabinet: nextCabinet }, { merge: true });
    trophyCabinet = nextCabinet;
    renderAdminTrophyCabinet();
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "✅ Team name changed. Its trophy total was preserved.";
  } catch (error) {
    console.error("Trophy Cabinet rename failed:", error);
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "❌ Could not change team name: " + (error?.message || "Unknown error.");
    renderAdminTrophyCabinet();
  }
}

if (adminTrophyCabinetList) {
  adminTrophyCabinetList.addEventListener("click", function(event) {
    const renameButton = event.target.closest("[data-rename-team-trophy]");
    if (renameButton) {
      renameCabinetTeam(renameButton.dataset.renameTeamTrophy);
      return;
    }
    const increaseButton = event.target.closest("[data-increase-team-trophy]");
    if (!increaseButton) return;
    increaseOneTrophy(increaseButton.dataset.increaseTeamTrophy);
  });
}
async function addOneTrophy() {
  const teamName = String(trophyTeamNameInput?.value || "").trim();
  if (!teamName) {
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "Enter a team name first.";
    return;
  }
  const existing = trophyCabinet.find(record =>
    getCabinetTeam(record).toLocaleLowerCase() === teamName.toLocaleLowerCase()
  );
  if (existing) {
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "This team is already in the Trophy Cabinet. Use its Increase +1 Trophy button below.";
    return;
  }
  if (!window.confirm("Are you sure you want to add " + teamName + " with 1 trophy? This cannot be undone.")) return;

  const nextCabinet = [...trophyCabinet, {
    id: "cabinet-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
    teamName,
    trophies: 1,
    updatedAt: Date.now()
  }];

  if (addTrophyButton) addTrophyButton.disabled = true;
  try {
    await setDoc(doc(window.db, "competition", "main"), { trophyCabinet: nextCabinet }, { merge: true });
    trophyCabinet = nextCabinet;
    if (trophyTeamNameInput) trophyTeamNameInput.value = "";
    renderAdminTrophyCabinet();
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "✅ " + teamName + " added with 1 trophy. Use the button beside the team to increase its total.";
  } catch (error) {
    console.error("Trophy Cabinet update failed:", error);
    if (trophyCabinetMessage) trophyCabinetMessage.textContent = "❌ Could not add team: " + (error?.message || "Unknown error.");
  } finally {
    if (addTrophyButton) addTrophyButton.disabled = false;
  }
}
if (addTrophyButton) addTrophyButton.addEventListener("click", addOneTrophy);

function normalizeTeamName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function getTeamName(team) {
  return team?.teamName || team?.name || "";
}

function getPlayerName(team) {
  return team?.playerName || team?.player || "";
}

function teamKey(name) {
  return normalizeTeamName(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 80);
}

function createDefaultSeason() {
  return {
    format: "league",
    started: false,
    formatLocked: false,
    phase: "registration",
    startDate: "",
    endDate: "",
    legs: 1,
    matchesPerTeam: 4,
    knockoutLegs: 1,
    qualificationCount: 0
  };
}

function createDefaultKnockout() {
  return {
    enabled: false,
    qualificationCount: 0,
    drawLocked: false,
    roundOf16: [],
    quarterFinals: [],
    semiFinals: [],
    thirdPlace: null,
    final: null
  };
}

function createDefaultChampions() {
  return {
    champion: "",
    runnerUp: "",
    thirdPlace: "",
    prizeAmount: "",
    prizeCurrency: "₦",
    prizeEnabled: false
  };
}

function normalizeCompetitionData(data) {
  const oldSeason = data?.season || {};

  season = {
    ...createDefaultSeason(),
    ...oldSeason,

    format:
      oldSeason.format === "champions"
        ? "champions"
        : "league",

    started:
      oldSeason.started === true,

    formatLocked:
      oldSeason.formatLocked === true ||
      oldSeason.started === true,

    phase:
      oldSeason.phase ||
      (oldSeason.started
        ? "league"
        : "registration"),

    startDate:
      oldSeason.startDate ||
      oldSeason.seasonStart ||
      "",

    endDate:
      oldSeason.endDate ||
      oldSeason.seasonEnd ||
      "",

    legs:
      Number(
        oldSeason.legs ??
        oldSeason.legFormat ??
        1
      ),

    matchesPerTeam:
      Number(
        oldSeason.matchesPerTeam ??
        4
      ),

    knockoutLegs:
      Number(
        oldSeason.knockoutLegs ??
        oldSeason.legs ??
        1
      ),

    qualificationCount:
      Number(
        oldSeason.qualificationCount ||
        0
      )
  };

  teams =
    Array.isArray(data?.teams)
      ? data.teams
      : [];

  fixtures =
    Array.isArray(data?.fixtures)
      ? data.fixtures
      : [];

  knockout = {
    ...createDefaultKnockout(),
    ...(data?.knockout || {}),

    roundOf16:
      Array.isArray(data?.knockout?.roundOf16)
        ? data.knockout.roundOf16
        : [],

    quarterFinals:
      Array.isArray(data?.knockout?.quarterFinals)
        ? data.knockout.quarterFinals
        : [],

    semiFinals:
      Array.isArray(data?.knockout?.semiFinals)
        ? data.knockout.semiFinals
        : []
  };

  champions = {
    ...createDefaultChampions(),
    ...(data?.champions || {})
  };

  trophyCabinet = Array.isArray(data?.trophyCabinet)
    ? data.trophyCabinet
    : mergeLegacyTrophyRecords(data);
}

async function loadCompetition() {
  if (!window.db) {
    console.error("Firestore is not available.");
    return;
  }

  try {
    const competitionRef =
      doc(window.db, "competition", "main");

    const snapshot =
      await getDoc(competitionRef);

    if (snapshot.exists()) {
      normalizeCompetitionData(
        snapshot.data()
      );
    } else {
      teams = [];
      fixtures = [];
      season = createDefaultSeason();
      knockout = createDefaultKnockout();
      champions = createDefaultChampions();
      trophyCabinet = [];
    }

    renderAdminTrophyCabinet();

    if (typeof renderAll === "function") {
      renderAll();
    }

  } catch (error) {
    console.error(
      "Competition loading failed:",
      error
    );

    if (seasonControlMessage) {
      seasonControlMessage.textContent =
        "❌ Failed to load competition data.";
    }
  }
}

async function saveCompetition() {
  if (!window.db) {
    console.error("Firestore is not available.");
    return false;
  }

  try {
    const competitionRef =
      doc(window.db, "competition", "main");

    await setDoc(
      competitionRef,
      {
        season,
        teams,
        fixtures,
        knockout,
        champions,
        trophyCabinet
      },
      {
        merge: true
      }
    );

    return true;

  } catch (error) {
    console.error(
      "Competition save failed:",
      error
    );

    if (seasonControlMessage) {
      seasonControlMessage.textContent =
        "❌ Could not save competition: " +
        (error.message || "Unknown error.");
    }

    return false;
  }
}

// =========================================================
// ADMIN AUTHENTICATION
// =========================================================

let adminStartupInProgress = false;
let adminStartupUserUid = "";
let adminAuthReady = false;

function showLogin() {
  if (adminLogin) adminLogin.style.display = "block";
  if (adminDashboard) adminDashboard.style.display = "none";
}

function showDashboard() {
  if (adminLogin) adminLogin.style.display = "none";
  if (adminDashboard) adminDashboard.style.display = "block";
}

function setAdminLoginMessage(message) {
  if (adminLoginMessage) {
    adminLoginMessage.textContent = String(message || "");
  }
}

function getFirebaseErrorMessage(error) {
  const code = String(error?.code || "");

  if (code === "auth/invalid-credential" ||
      code === "auth/wrong-password" ||
      code === "auth/user-not-found") {
    return "❌ Incorrect email or password.";
  }

  if (code === "auth/too-many-requests") {
    return "❌ Too many login attempts. Try again later.";
  }

  if (code === "auth/network-request-failed") {
    return "❌ Network error. Check your internet connection.";
  }

  if (code === "auth/user-disabled") {
    return "❌ This admin account is disabled.";
  }

  if (code === "auth/operation-not-allowed") {
    return "❌ Email/password sign-in is disabled in Firebase Authentication.";
  }

  if (code === "auth/invalid-api-key") {
    return "❌ Firebase API configuration is invalid.";
  }

  if (code === "auth/app-deleted") {
    return "❌ Firebase app configuration is invalid.";
  }

  return "❌ Login failed: " +
    (error?.message || code || "Unknown Firebase error.");
}

async function handleAdminLogin() {
  if (!adminAuthReady || !window.auth) {
    setAdminLoginMessage("⏳ Firebase Authentication is still loading.");
    return;
  }

  const email =
    String(adminEmail?.value || "")
      .trim()
      .toLowerCase();

  const password =
    String(adminPassword?.value || "");

  if (!email || !password) {
    setAdminLoginMessage("⚠️ Enter your email and password.");
    return;
  }

  if (email !== ADMIN_EMAIL) {
    setAdminLoginMessage("❌ This account is not authorized.");
    return;
  }

  if (adminLoginButton) {
    adminLoginButton.disabled = true;
  }

  setAdminLoginMessage("⏳ Login started — Firebase Auth is being contacted...");
  console.log("[DLS ADMIN] login clicked", email);

  if (window.auth) {
    console.log("[DLS ADMIN] auth ready", window.auth.currentUser?.email || "no current user");
  }

  try {
    const loginPromise =
      signInWithEmailAndPassword(
        window.auth,
        email,
        password
      );

    const timeoutPromise =
      new Promise(function(_, reject) {
        setTimeout(function() {
          reject(
            new Error(
              "Firebase sign-in timed out. Check Firebase Authentication and your network connection."
            )
          );
        }, 15000);
      });

    console.log("[DLS ADMIN] signInWithEmailAndPassword started");

    const credential =
      await Promise.race([
        loginPromise,
        timeoutPromise
      ]);

    console.log("[DLS ADMIN] sign-in promise completed", credential?.user?.email || "NO USER");

    if (!credential?.user) {
      throw new Error(
        "Firebase did not return an authenticated user."
      );
    }

    const signedInEmail =
      String(credential.user.email || "")
        .trim()
        .toLowerCase();

    if (signedInEmail !== ADMIN_EMAIL) {
      await signOut(window.auth);
      throw new Error(
        "The authenticated account is not the authorized admin account."
      );
    }

    showDashboard();
    setAdminLoginMessage("✅ Login successful.");

  } catch (error) {
    console.error("Admin login failed:", error);
    console.error("[DLS ADMIN] login error code:", error?.code, "message:", error?.message);
    setAdminLoginMessage(
      getFirebaseErrorMessage(error)
    );

  } finally {
    if (adminLoginButton) {
      adminLoginButton.disabled = false;
    }
  }
}

window.handleAdminLogin = handleAdminLogin;

async function handleAdminPasswordReset() {
  if (!adminAuthReady || !window.auth) {
    setAdminLoginMessage("⏳ Firebase Authentication is still loading. Try again shortly.");
    return;
  }

  const email = String(adminEmail?.value || "").trim().toLowerCase();

  if (!email) {
    setAdminLoginMessage("⚠️ Enter your admin email address first.");
    adminEmail?.focus();
    return;
  }

  if (email !== ADMIN_EMAIL) {
    setAdminLoginMessage("❌ Password reset is only available for the authorized admin email.");
    return;
  }

  if (forgotPasswordButton) {
    forgotPasswordButton.disabled = true;
  }

  setAdminLoginMessage("📨 Sending password-reset email...");

  try {
    await sendPasswordResetEmail(window.auth, email);
    setAdminLoginMessage("✅ Password-reset email sent. Check your inbox and spam folder, then follow the link to choose a new password.");
  } catch (error) {
    console.error("Admin password reset failed:", error);
    const code = error?.code || "";
    let message = "❌ Could not send the reset email. " + (error?.message || "Please try again.");

    if (code === "auth/user-not-found") {
      message = "❌ No admin account was found for this email in the live Firebase project.";
    } else if (code === "auth/invalid-email") {
      message = "❌ Enter a valid admin email address.";
    } else if (code === "auth/too-many-requests") {
      message = "❌ Too many reset attempts. Please wait before trying again.";
    } else if (code === "auth/network-request-failed") {
      message = "❌ Network error. Check your internet connection and try again.";
    }

    setAdminLoginMessage(message);
  } finally {
    if (forgotPasswordButton) {
      forgotPasswordButton.disabled = false;
    }
  }
}


function setupAuthentication() {
  if (!window.auth) {
    console.error("Firebase Auth is unavailable.");
    setAdminLoginMessage(
      "❌ Firebase Authentication is unavailable."
    );
    showLogin();
    return;
  }

  adminAuthReady = true;
  showLogin();
  console.log("[DLS ADMIN] authentication setup complete");

  onAuthStateChanged(
    window.auth,
    async function(user) {

      console.log("[DLS ADMIN] auth state:", user ? user.email : "SIGNED OUT");

      if (!user) {
        adminStartupInProgress = false;
        adminStartupUserUid = "";
        showLogin();

        if (!adminLoginMessage?.textContent ||
            adminLoginMessage.textContent === "⏳ Signing in...") {
          setAdminLoginMessage("");
        }

        return;
      }

      const email =
        String(user.email || "")
          .trim()
          .toLowerCase();

      if (email !== ADMIN_EMAIL) {
        console.warn(
          "Unauthorized Firebase account:",
          user.email
        );

        try {
          await signOut(window.auth);
        } catch (error) {
          console.error(
            "Unauthorized sign-out failed:",
            error
          );
        }

        adminStartupInProgress = false;
        adminStartupUserUid = "";
        showLogin();
        setAdminLoginMessage(
          "❌ This account is not authorized."
        );
        return;
      }

      if (
        adminStartupInProgress &&
        adminStartupUserUid === user.uid
      ) {
        return;
      }

      adminStartupInProgress = true;
      adminStartupUserUid = user.uid;

      showDashboard();
      setAdminLoginMessage("");

      try {
        await loadCompetition();
        normalizeKnockoutArrays();
        await advanceKnockoutStage();
        renderAll();
        refreshAdminDashboard();
        updateCompletedSeasonMessage();
        enforceChampionsCompletionLock();
        renderFinalCompetitionStatus();
        renderChampionsDataWarning();
        setupRegistrationListener();
        renderFirebaseStatus();
        runAdminFinalCheck();

      } catch (error) {
        console.error(
          "Authenticated admin startup failed:",
          error
        );

        showDashboard();

        if (seasonControlMessage) {
          seasonControlMessage.textContent =
            "⚠️ Admin signed in, but some dashboard data could not load: " +
            (
              error?.message ||
              "Please refresh the dashboard."
            );

          seasonControlMessage.style.display = "block";
        }
      }
    }
  );
}

function waitForFirebase() {
  return new Promise(function(resolve, reject) {

    if (window.firebaseReady &&
        window.auth &&
        window.db) {
      resolve();
      return;
    }

    let attempts = 0;

    const timer =
      setInterval(function() {

        attempts++;

        if (window.firebaseReady &&
            window.auth &&
            window.db) {
          clearInterval(timer);
          resolve();
          return;
        }

        if (attempts >= 100) {
          clearInterval(timer);

          setAdminLoginMessage(
            "❌ Firebase failed to initialize."
          );

          reject(
            new Error(
              "Firebase failed to initialize."
            )
          );
        }

      }, 100);
  });
}

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 3 — FORMAT CONTROL & CHAMPIONS SETTINGS
// =========================================================


// =========================================================
// GET CHAMPIONS QUALIFICATION COUNT
// =========================================================

function getChampionsQualificationCount(teamCount) {

  if (teamCount >= 9 && teamCount <= 16) {
    return 8;
  }

  if (teamCount >= 17 && teamCount <= 40) {
    return 16;
  }

  return 0;
}


// =========================================================
// GET CHAMPIONS FIRST KNOCKOUT ROUND
// =========================================================

function getChampionsFirstKnockoutRound() {

  if (season.qualificationCount === 8) {
    return "Quarter-finals";
  }

  if (season.qualificationCount === 16) {
    return "Round of 16";
  }

  return "";
}


// =========================================================
// CHECK WHETHER MATCHES PER TEAM WORKS
// =========================================================

function isMatchesPerTeamPossible(
  teamCount,
  matchesPerTeam
) {

  if (!Number.isInteger(teamCount)) {
    return false;
  }

  if (!Number.isInteger(matchesPerTeam)) {
    return false;
  }

  if (teamCount < 9 || teamCount > 40) {
    return false;
  }

  if (matchesPerTeam < 4 || matchesPerTeam > 8) {
    return false;
  }

  /*
   * Every match uses two team appearances.
   *
   * Therefore:
   *
   * teamCount × matchesPerTeam
   *
   * must be even.
   */

  return (
    (teamCount * matchesPerTeam) % 2 === 0
  );
}


// =========================================================
// FIND A WORKABLE MATCHES-PER-TEAM SUGGESTION
// =========================================================

function getSuggestedMatchesPerTeam(
  teamCount,
  requested
) {

  const requestedNumber =
    Number(requested);

  if (
    isMatchesPerTeamPossible(
      teamCount,
      requestedNumber
    )
  ) {
    return requestedNumber;
  }


  /*
   * Prefer the closest lower number.
   */

  for (
    let number = requestedNumber - 1;
    number >= 4;
    number--
  ) {

    if (
      isMatchesPerTeamPossible(
        teamCount,
        number
      )
    ) {
      return number;
    }
  }


  /*
   * If necessary, search upward.
   */

  for (
    let number = requestedNumber + 1;
    number <= 8;
    number++
  ) {

    if (
      isMatchesPerTeamPossible(
        teamCount,
        number
      )
    ) {
      return number;
    }
  }


  return null;
}


// =========================================================
// UPDATE MATCHES-PER-TEAM SUGGESTION
// =========================================================

function updateMatchesPerTeamSuggestion() {

  if (!matchesPerTeamSuggestion) {
    return;
  }


  const teamCount =
    teams.length;

  const requested =
    Number(
      matchesPerTeam?.value || 1
    );


  if (season.format !== "champions") {

    matchesPerTeamSuggestion.innerHTML = "";

    return;
  }


  if (teamCount < 9) {

    matchesPerTeamSuggestion.innerHTML =
      `
        <p>
          ⚠️ Champions League requires at least
          <strong>9 approved teams</strong>.
        </p>
      `;

    return;
  }


  if (teamCount > 40) {

    matchesPerTeamSuggestion.innerHTML =
      `
        <p>
          ⚠️ Champions League currently supports
          a maximum of <strong>40 teams</strong>.
        </p>
      `;

    return;
  }


  const suggested =
    getSuggestedMatchesPerTeam(
      teamCount,
      requested
    );


  if (suggested === requested) {

    matchesPerTeamSuggestion.innerHTML =
      `
        <p>
          ✅ ${requested} match${
            requested === 1 ? "" : "es"
          } per team works for
          ${teamCount} teams.
        </p>
      `;

    return;
  }


  if (suggested === null) {

    matchesPerTeamSuggestion.innerHTML =
      `
        <p>
          ⚠️ No workable number was found.
        </p>
      `;

    return;
  }


  matchesPerTeamSuggestion.innerHTML =
    `
      <p>
        ⚠️ ${requested} match${
          requested === 1 ? "" : "es"
        } per team cannot give every team
        exactly that number of matches with
        ${teamCount} teams.
      </p>

      <p>
        💡 Suggested:
        <strong>${suggested} match${
          suggested === 1 ? "" : "es"
        } per team</strong>
      </p>
    `;
}


// =========================================================
// UPDATE QUALIFICATION INFORMATION
// =========================================================

function updateChampionsQualificationInfo() {

  if (!championsQualificationInfo) {
    return;
  }


  const teamCount =
    teams.length;


  if (teamCount < 9) {

    championsQualificationInfo.innerHTML =
      `
        <p>
          🔒 Champions League cannot start yet.
        </p>

        <p>
          Minimum:
          <strong>9 approved teams</strong>
        </p>

        <p>
          Current:
          <strong>${teamCount} teams</strong>
        </p>
      `;

    return;
  }


  if (teamCount > 40) {

    championsQualificationInfo.innerHTML =
      `
        <p>
          ⚠️ Maximum:
          <strong>40 teams</strong>
        </p>

        <p>
          Current:
          <strong>${teamCount} teams</strong>
        </p>
      `;

    return;
  }


  const qualificationCount =
    getChampionsQualificationCount(
      teamCount
    );


  const firstRound =
    qualificationCount === 8
      ? "Quarter-finals"
      : "Round of 16";


  championsQualificationInfo.innerHTML =
    `
      <p>
        👥 Approved teams:
        <strong>${teamCount}</strong>
      </p>

      <p>
        🟢 Teams qualifying for knockout:
        <strong>${qualificationCount}</strong>
      </p>

      <p>
        🏆 Knockout begins:
        <strong>${firstRound}</strong>
      </p>
    `;
}


// =========================================================
// SHOW CORRECT FORMAT SETTINGS
// =========================================================

function updateFormatSettings() {

  const format =
    competitionFormat?.value ||
    season.format ||
    "league";


  if (format === "champions") {

    if (leagueSettings) {
      leagueSettings.style.display =
        "none";
    }

    if (championsSettings) {
      championsSettings.style.display =
        "block";
    }

    updateMatchesPerTeamSuggestion();

    updateChampionsQualificationInfo();

  } else {

    if (leagueSettings) {
      leagueSettings.style.display =
        "block";
    }

    if (championsSettings) {
      championsSettings.style.display =
        "none";
    }

    if (matchesPerTeamSuggestion) {
      matchesPerTeamSuggestion.innerHTML =
        "";
    }
  }
}


// =========================================================
// COMPETITION FORMAT SELECTOR
// =========================================================

if (competitionFormat) {

  competitionFormat.addEventListener(
    "change",
    async function() {

      if (
        season.started ||
        season.formatLocked
      ) {

        competitionFormat.value =
          season.format;

        updateFormatSettings();
        updateSeasonControlState();

        if (seasonControlMessage) {
          seasonControlMessage.textContent =
            "🔒 Competition format is locked because the season has started.";
        }

        return;
      }


      const newFormat =
        competitionFormat.value;

      const previousFormat = season.format;
      const previousPhase = season.phase;
      const previousFixtures = fixtures;
      const previousKnockout = knockout;
      const previousChampions = champions;
      const previousQualificationCount = season.qualificationCount;


      /*
       * If existing fixtures/results belong
       * to the current competition, do not
       * silently switch formats.
       */

      if (
        fixtures.length > 0 &&
        newFormat !== season.format
      ) {

        const confirmed =
          confirm(
            "⚠️ CHANGE COMPETITION FORMAT?\n\n" +
            "Existing fixtures and results belong to the current " +
            (season.format === "champions"
              ? "Champions League"
              : "League") +
            " competition.\n\n" +
            "Changing the format will clear the existing fixtures " +
            "and results.\n\n" +
            "Approved teams will NOT be deleted.\n\n" +
            "Continue?"
          );


        if (!confirmed) {
          competitionFormat.value = season.format;
          updateFormatSettings();
          updateSeasonControlState();
          return;
        }


        /*
         * Clear only competition-specific
         * data before changing format.
         */

        fixtures = [];
        knockout = createDefaultKnockout();
        champions = createDefaultChampions();
        season.qualificationCount = 0;
        season.phase = "registration";
      }


      /*
       * Apply and immediately persist the
       * selected format before enabling its
       * dependent settings.
       */

      season.format = newFormat;
      season.phase = "registration";

      updateFormatSettings();
      updateMatchesPerTeamSuggestion();
      updateChampionsQualificationInfo();
      updateSeasonControlState();

      if (seasonControlMessage) {
        seasonControlMessage.textContent =
          "⏳ Saving " +
          (newFormat === "champions" ? "Champions League" : "League") +
          " format...";
      }

      const saved = await saveCompetition();

      if (!saved) {
        season.format = previousFormat;
        season.phase = previousPhase;
        fixtures = previousFixtures;
        knockout = previousKnockout;
        champions = previousChampions;
        season.qualificationCount = previousQualificationCount;
        competitionFormat.value = previousFormat;
        updateFormatSettings();
        updateSeasonControlState();

        if (seasonControlMessage) {
          seasonControlMessage.textContent =
            "❌ Format was not saved. Your previous competition settings have been restored.";
        }
        return;
      }

      if (seasonControlMessage) {
        seasonControlMessage.textContent =
          "✅ " +
          (newFormat === "champions" ? "Champions League" : "League") +
          " selected and saved. Configure the season settings before starting.";
      }
    }
  );
}


// =========================================================
// MATCHES PER TEAM SELECTOR
// =========================================================

if (matchesPerTeam) {

  matchesPerTeam.addEventListener(
    "change",
    function() {

      if (
        season.started ||
        season.formatLocked
      ) {

        matchesPerTeam.value =
          String(
            season.matchesPerTeam || 4
          );

        return;
      }


      const newValue =
        Number(
          matchesPerTeam.value
        );


      /*
       * Changing matches per team after
       * fixtures have already been generated
       * would make the settings disagree
       * with those fixtures.
       */

      if (
        fixtures.length > 0 &&
        season.format === "champions" &&
        newValue !== Number(
          season.matchesPerTeam || 4
        )
      ) {

        const confirmed =
          confirm(
            "⚠️ CHANGE MATCHES PER TEAM?\n\n" +
            "Champions League fixtures have already been generated.\n\n" +
            "Changing this setting will clear the existing fixtures and results.\n\n" +
            "Approved teams will NOT be deleted.\n\n" +
            "Continue?"
          );


        if (!confirmed) {

          matchesPerTeam.value =
            String(
              season.matchesPerTeam || 4
            );

          return;
        }


        fixtures = [];

        knockout =
          createDefaultKnockout();

        champions =
          createDefaultChampions();

        season.qualificationCount =
          0;

        season.phase =
          "registration";
      }


      updateMatchesPerTeamSuggestion();
    }
  );
}


// =========================================================
// KNOCKOUT LEG SELECTOR
// =========================================================

if (knockoutLegFormat) {

  knockoutLegFormat.addEventListener(
    "change",
    async function() {

      if (
        season.format !== "champions" ||
        !season.started ||
        !areLeagueFixturesComplete() ||
        knockout.drawLocked ||
        season.phase === "completed"
      ) {

        knockoutLegFormat.value =
          String(
            season.knockoutLegs || 1
          );

        return;
      }


      const newValue =
        Number(
          knockoutLegFormat.value
        );


      /*
       * Existing knockout data must not
       * use a different number of legs.
       */

      const knockoutExists =
        knockout.roundOf16.length > 0 ||
        knockout.quarterFinals.length > 0 ||
        knockout.semiFinals.length > 0 ||
        knockout.final !== null ||
        knockout.thirdPlace !== null;


      if (
        knockoutExists &&
        newValue !== Number(
          season.knockoutLegs || 1
        )
      ) {

        const confirmed =
          confirm(
            "⚠️ CHANGE KNOCKOUT LEGS?\n\n" +
            "Existing knockout data uses the current leg setting.\n\n" +
            "Changing this setting will clear the existing knockout stage.\n\n" +
            "League-phase fixtures and approved teams will NOT be deleted.\n\n" +
            "Continue?"
          );


        if (!confirmed) {

          knockoutLegFormat.value =
            String(
              season.knockoutLegs || 1
            );

          return;
        }


        knockout =
          createDefaultKnockout();

        champions =
          createDefaultChampions();
      }


      const previousValue =
        Number(
          season.knockoutLegs || 1
        );

      season.knockoutLegs =
        newValue;

      const saved =
        await saveCompetition();

      if (!saved) {

        season.knockoutLegs =
          previousValue;

        knockoutLegFormat.value =
          String(previousValue);

        return;
      }

      if (seasonControlMessage) {

        seasonControlMessage.textContent =
          "✅ Knockout format updated. You can now draw the knockout stage.";
      }

      updateSeasonControlState();
    }
  );
}


// =========================================================
// UPDATE FORMAT WHEN TEAM COUNT CHANGES
// =========================================================

function updateChampionsSettingsFromTeams() {

  updateMatchesPerTeamSuggestion();

  updateChampionsQualificationInfo();

  updateCalculatedLeagueEndDate();
}


// =========================================================
// SEASON INFORMATION DISPLAY
// =========================================================

function renderSeasonDetails() {

  if (!adminSeasonDetails) {
    return;
  }


  const formatName =
    season.format === "champions"
      ? "🏆 Champions League"
      : "⚽ League";


  if (!season.started) {

    adminSeasonDetails.innerHTML =
      `
        <div class="season-card">

          <p>
            <strong>Format:</strong>
            ${formatName}
          </p>

          <p>
            <strong>Status:</strong>
            🟡 Season has not started.
          </p>

          ${
            season.startDate
              ? `
                <p>
                  <strong>Start:</strong>
                  ${escapeHTML(
                    season.startDate
                  )}
                </p>
              `
              : ""
          }

          ${
            season.endDate
              ? `
                <p>
                  <strong>End:</strong>
                  ${escapeHTML(
                    season.endDate
                  )}
                </p>
              `
              : ""
          }

        </div>
      `;

    return;
  }


  if (
    season.format === "champions"
  ) {

    adminSeasonDetails.innerHTML =
      `
        <div class="season-card">

          <p>
            <strong>Format:</strong>
            🏆 Champions League
          </p>

          <p>
            <strong>Status:</strong>
            🟢 Season is active.
          </p>

          <p>
            <strong>Format:</strong>
            🔒 Locked
          </p>

          <p>
            <strong>League Phase:</strong>
            ${season.matchesPerTeam}
            matches per team
          </p>

          <p>
            <strong>Knockout:</strong>
            ${season.knockoutLegs === 2
              ? "2 Legs"
              : "1 Leg"}
          </p>

          <p>
            <strong>Qualification:</strong>
            Top ${season.qualificationCount}
          </p>

        </div>
      `;

    return;
  }


  adminSeasonDetails.innerHTML =
    `
      <div class="season-card">

        <p>
          <strong>Format:</strong>
          ⚽ League
        </p>

        <p>
          <strong>Status:</strong>
          🟢 Season is active.
        </p>

        <p>
          <strong>Format:</strong>
          🔒 Locked
        </p>

        <p>
          <strong>League Format:</strong>
          ${
            Number(season.legs) === 2
              ? "2 Legs"
              : "1 Leg"
          }
        </p>

      </div>
    `;
}


// =========================================================
// APPLY CURRENT SEASON SETTINGS TO FORM
// =========================================================

function loadSeasonSettingsIntoForm() {

  if (competitionFormat) {

    competitionFormat.value =
      season.format || "league";
  }


  if (seasonStart) {

    seasonStart.value =
      season.startDate || "";
  }


  if (seasonEnd) {

    seasonEnd.value =
      season.endDate || "";
  }


  if (legFormat) {

    legFormat.value =
      String(
        season.legs || 1
      );
  }


  if (matchesPerTeam) {

    matchesPerTeam.value =
      String(
        season.matchesPerTeam || 4
      );
  }


  if (knockoutLegFormat) {

    knockoutLegFormat.value =
      String(
        season.knockoutLegs || 1
      );
  }


  loadChampionsPrizeIntoForm();

  updateFormatSettings();
}


// =========================================================
// LOCK / UNLOCK FORMAT CONTROLS
// =========================================================

function updateSeasonControlState() {

  const locked =
    season.started ||
    season.formatLocked;


  if (competitionFormat) {

    competitionFormat.disabled =
      locked;
  }


  if (seasonStart) {

    seasonStart.disabled =
      locked;
  }


  if (seasonEnd) {

    seasonEnd.disabled =
      locked;
  }


  if (legFormat) {

    legFormat.disabled =
      locked ||
      season.format === "champions";
  }


  if (matchesPerTeam) {

    matchesPerTeam.disabled =
      season.format !== "champions" ||
      fixtures.length > 0 ||
      locked;
  }


  if (knockoutLegFormat) {

    knockoutLegFormat.disabled =
      season.format !== "champions" ||
      !season.started ||
      !areLeagueFixturesComplete() ||
      knockout.drawLocked ||
      season.phase === "completed";
  }


  if (drawKnockoutButton) {

    drawKnockoutButton.disabled =
      season.format !== "champions" ||
      !season.started ||
      !areLeagueFixturesComplete() ||
      knockout.drawLocked ||
      season.phase === "completed";
  }


  if (startSeasonButton) {

    startSeasonButton.disabled =
      season.started;
  }


  if (generateFixturesButton) {

    /*
     * Fixtures can only be generated
     * before the season has started.
     */

    generateFixturesButton.disabled =
      season.started;
  }
}


// =========================================================
// VALIDATE CHAMPIONS FORMAT
// =========================================================

function validateChampionsSettings() {

  const teamCount =
    teams.length;


  if (
    teamCount < 9 ||
    teamCount > 40
  ) {

    return {
      valid: false,

      message:
        "Champions League requires between 9 and 40 approved teams."
    };
  }


  const selectedMatches =
    Number(
      matchesPerTeam?.value || 0
    );


  if (
    selectedMatches < 4 ||
    selectedMatches > 8
  ) {

    return {
      valid: false,

      message:
        "Matches per team must be between 1 and 8."
    };
  }


  if (
    !isMatchesPerTeamPossible(
      teamCount,
      selectedMatches
    )
  ) {

    const suggested =
      getSuggestedMatchesPerTeam(
        teamCount,
        selectedMatches
      );


    return {
      valid: false,

      message:
        suggested
          ? `With ${teamCount} teams, ${selectedMatches} matches per team cannot be scheduled evenly. Suggested: ${suggested} matches per team.`
          : "The selected matches-per-team value cannot be scheduled."
    };
  }


  return {
    valid: true,
    message: ""
  };
}


// =========================================================
// PREPARE SEASON SETTINGS
// =========================================================

function loadChampionsPrizeIntoForm() {

  if (championsPrizeAmount) {
    championsPrizeAmount.value =
      champions.prizeAmount || "";
  }

  if (championsPrizeCurrency) {
    championsPrizeCurrency.value =
      champions.prizeCurrency === "$"
        ? "$"
        : "₦";
  }

  if (championsPrizeEnabled) {
    championsPrizeEnabled.checked =
      champions.prizeEnabled === true;
  }

  if (championsPrizeMessage) {
    championsPrizeMessage.textContent = "";
  }
}


async function saveChampionsPrize() {

  const amount =
    championsPrizeAmount?.value?.trim() || "";

  const currency =
    championsPrizeCurrency?.value === "$"
      ? "$"
      : "₦";

  if (!currency) {
    if (championsPrizeMessage) {
      championsPrizeMessage.textContent =
        "⚠️ Enter the prize currency.";
    }
    return;
  }

  // Save button controls ONLY the prize amount and currency.
  champions.prizeAmount = amount;
  champions.prizeCurrency = currency;

  const saved = await saveCompetition();

  if (!saved) {
    return;
  }

  if (championsPrizeMessage) {
    championsPrizeMessage.textContent =
      "✅ Prize saved successfully.";
  }

  renderChampionsResults();
}


if (saveChampionsPrizeButton) {

  saveChampionsPrizeButton.addEventListener(
    "click",
    saveChampionsPrize
  );
}

if (championsPrizeEnabled) {

  championsPrizeEnabled.addEventListener(
    "change",
    async function() {

      champions.prizeEnabled =
        championsPrizeEnabled.checked === true;

      try {

        await setDoc(
          doc(window.db, "competition", "main"),
          {
            champions: {
              ...champions
            }
          },
          {
            merge: true
          }
        );

        if (championsPrizeMessage) {
          championsPrizeMessage.textContent =
            champions.prizeEnabled
              ? "✅ Prize display enabled."
              : "✅ Prize display disabled.";
        }

        renderChampionsResults();

      } catch (error) {

        console.error(
          "Prize display setting save failed:",
          error
        );

        championsPrizeEnabled.checked =
          !championsPrizeEnabled.checked;

        champions.prizeEnabled =
          championsPrizeEnabled.checked === true;

        if (championsPrizeMessage) {
          championsPrizeMessage.textContent =
            "❌ Could not update prize display setting.";
        }
      }
    }
  );
}


// =========================================================
// READ SEASON SETTINGS
// =========================================================

function calculateSeasonEndDate(startDate, teamCount, format, leagueLegs, championsMatchesPerTeam, knockoutLegs) {
  const count = Number(teamCount);
  if (!startDate) return "";

  let totalDays = 0;

  if (format === "champions") {
    if (count < 9 || count > 40) return "";

    const matches = Number(championsMatchesPerTeam);
    if (!Number.isInteger(matches) || matches < 1) return "";

    // Odd-sized Champions League schedules need one additional
    // matchday so the rotating byes can be scheduled.
    const leaguePhaseDays = count % 2 === 0 ? matches : matches + 1;
    const qualifiers = count >= 17 ? 16 : 8;
    const knockoutRounds = qualifiers === 16 ? 4 : 3;
    const legs = Number(knockoutLegs) === 2 ? 2 : 1;

    totalDays = leaguePhaseDays + (knockoutRounds * legs);
  } else {
    if (count < 2) return "";
    const roundsPerLeg = count % 2 === 0 ? count - 1 : count;
    totalDays = roundsPerLeg * (Number(leagueLegs) === 2 ? 2 : 1);
  }

  const parts = String(startDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some(value => !Number.isFinite(value))) return "";
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (Number.isNaN(date.getTime()) ||
      date.getUTCFullYear() !== parts[0] ||
      date.getUTCMonth() !== parts[1] - 1 ||
      date.getUTCDate() !== parts[2]) return "";

  date.setUTCDate(date.getUTCDate() + totalDays - 1);
  return date.toISOString().slice(0, 10);
}

function updateCalculatedLeagueEndDate() {
  if (season.started || season.formatLocked) return;

  const format = competitionFormat?.value || season.format || "league";
  const endDate = calculateSeasonEndDate(
    seasonStart?.value || season.startDate || "",
    teams.length,
    format,
    legFormat?.value || season.legs || 1,
    matchesPerTeam?.value || season.matchesPerTeam || 1,
    knockoutLegFormat?.value || season.knockoutLegs || 1
  );

  season.endDate = endDate;
  if (seasonEnd) seasonEnd.value = endDate;
}

if (seasonStart) {
  seasonStart.addEventListener("change", updateCalculatedLeagueEndDate);
  seasonStart.addEventListener("input", updateCalculatedLeagueEndDate);
}
if (legFormat) legFormat.addEventListener("change", updateCalculatedLeagueEndDate);
if (matchesPerTeam) {
  matchesPerTeam.addEventListener("change", updateCalculatedLeagueEndDate);
  matchesPerTeam.addEventListener("input", updateCalculatedLeagueEndDate);
}
if (knockoutLegFormat) knockoutLegFormat.addEventListener("change", updateCalculatedLeagueEndDate);
if (competitionFormat) competitionFormat.addEventListener("change", updateCalculatedLeagueEndDate);

function readSeasonSettingsFromForm() {

  if (
    season.started ||
    season.formatLocked
  ) {

    return;
  }


  season.format =
    competitionFormat?.value ||
    "league";


  season.startDate =
    seasonStart?.value ||
    "";


  updateCalculatedLeagueEndDate();
  season.endDate =
    season.format === "league"
      ? (seasonEnd?.value || "")
      : (seasonEnd?.value || "");


  if (
    season.format === "league"
  ) {

    season.legs =
      Number(
        legFormat?.value || 1
      );

    season.matchesPerTeam =
      0;

    season.knockoutLegs =
      0;

    season.qualificationCount =
      0;

  } else {

    season.matchesPerTeam =
      Number(
        matchesPerTeam?.value || 1
      );

    season.knockoutLegs =
      Number(
        knockoutLegFormat?.value || 1
      );

    season.qualificationCount =
      getChampionsQualificationCount(
        teams.length
      );

    season.legs = 1;
  }
}


// =========================================================
// FORMAT CHANGE MESSAGE
// =========================================================

function showFormatMessage(message) {

  if (!seasonControlMessage) {
    return;
  }

  seasonControlMessage.textContent =
    message;
}


// =========================================================
// INITIAL FORMAT SETUP
// =========================================================

loadSeasonSettingsIntoForm();

updateCalculatedLeagueEndDate();

updateSeasonControlState();

renderSeasonDetails();

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 4 — REGISTRATIONS & TEAM MANAGEMENT
// =========================================================


// =========================================================
// LOAD PENDING REGISTRATIONS
// =========================================================

async function loadPendingRegistrations() {

  if (!window.db) {
    return;
  }

  try {

    const registrationsRef =
      collection(
        window.db,
        "registrations"
      );

    const snapshot =
      await getDocs(
        registrationsRef
      );

    registrations = [];

    snapshot.forEach(function(docSnapshot) {

      const data =
        docSnapshot.data();

      if (
        data.status === "pending"
      ) {

        registrations.push({
          id: docSnapshot.id,
          ...data
        });
      }
    });

    registrations.sort(
      function(a, b) {

        return (
          Number(a.createdAt || 0) -
          Number(b.createdAt || 0)
        );
      }
    );

    renderPendingRegistrations();

  } catch (error) {

    console.error(
      "Failed to load registrations:",
      error
    );

    if (pendingRegistrations) {

      pendingRegistrations.innerHTML =
        "<p>❌ Failed to load registrations.</p>";
    }
  }
}


// =========================================================
// REGISTRATION LISTENER
// =========================================================

function setupRegistrationListener() {

  if (!window.db) {
    return;
  }

  if (registrationUnsubscribe) {

    registrationUnsubscribe();

    registrationUnsubscribe = null;
  }

  try {

    const registrationsRef =
      collection(
        window.db,
        "registrations"
      );

    registrationUnsubscribe =
      onSnapshot(
        registrationsRef,
        function(snapshot) {

          registrations = [];

          snapshot.forEach(
            function(docSnapshot) {

              const data =
                docSnapshot.data();

              if (
                data.status === "pending"
              ) {

                registrations.push({
                  id: docSnapshot.id,
                  ...data
                });
              }
            }
          );

          registrations.sort(
            function(a, b) {

              return (
                Number(a.createdAt || 0) -
                Number(b.createdAt || 0)
              );
            }
          );

          renderPendingRegistrations();
        },
        function(error) {

          console.error(
            "Registration listener failed:",
            error
          );

          loadPendingRegistrations();
        }
      );

  } catch (error) {

    console.error(
      "Registration listener setup failed:",
      error
    );

    loadPendingRegistrations();
  }
}


// =========================================================
// RENDER PENDING REGISTRATIONS
// =========================================================

function renderPendingRegistrations() {

  if (!pendingRegistrations) {
    return;
  }

  pendingRegistrations.innerHTML = "";


  if (registrations.length === 0) {

    pendingRegistrations.innerHTML =
      "<p>No pending registrations.</p>";

    return;
  }


  registrations.forEach(
    function(registration) {

      const card =
        document.createElement("div");

      card.className =
        "team-card";


      const teamName =
        escapeHTML(
          registration.teamName ||
          ""
        );


      const playerName =
        escapeHTML(
          registration.playerName ||
          ""
        );


      card.innerHTML =
        `
          <h3>
            ⚽ ${teamName}
          </h3>

          <p>
            👤 ${playerName}
          </p>

          <div class="admin-buttons">

            <button
              data-action="approve"
              data-registration-id="${escapeHTML(
                registration.id
              )}"
            >
              ✅ Approve
            </button>

            <button
              data-action="reject"
              data-registration-id="${escapeHTML(
                registration.id
              )}"
            >
              ❌ Reject
            </button>

          </div>
        `;


      pendingRegistrations.appendChild(
        card
      );
    }
  );
}


// =========================================================
// PENDING REGISTRATION BUTTONS
// =========================================================

if (pendingRegistrations) {

  pendingRegistrations.addEventListener(
    "click",
    async function(event) {

      const button =
        event.target.closest("button");

      if (!button) {
        return;
      }


      const action =
        button.dataset.action;

      const registrationId =
        button.dataset.registrationId;


      if (!registrationId) {
        return;
      }


      if (action === "approve") {

        await approveRegistration(
          registrationId
        );

        return;
      }


      if (action === "reject") {

        await rejectRegistration(
          registrationId
        );
      }
    }
  );
}


// =========================================================
// FIND REGISTRATION
// =========================================================

function findRegistration(
  registrationId
) {

  return registrations.find(
    function(registration) {

      return (
        registration.id ===
        registrationId
      );
    }
  );
}


// =========================================================
// CHECK WHETHER TEAM ALREADY EXISTS
// =========================================================

function approvedTeamExists(
  teamName
) {

  const normalized =
    normalizeTeamName(
      teamName
    );


  return teams.some(
    function(team) {

      return (
        normalizeTeamName(
          getTeamName(team)
        ) === normalized
      );
    }
  );
}


// =========================================================
// APPROVE REGISTRATION
// =========================================================

async function approveRegistration(
  registrationId
) {

  const registration =
    findRegistration(
      registrationId
    );


  if (!registration) {

    alert(
      "❌ Registration could not be found."
    );

    return;
  }


  if (
    season.started ||
    season.formatLocked
  ) {

    alert(
      "🔒 Registration cannot be approved after the season has started."
    );

    return;
  }


  const teamName =
    String(
      registration.teamName || ""
    ).trim();


  const playerName =
    String(
      registration.playerName || ""
    ).trim();


  if (!teamName || !playerName) {

    alert(
      "❌ Registration contains invalid information."
    );

    return;
  }


  if (
    approvedTeamExists(
      teamName
    )
  ) {

    alert(
      "⚠️ This team is already approved."
    );

    return;
  }


  const team = {

    teamName,

    playerName,

    createdAt:
      Number(
        registration.createdAt ||
        Date.now()
      )
  };


  try {

    teams.push(team);


    const registrationRef =
      doc(
        window.db,
        "registrations",
        registrationId
      );


    await setDoc(
      registrationRef,
      {
        teamName,
        playerName,
        createdAt:
          Number(
            registration.createdAt ||
            Date.now()
          ),
        status: "approved"
      },
      {
        merge: true
      }
    );


    const saved =
      await saveCompetition();


    if (!saved) {

      teams =
        teams.filter(
          function(existingTeam) {

            return (
              normalizeTeamName(
                getTeamName(existingTeam)
              ) !==
              normalizeTeamName(
                teamName
              )
            );
          }
        );

      return;
    }


    renderAll();


    alert(
      `✅ ${teamName} has been approved.`
    );


  } catch (error) {

    console.error(
      "Approval failed:",
      error
    );


    teams =
      teams.filter(
        function(existingTeam) {

          return (
            normalizeTeamName(
              getTeamName(existingTeam)
            ) !==
            normalizeTeamName(
              teamName
            )
          );
        }
      );


    alert(
      "❌ Approval failed: " +
      (
        error.message ||
        "Please try again."
      )
    );
  }
}


// =========================================================
// REJECT REGISTRATION
// =========================================================

async function rejectRegistration(
  registrationId
) {

  const registration =
    findRegistration(
      registrationId
    );


  if (!registration) {

    alert(
      "❌ Registration could not be found."
    );

    return;
  }


  const confirmed =
    confirm(
      `Reject ${registration.teamName || "this registration"}?`
    );


  if (!confirmed) {
    return;
  }


  try {

    const registrationRef =
      doc(
        window.db,
        "registrations",
        registrationId
      );


    await setDoc(
      registrationRef,
      {
        status: "rejected"
      },
      {
        merge: true
      }
    );


    alert(
      "✅ Registration rejected."
    );


  } catch (error) {

    console.error(
      "Registration rejection failed:",
      error
    );


    alert(
      "❌ Could not reject registration: " +
      (
        error.message ||
        "Please try again."
      )
    );
  }
}


// =========================================================
// RENDER APPROVED TEAMS
// =========================================================

function renderTeams() {

  if (!adminTeamList) {
    return;
  }


  adminTeamList.innerHTML = "";


  if (teams.length === 0) {

    adminTeamList.innerHTML =
      "<p>No approved teams.</p>";

    updateChampionsSettingsFromTeams();

    return;
  }


  teams.forEach(
    function(team, index) {

      const card =
        document.createElement("div");

      card.className =
        "team-card";


      const name =
        escapeHTML(
          getTeamName(team)
        );


      const player =
        escapeHTML(
          getPlayerName(team)
        );


      card.innerHTML =
        `
          <h3>
            ${index + 1}. ⚽ ${name}
          </h3>

          <p>
            👤 ${player}
          </p>

          <button
            data-action="remove-team"
            data-team-index="${index}"
          >
            🗑️ Remove Team
          </button>
        `;


      adminTeamList.appendChild(
        card
      );
    }
  );


  updateChampionsSettingsFromTeams();
}


// =========================================================
// TEAM MANAGEMENT BUTTON
// =========================================================

if (manageTeamsButton) {

  manageTeamsButton.addEventListener(
    "click",
    function() {

      if (teams.length === 0) {

        alert(
          "There are no approved teams to manage."
        );

        return;
      }


      const teamNames =
        teams.map(
          function(team, index) {

            return (
              `${index + 1}. ` +
              getTeamName(team)
            );
          }
        )
        .join("\n");


      alert(
        "Approved Teams:\n\n" +
        teamNames +
        "\n\nUse the Remove Team buttons below the team list to remove a team."
      );
    }
  );
}


// =========================================================
// =========================================================
// CLEAR OBSOLETE FIXTURES AFTER TEAM REMOVAL
// =========================================================

function clearFixturesAfterTeamRemoval() {

  /*
   * The season has not started.
   *
   * The old fixtures were generated for the previous
   * team count, so they must be removed. The admin will
   * choose the appropriate matches-per-team setting and
   * manually generate a new schedule for the remaining
   * teams.
   */

  fixtures = [];

  season.phase =
    "registration";

  season.qualificationCount =
    season.format === "champions"
      ? getChampionsQualificationCount(
          teams.length
        )
      : 0;

  knockout =
    createDefaultKnockout();

  champions =
    createDefaultChampions();

  return {
    success: true
  };
}


// =========================================================
// REMOVE TEAM
// =========================================================

if (adminTeamList) {

  adminTeamList.addEventListener(
    "click",
    async function(event) {

      const button =
        event.target.closest("button");

      if (!button) {
        return;
      }


      if (
        button.dataset.action !==
        "remove-team"
      ) {

        return;
      }


      const index =
        Number(
          button.dataset.teamIndex
        );


      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= teams.length
      ) {

        return;
      }


      if (season.started) {

        alert(
          "🔒 Teams cannot be removed after the season has started."
        );

        return;
      }


      const team =
        teams[index];


      const teamName =
        getTeamName(team);


      const confirmed =
        confirm(
          `Remove ${teamName} from the approved teams?

The current fixtures will be cleared. You can then choose the correct matches-per-team setting and generate new fixtures for the remaining teams.`
        );


      if (!confirmed) {
        return;
      }


      const previousTeams =
        [...teams];

      const previousFixtures =
        [...fixtures];

      const previousSeason =
        { ...season };

      const previousKnockout =
        {
          ...knockout,
          roundOf16:
            Array.isArray(knockout.roundOf16)
              ? [...knockout.roundOf16]
              : [],
          quarterFinals:
            Array.isArray(knockout.quarterFinals)
              ? [...knockout.quarterFinals]
              : [],
          semiFinals:
            Array.isArray(knockout.semiFinals)
              ? [...knockout.semiFinals]
              : []
        };

      const previousChampions =
        { ...champions };


      teams.splice(
        index,
        1
      );


      const fixtureResult =
        clearFixturesAfterTeamRemoval();


      if (!fixtureResult.success) {

        teams =
          previousTeams;

        fixtures =
          previousFixtures;

        season =
          previousSeason;

        knockout =
          previousKnockout;

        champions =
          previousChampions;

        renderAll();

        alert(
          "❌ The team was not removed.\n\n" +
          fixtureResult.message
        );

        return;
      }


      const saved =
        await saveCompetition();


      if (!saved) {

        teams =
          previousTeams;

        fixtures =
          previousFixtures;

        season =
          previousSeason;

        knockout =
          previousKnockout;

        champions =
          previousChampions;

        renderAll();

        return;
      }


      try {

        const registrationId =
          teamKey(teamName);

        if (registrationId) {

          const registrationRef =
            doc(
              window.db,
              "registrations",
              registrationId
            );

          const registrationSnapshot =
            await getDoc(
              registrationRef
            );

          if (registrationSnapshot.exists()) {

            await deleteDoc(
              registrationRef
            );

            const deletedCheck =
              await getDoc(
                registrationRef
              );

            if (deletedCheck.exists()) {
              throw new Error(
                "The registration document still exists after the delete request."
              );
            }

          } else {

            console.log(
              "No registration document found for:",
              registrationId
            );
          }
        }

      } catch (registrationError) {

        console.error(
          "Team registration cleanup failed:",
          registrationError
        );

        alert(
          "⚠️ The team and fixtures were updated, but its old registration document could not be deleted.\n\n" +
          (registrationError?.code || "") +
          "\n" +
          (registrationError?.message || "Unknown Firestore error.")
        );

        renderAll();

        return;
      }


      renderAll();


      alert(
        `✅ ${teamName} was removed.\n\nThe old fixtures were cleared. Set the matches per team for the remaining teams, then generate the new fixtures.`
      );
    }
  );
}

// =========================================================
// REFRESH TEAM-DEPENDENT SETTINGS
// =========================================================

function refreshTeamDependentSettings() {

  updateChampionsSettingsFromTeams();

  renderTeams();
}


// =========================================================
// RENDER ALL BASIC ADMIN DATA
// =========================================================

function renderAll() {

  loadSeasonSettingsIntoForm();

  renderSeasonDetails();

  updateSeasonControlState();

  renderTeams();

  renderPendingRegistrations();

  refreshTeamDependentSettings();


  if (
    typeof renderTable === "function"
  ) {

    renderTable();
  }


  if (
    typeof renderFixtures === "function"
  ) {

    renderFixtures();
  }


  if (
    typeof renderKnockout === "function"
  ) {

    renderKnockout();
  }


  if (
    typeof renderChampionsResults ===
    "function"
  ) {

    renderChampionsResults();
  }
}


// =========================================================
// INITIAL REGISTRATION LOAD
// =========================================================

loadPendingRegistrations();

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 5 — FIXTURE GENERATION
// =========================================================


// =========================================================
// RANDOMIZE ARRAY
// =========================================================

function shuffleArray(array) {

  const result = [...array];

  for (
    let i = result.length - 1;
    i > 0;
    i--
  ) {

    const j =
      Math.floor(
        Math.random() * (i + 1)
      );

    [
      result[i],
      result[j]
    ] = [
      result[j],
      result[i]
    ];
  }

  return result;
}


// =========================================================
// CREATE TEAM OBJECT FOR FIXTURES
// =========================================================

function createFixtureTeam(team) {

  return {
    teamName: getTeamName(team),
    playerName: getPlayerName(team)
  };
}


// =========================================================
// CREATE SINGLE MATCH
// =========================================================

function createFixture(
  homeTeam,
  awayTeam,
  matchNumber
) {

  return {

    id:
      `match-${Date.now()}-${matchNumber}-${Math.random()
        .toString(36)
        .substring(2, 8)}`,

    home:
      getTeamName(homeTeam),

    away:
      getTeamName(awayTeam),

    homeScore:
      null,

    awayScore:
      null,

    resultEntered:
      false,

    matchNumber,

    createdAt:
      Date.now()
  };
}


// =========================================================
// CREATE LEAGUE ROUND-ROBIN PAIRS
// =========================================================

function createRoundRobinPairs(
  teamList,
  legs
) {

  let workingTeams =
    teamList.map(
      function(team) {
        return createFixtureTeam(team);
      }
    );


  /*
   * Round-robin scheduling requires
   * an even number of positions.
   *
   * For an odd number of teams,
   * one BYE position is added.
   */

  const hasBye =
    workingTeams.length % 2 !== 0;


  if (hasBye) {

    workingTeams.push({
      teamName: "__BYE__",
      playerName: ""
    });
  }


  const rounds =
    workingTeams.length - 1;

  const matchesPerRound =
    workingTeams.length / 2;


  let rotation =
    [...workingTeams];


  const firstLegMatches = [];


  for (
    let round = 0;
    round < rounds;
    round++
  ) {

    for (
      let match = 0;
      match < matchesPerRound;
      match++
    ) {

      const first =
        rotation[match];

      const second =
        rotation[
          rotation.length - 1 - match
        ];


      if (
        first.teamName === "__BYE__" ||
        second.teamName === "__BYE__"
      ) {

        continue;
      }


      /*
       * Alternate the home team to
       * avoid always giving the same
       * side home advantage.
       */

      let homeTeam;
      let awayTeam;


      if (
        (round + match) % 2 === 0
      ) {

        homeTeam = first;
        awayTeam = second;

      } else {

        homeTeam = second;
        awayTeam = first;
      }


      firstLegMatches.push({

        home:
          homeTeam.teamName,

        away:
          awayTeam.teamName,

        homeScore:
          null,

        awayScore:
          null,

        resultEntered:
          false,

        round:
          round + 1
      });
    }


    /*
     * Circle method rotation.
     *
     * Keep the first team fixed and
     * rotate the remaining teams.
     */

    const fixed =
      rotation[0];

    const rotating =
      rotation.slice(1);


    rotating.unshift(
      rotating.pop()
    );


    rotation = [
      fixed,
      ...rotating
    ];
  }


  if (Number(legs) !== 2) {

    return firstLegMatches;
  }


  /*
   * Second leg:
   *
   * Every home/away pairing is reversed.
   */

  const secondLegMatches =
    firstLegMatches.map(
      function(match) {

        return {

          home:
            match.away,

          away:
            match.home,

          homeScore:
            null,

          awayScore:
            null,

          resultEntered:
            false,

          round:
            match.round + rounds
        };
      }
    );


  return [
    ...firstLegMatches,
    ...secondLegMatches
  ];
}


// =========================================================
// CHAMPIONS LEAGUE FIXTURE GENERATOR
// =========================================================

function createChampionsLeagueFixtures() {

  const teamCount =
    teams.length;

  const matchesPerTeam =
    Number(
      season.matchesPerTeam
    );


  // ---------------------------------------------------------
  // BASIC TEAM VALIDATION
  // ---------------------------------------------------------

  if (
    teamCount < 9 ||
    teamCount > 40
  ) {

    return {
      success: false,

      message:
        "Champions League requires between 9 and 40 approved teams."
    };
  }


  if (
    !isMatchesPerTeamPossible(
      teamCount,
      matchesPerTeam
    )
  ) {

    const suggested =
      getSuggestedMatchesPerTeam(
        teamCount,
        matchesPerTeam
      );

    return {
      success: false,

      message:
        suggested
          ? `The selected ${matchesPerTeam} matches per team cannot be scheduled evenly with ${teamCount} teams. Suggested: ${suggested}.`
          : "The selected matches-per-team value cannot be scheduled."
    };
  }


  // ---------------------------------------------------------
  // DATE VALIDATION
  // ---------------------------------------------------------

  if (
    !season.startDate ||
    !season.endDate
  ) {

    return {
      success: false,

      message:
        "Please set the season start and end dates before generating Champions League fixtures."
    };
  }


  const startDate =
    new Date(
      `${season.startDate}T00:00:00`
    );

  const endDate =
    new Date(
      `${season.endDate}T00:00:00`
    );


  if (
    Number.isNaN(
      startDate.getTime()
    ) ||
    Number.isNaN(
      endDate.getTime()
    )
  ) {

    return {
      success: false,

      message:
        "The selected season dates are invalid."
    };
  }


  if (
    endDate < startDate
  ) {

    return {
      success: false,

      message:
        "Season end date cannot be before the start date."
    };
  }


  const availableMatchDays =
    Math.floor(
      (
        endDate.getTime() -
        startDate.getTime()
      ) /
      86400000
    ) + 1;


  /*
   * Even number of teams:
   *
   * Every team can play once per
   * match day, so the requested number
   * of matches requires the same number
   * of match days.
   *
   * Odd number of teams:
   *
   * The selected value must be even.
   * The schedule therefore needs one
   * additional match day so the byes
   * can rotate while every team still
   * receives exactly the requested
   * number of matches.
   */

  const requiredMatchDays =
    teamCount % 2 === 0
      ? matchesPerTeam
      : matchesPerTeam + 1;


  if (
    availableMatchDays <
    requiredMatchDays
  ) {

    return {
      success: false,

      message:
        `Season dates are too short. This Champions League league phase requires at least ${requiredMatchDays} match days for ${matchesPerTeam} matches per team with ${teamCount} teams, but the selected dates provide only ${availableMatchDays} calendar days.`
    };
  }


  // ---------------------------------------------------------
  // SHUFFLE TEAMS
  // ---------------------------------------------------------

  const teamNames =
    shuffleArray(
      teams.map(
        function(team) {

          return getTeamName(
            team
          );
        }
      )
    );


  // ---------------------------------------------------------
  // GENERATED FIXTURES
  // ---------------------------------------------------------

  const generatedMatches = [];


  // =========================================================
  // EVEN NUMBER OF TEAMS
  // =========================================================

  if (
    teamCount % 2 === 0
  ) {

    /*
     * Standard circle method.
     *
     * Every team plays exactly once
     * in every generated match day.
     */

    let current =
      teamNames.slice();


    const rounds =
      teamCount - 1;


    const matchesPerRound =
      teamCount / 2;


    for (
      let roundIndex = 0;

      roundIndex <
      matchesPerTeam;

      roundIndex++
    ) {

      const roundMatches = [];


      for (
        let i = 0;

        i <
        matchesPerRound;

        i++
      ) {

        const teamA =
          current[i];

        const teamB =
          current[
            teamCount - 1 - i
          ];


        let home =
          teamA;

        let away =
          teamB;


        if (
          Math.random() <
          0.5
        ) {

          home =
            teamB;

          away =
            teamA;
        }


        roundMatches.push({

          home,

          away,

          homeScore:
            null,

          awayScore:
            null,

          resultEntered:
            false,

          round:
            roundIndex + 1
        });
      }


      generatedMatches.push(
        ...shuffleArray(
          roundMatches
        )
      );


      /*
       * Circle rotation.
       */

      const fixed =
        current[0];

      const rotating =
        current.slice(1);


      rotating.unshift(
        rotating.pop()
      );


      current = [
        fixed,
        ...rotating
      ];
    }
  }


  // =========================================================
  // ODD NUMBER OF TEAMS
  // =========================================================

  else {

    /*
     * For an odd number of teams,
     * matchesPerTeam must be even.
     *
     * We construct a regular opponent
     * graph first.
     *
     * Example:
     *
     * 9 teams
     * 4 matches per team
     *
     * Every team receives exactly
     * 4 different opponents.
     *
     * The resulting matches are then
     * assigned to match days using
     * edge colouring.
     */


    const halfDegree =
      matchesPerTeam / 2;


    const edges = [];

    const seenEdges =
      new Set();


    /*
     * Build the opponent graph using
     * cyclic distances.
     *
     * Each team receives exactly
     * matchesPerTeam opponents.
     */

    for (
      let i = 0;

      i < teamCount;

      i++
    ) {

      for (
        let distance = 1;

        distance <= halfDegree;

        distance++
      ) {

        const j =
          (
            i +
            distance
          ) %
          teamCount;


        const a =
          Math.min(
            i,
            j
          );

        const b =
          Math.max(
            i,
            j
          );


        const edgeKey =
          `${a}-${b}`;


        if (
          !seenEdges.has(
            edgeKey
          )
        ) {

          seenEdges.add(
            edgeKey
          );


          edges.push({
            a,
            b
          });
        }
      }
    }


    /*
     * The graph has exactly:
     *
     * teamCount * matchesPerTeam / 2
     *
     * matches.
     */

    const expectedMatchCount =
      (
        teamCount *
        matchesPerTeam
      ) / 2;


    if (
      edges.length !==
      expectedMatchCount
    ) {

      return {
        success: false,

        message:
          "Champions League fixture construction failed while creating the opponent schedule."
      };
    }


    // -------------------------------------------------------
    // EDGE COLOURING
    // -------------------------------------------------------

    /*
     * For an odd number of teams, one
     * additional match day is available
     * for the rotating byes.
     */

    const colourCount =
      matchesPerTeam + 1;


    const allColoursMask =
      (
        1 <<
        colourCount
      ) - 1;


    /*
     * Each team stores the match-day
     * colours already assigned to it.
     */

    const usedColourMasks =
      new Array(
        teamCount
      ).fill(0);


    const edgeColours =
      new Array(
        edges.length
      ).fill(-1);


    function countBits(
      value
    ) {

      let count =
        0;

      while (
        value
      ) {

        value &=
          value - 1;

        count++;
      }

      return count;
    }


    /*
     * Select the uncoloured match with
     * the fewest available match days.
     *
     * This keeps the search efficient
     * for larger competitions.
     */

    function selectNextEdge() {

      let bestIndex =
        -1;

      let bestAvailableCount =
        Infinity;

      let bestSaturation =
        -1;

      let bestDegree =
        -1;


      for (
        let index = 0;

        index < edges.length;

        index++
      ) {

        if (
          edgeColours[index] !== -1
        ) {

          continue;
        }


        const edge =
          edges[index];


        const usedMask =
          usedColourMasks[
            edge.a
          ] |
          usedColourMasks[
            edge.b
          ];


        const availableMask =
          allColoursMask &
          ~usedMask;


        const availableCount =
          countBits(
            availableMask
          );


        const saturation =
          countBits(
            usedMask
          );


        const degree =
          countBits(
            usedColourMasks[
              edge.a
            ]
          ) +
          countBits(
            usedColourMasks[
              edge.b
            ]
          );


        if (
          availableCount <
          bestAvailableCount ||

          (
            availableCount ===
            bestAvailableCount &&

            saturation >
            bestSaturation
          ) ||

          (
            availableCount ===
            bestAvailableCount &&

            saturation ===
            bestSaturation &&

            degree >
            bestDegree
          )
        ) {

          bestIndex =
            index;

          bestAvailableCount =
            availableCount;

          bestSaturation =
            saturation;

          bestDegree =
            degree;
        }
      }


      return bestIndex;
    }


    /*
     * Make sure every remaining match
     * still has at least one possible
     * match day.
     */

    function forwardCheck() {

      for (
        let index = 0;

        index < edges.length;

        index++
      ) {

        if (
          edgeColours[index] !== -1
        ) {

          continue;
        }


        const edge =
          edges[index];


        const usedMask =
          usedColourMasks[
            edge.a
          ] |
          usedColourMasks[
            edge.b
          ];


        const availableMask =
          allColoursMask &
          ~usedMask;


        if (
          availableMask === 0
        ) {

          return false;
        }
      }


      return true;
    }


    /*
     * Backtracking edge-colouring.
     */

    function colourRemainingEdges(
      remaining
    ) {

      if (
        remaining === 0
      ) {

        return true;
      }


      const edgeIndex =
        selectNextEdge();


      if (
        edgeIndex === -1
      ) {

        return false;
      }


      const edge =
        edges[
          edgeIndex
        ];


      const usedMask =
        usedColourMasks[
          edge.a
        ] |
        usedColourMasks[
          edge.b
        ];


      let availableMask =
        allColoursMask &
        ~usedMask;


      while (
        availableMask
      ) {

        const colourBit =
          availableMask &
          -availableMask;


        const colour =
          Math.log2(
            colourBit
          );


        edgeColours[
          edgeIndex
        ] =
          colour;


        usedColourMasks[
          edge.a
        ] |=
          colourBit;

        usedColourMasks[
          edge.b
        ] |=
          colourBit;


        if (
          forwardCheck() &&
          colourRemainingEdges(
            remaining - 1
          )
        ) {

          return true;
        }


        /*
         * Undo the assignment.
         */

        usedColourMasks[
          edge.a
        ] ^=
          colourBit;

        usedColourMasks[
          edge.b
        ] ^=
          colourBit;


        edgeColours[
          edgeIndex
        ] =
          -1;


        availableMask ^=
          colourBit;
      }


      return false;
    }


    /*
     * Break colour symmetry by assigning
     * the first match to Match Day 1.
     */

    if (
      edges.length > 0
    ) {

      const firstEdge =
        edges[0];


      edgeColours[0] =
        0;


      usedColourMasks[
        firstEdge.a
      ] |=
        1;


      usedColourMasks[
        firstEdge.b
      ] |=
        1;
    }


    const colouringSuccessful =
      colourRemainingEdges(
        Math.max(
          0,
          edges.length - 1
        )
      );


    if (
      !colouringSuccessful
    ) {

      return {
        success: false,

        message:
          "The Champions League scheduler could not create a valid match-day arrangement for the selected teams and matches per team."
      };
    }


    // -------------------------------------------------------
    // CONVERT COLOURED EDGES INTO FIXTURES
    // -------------------------------------------------------

    const roundMatches =
      Array.from(
        {
          length:
            colourCount
        },
        function() {

          return [];
        }
      );


    for (
      let index = 0;

      index < edges.length;

      index++
    ) {

      const edge =
        edges[index];


      const round =
        edgeColours[
          index
        ];


      let home =
        teamNames[
          edge.a
        ];

      let away =
        teamNames[
          edge.b
        ];


      /*
       * Randomize home/away.
       */

      if (
        Math.random() <
        0.5
      ) {

        const temporary =
          home;

        home =
          away;

        away =
          temporary;
      }


      roundMatches[
        round
      ].push({

        home,

        away,

        homeScore:
          null,

        awayScore:
          null,

        resultEntered:
          false,

        round:
          round + 1
      });
    }


    /*
     * Randomize fixture order inside
     * each match day.
     */

    for (
      const matches of
      roundMatches
    ) {

      generatedMatches.push(
        ...shuffleArray(
          matches
        )
      );
    }
  }


  // =========================================================
  // FINAL VALIDATION
  // =========================================================

  const appearances =
    {};


  const opponents =
    {};


  teamNames.forEach(
    function(teamName) {

      appearances[
        teamName
      ] = 0;


      opponents[
        teamName
      ] =
        new Set();
    }
  );


  /*
   * Check every fixture.
   */

  for (
    const match of
    generatedMatches
  ) {

    if (
      !appearances.hasOwnProperty(
        match.home
      ) ||
      !appearances.hasOwnProperty(
        match.away
      )
    ) {

      return {
        success: false,

        message:
          "Fixture validation failed because an unknown team was found."
      };
    }


    appearances[
      match.home
    ]++;


    appearances[
      match.away
    ]++;


    /*
     * No repeated opponents.
     */

    if (
      opponents[
        match.home
      ].has(
        match.away
      )
    ) {

      return {
        success: false,

        message:
          `Fixture validation failed because ${match.home} and ${match.away} were scheduled more than once.`
      };
    }


    opponents[
      match.home
    ].add(
      match.away
    );


    opponents[
      match.away
    ].add(
      match.home
    );
  }


  /*
   * Every team must have exactly the
   * requested number of matches.
   */

  for (
    const teamName of
    teamNames
  ) {

    if (
      appearances[
        teamName
      ] !==
      matchesPerTeam
    ) {

      return {
        success: false,

        message:
          `Fixture validation failed for ${teamName}. It received ${appearances[teamName]} matches instead of ${matchesPerTeam}.`
      };
    }
  }


  /*
   * No team may play twice on the
   * same match day.
   */

  for (
    let round = 1;

    round <=
    requiredMatchDays;

    round++
  ) {

    const teamsThisRound =
      new Set();


    const roundFixtures =
      generatedMatches.filter(
        function(match) {

          return (
            match.round ===
            round
          );
        }
      );


    for (
      const match of
      roundFixtures
    ) {

      if (
        teamsThisRound.has(
          match.home
        ) ||
        teamsThisRound.has(
          match.away
        )
      ) {

        return {
          success: false,

          message:
            `Match-day validation failed on Match Day ${round}. A team was scheduled more than once.`
        };
      }


      teamsThisRound.add(
        match.home
      );

      teamsThisRound.add(
        match.away
      );
    }
  }


  /*
   * Final fixture-count validation.
   */

  if (
    generatedMatches.length !==
    (
      teamCount *
      matchesPerTeam
    ) / 2
  ) {

    return {
      success: false,

      message:
        "Fixture validation failed because the total number of generated matches is incorrect."
    };
  }


  return {
    success: true,

    fixtures:
      generatedMatches
  };
}


// =========================================================
// GENERATE NORMAL LEAGUE FIXTURES
// =========================================================

function generateLeagueFixtures() {

  if (teams.length < 2) {

    return {
      success: false,

      message:
        "At least 2 approved teams are required for a league."
    };
  }


  const legs =
    Number(
      season.legs || 1
    );


  const generated =
    createRoundRobinPairs(
      teams,
      legs
    );


  const finalFixtures =
    generated.map(
      function(match, index) {

        return {

          id:
            `league-${Date.now()}-${index}-${Math.random()
              .toString(36)
              .substring(2, 8)}`,

          home:
            match.home,

          away:
            match.away,

          homeScore:
            null,

          awayScore:
            null,

          resultEntered:
            false,

          round:
            match.round,

          createdAt:
            Date.now()
        };
      }
    );


  return {

    success: true,

    fixtures:
      finalFixtures
  };
}


// =========================================================
// GENERATE FIXTURES BUTTON
// =========================================================

if (generateFixturesButton) {

  generateFixturesButton.addEventListener(
    "click",
    async function() {

      if (season.started) {

        alert(
          "🔒 Fixtures cannot be regenerated after the season has started."
        );

        return;
      }


      if (teams.length < 2) {

        alert(
          "⚠️ Not enough approved teams."
        );

        return;
      }


      readSeasonSettingsFromForm();


      if (
        season.format ===
        "champions"
      ) {

        const validation =
          validateChampionsSettings();


        if (!validation.valid) {

          alert(
            "⚠️ " +
            validation.message
          );

          return;
        }
      }


      if (
        !season.startDate ||
        !season.endDate
      ) {

        alert(
          "⚠️ Please set the season start and end dates first."
        );

        return;
      }


      if (
        season.format ===
        "champions"
      ) {

        if (
          fixtures.length > 0
        ) {

          const confirmed =
            confirm(
              "Existing fixtures will be replaced with a new Champions League league phase. Continue?"
            );

          if (!confirmed) {
            return;
          }
        }


        const result =
          createChampionsLeagueFixtures();


        if (!result.success) {

          alert(
            "❌ " +
            result.message
          );

          return;
        }


        fixtures =
          result.fixtures;


        season.phase =
          "league";


        season.qualificationCount =
          getChampionsQualificationCount(
            teams.length
          );


        knockout =
          createDefaultKnockout();


        knockout.enabled =
          true;

        knockout.qualificationCount =
          season.qualificationCount;


        champions =
          createDefaultChampions();


      } else {

        if (
          fixtures.length > 0
        ) {

          const confirmed =
            confirm(
              "Existing fixtures will be replaced with a new league schedule. Continue?"
            );

          if (!confirmed) {
            return;
          }
        }


        const result =
          generateLeagueFixtures();


        if (!result.success) {

          alert(
            "❌ " +
            result.message
          );

          return;
        }


        fixtures =
          result.fixtures;


        season.phase =
          "league";


        knockout =
          createDefaultKnockout();


        champions =
          createDefaultChampions();
      }


      const saved =
        await saveCompetition();


      if (!saved) {
        return;
      }


      renderAll();


      alert(
        season.format === "champions"
          ? "✅ Champions League league-phase fixtures generated."
          : "✅ League fixtures generated."
      );
    }
  );
}

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 6 — START SEASON & FORMAT LOCK
// =========================================================


// =========================================================
// VALIDATE SEASON DATES
// =========================================================

function validateSeasonDates() {

  if (!season.startDate) {

    return {
      valid: false,
      message:
        "Please select a season start date."
    };
  }


  if (!season.endDate) {

    return {
      valid: false,
      message:
        "Please select a season end date."
    };
  }


  if (
    season.endDate <
    season.startDate
  ) {

    return {
      valid: false,
      message:
        "Season end date cannot be before the start date."
    };
  }


  return {
    valid: true,
    message: ""
  };
}


// =========================================================
// VALIDATE LEAGUE BEFORE START
// =========================================================

function validateLeagueBeforeStart() {

  if (teams.length < 2) {

    return {
      valid: false,
      message:
        "At least 2 approved teams are required."
    };
  }


  if (fixtures.length === 0) {

    return {
      valid: false,
      message:
        "Generate the league fixtures before starting the season."
    };
  }


  return {
    valid: true,
    message: ""
  };
}


// =========================================================
// VALIDATE CHAMPIONS LEAGUE BEFORE START
// =========================================================

function validateChampionsBeforeStart() {

  if (teams.length < 9) {

    return {
      valid: false,
      message:
        "Champions League requires at least 9 approved teams."
    };
  }


  if (teams.length > 40) {

    return {
      valid: false,
      message:
        "Champions League supports a maximum of 40 approved teams."
    };
  }


  if (fixtures.length === 0) {

    return {
      valid: false,
      message:
        "Generate the Champions League league-phase fixtures before starting the season."
    };
  }


  const qualificationCount =
    getChampionsQualificationCount(
      teams.length
    );


  if (
    qualificationCount !== 8 &&
    qualificationCount !== 16
  ) {

    return {
      valid: false,
      message:
        "The number of approved teams does not produce a valid knockout qualification stage."
    };
  }


  if (
    !isMatchesPerTeamPossible(
      teams.length,
      Number(
        season.matchesPerTeam
      )
    )
  ) {

    const suggested =
      getSuggestedMatchesPerTeam(
        teams.length,
        Number(
          season.matchesPerTeam
        )
      );


    return {
      valid: false,

      message:
        suggested
          ? `The selected matches-per-team value is not workable. Suggested value: ${suggested}.`
          : "The selected matches-per-team value is not workable."
    };
  }


  return {
    valid: true,
    message: ""
  };
}


// =========================================================
// CHECK WHETHER ALL LEAGUE FIXTURES ARE COMPLETE
// Used by existing season-completion controls.
// This helper does not create or save title records.
// =========================================================

function areLeagueFixturesComplete() {
  if (!Array.isArray(fixtures) || fixtures.length === 0) {
    return false;
  }

  return fixtures.every(function(fixture) {
    return (
      fixture.voided === true ||
      (
        fixture.homeScore !== null &&
        fixture.homeScore !== undefined &&
        fixture.awayScore !== null &&
        fixture.awayScore !== undefined
      )
    );
  });
}


// =========================================================
// GET SEASON START CONFIRMATION TEXT
// =========================================================

function getSeasonStartConfirmation() {

  if (
    season.format ===
    "champions"
  ) {

    const firstRound =
      season.qualificationCount === 8
        ? "Quarter-finals"
        : "Round of 16";


    return `
Start Champions League season?

Format:
🏆 Champions League

Approved teams:
${teams.length}

Matches per team:
${season.matchesPerTeam}

Knockout qualifiers:
Top ${season.qualificationCount}

Knockout starts:
${firstRound}

Knockout legs:
${season.knockoutLegs === 2
  ? "2 Legs"
  : "1 Leg"}

Once started, the format and season settings will be locked.
    `.trim();
  }


  return `
Start League season?

Format:
⚽ League

Approved teams:
${teams.length}

League format:
${Number(season.legs) === 2
  ? "2 Legs"
  : "1 Leg"}

Once started, the format and season settings will be locked.
  `.trim();
}


// =========================================================
// START SEASON
// =========================================================

if (startSeasonButton) {

  startSeasonButton.addEventListener(
    "click",
    async function() {

      if (season.started) {

        alert(
          "🔒 The season has already started."
        );

        return;
      }


      /*
       * Read the settings one final time
       * before locking them.
       */

      readSeasonSettingsFromForm();


      /*
       * Validate dates.
       */

      const dateValidation =
        validateSeasonDates();


      if (!dateValidation.valid) {

        alert(
          "⚠️ " +
          dateValidation.message
        );

        return;
      }


      /*
       * Validate the selected format.
       */

      let validation;


      if (
        season.format ===
        "champions"
      ) {

        validation =
          validateChampionsBeforeStart();

      } else {

        validation =
          validateLeagueBeforeStart();
      }


      if (!validation.valid) {

        alert(
          "⚠️ " +
          validation.message
        );

        return;
      }


      /*
       * Make sure the correct qualification
       * number is stored.
       */

      if (
        season.format ===
        "champions"
      ) {

        season.qualificationCount =
          getChampionsQualificationCount(
            teams.length
          );


        knockout.enabled =
          true;

        knockout.qualificationCount =
          season.qualificationCount;
      }


      const confirmed =
        confirm(
          getSeasonStartConfirmation()
        );


      if (!confirmed) {
        return;
      }


      /*
       * LOCK THE FORMAT.
       *
       * This is what prevents a League
       * and Champions League season from
       * running at the same time.
       */

      season.started =
        true;

      season.formatLocked =
        true;

      season.phase =
        "league";


      /*
       * Reset completed competition
       * results when a genuinely new
       * season is started.
       */

      champions =
        createDefaultChampions();


      const saved =
        await saveCompetition();


      if (!saved) {

        /*
         * Roll back the lock if Firebase
         * failed to save.
         */

        season.started =
          false;

        season.formatLocked =
          false;

        return;
      }


      renderAll();


      if (seasonControlMessage) {

        seasonControlMessage.textContent =
          season.format === "champions"
            ? "🔒 Champions League season started. Format and settings are now locked."
            : "🔒 League season started. Format and settings are now locked.";
      }


      alert(
        season.format === "champions"
          ? "🏆 Champions League season started successfully."
          : "⚽ League season started successfully."
      );
    }
  );
}


// =========================================================
// DISABLE FORMAT CHANGES AFTER START
// =========================================================

function enforceFormatLock() {

  if (
    !season.started &&
    !season.formatLocked
  ) {

    return;
  }


  if (competitionFormat) {

    competitionFormat.value =
      season.format;

    competitionFormat.disabled =
      true;
  }


  if (seasonStart) {

    seasonStart.value =
      season.startDate || "";

    seasonStart.disabled =
      true;
  }


  if (seasonEnd) {

    seasonEnd.value =
      season.endDate || "";

    seasonEnd.disabled =
      true;
  }


  if (legFormat) {

    legFormat.value =
      String(
        season.legs || 1
      );

    legFormat.disabled =
      true;
  }


  if (matchesPerTeam) {

    matchesPerTeam.value =
      String(
        season.matchesPerTeam || 4
      );

    matchesPerTeam.disabled =
      true;
  }


  if (knockoutLegFormat) {

    knockoutLegFormat.value =
      String(
        season.knockoutLegs || 1
      );

    knockoutLegFormat.disabled =
      season.format !== "champions" ||
      !season.started ||
      !areLeagueFixturesComplete() ||
      knockout.drawLocked ||
      season.phase === "completed";
  }
}


// =========================================================
// REOPEN REGISTRATION
// =========================================================

if (reopenRegistrationButton) {

  reopenRegistrationButton.addEventListener(
    "click",
    async function() {

      /*
       * Reopening registration is allowed even
       * after the season has started.
       *
       * Existing teams and fixtures are kept.
       */

      const confirmed =
        confirm(
          "🔓 REOPEN REGISTRATION?\n\n" +
          "This will unlock the season settings again.\n\n" +
          "✅ Approved teams will remain.\n" +
          "✅ Existing fixtures will remain.\n" +
          "✅ Existing results will remain.\n\n" +
          "Continue?"
        );


      if (!confirmed) {
        return;
      }


      /*
       * Unlock the season controls.
       */

      season.started =
        false;

      season.formatLocked =
        false;

      season.phase =
        "registration";


      /*
       * Save the unlocked state.
       */

      const saved =
        await saveCompetition();


      if (!saved) {
        return;
      }


      /*
       * Refresh the dashboard so all
       * controls immediately update.
       */

      renderAll();

      refreshAdminDashboard();


      /*
       * Explicitly restore the editable
       * season controls.
       */

      updateSeasonControlState();

      enforceFormatLock();


      if (seasonControlMessage) {

        seasonControlMessage.textContent =
          "🔓 Registration reopened. Season settings are unlocked. Existing teams, fixtures and results were kept.";

        seasonControlMessage.style.display =
          "block";
      }


      alert(
        "🔓 Registration reopened successfully.\n\n" +
        "Season settings are unlocked.\n\n" +
        "Existing teams, fixtures and results were kept."
      );
    }
  );
}


// =========================================================
// KEEP FORMAT LOCKED WHEN DASHBOARD RENDERS
// =========================================================

const originalRenderSeasonDetails =
  renderSeasonDetails;

renderSeasonDetails =
  function() {

    originalRenderSeasonDetails();

    enforceFormatLock();
  };


// =========================================================
// INITIAL LOCK CHECK
// =========================================================

enforceFormatLock();

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 7 — TABLE + FIXTURES + RESULTS
// =========================================================


// =========================================================
// CREATE EMPTY TEAM STATISTICS
// =========================================================

function createEmptyTeamStats(team) {

  return {
    team: getTeamName(team),

    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,

    goalsFor: 0,
    goalsAgainst: 0,

    goalDifference: 0,
    points: 0
  };
}


// =========================================================
// CALCULATE COMPETITION TABLE
// =========================================================

function getFixtureHomeName(fixture) {
  if (fixture?.homeTeam) {
    return getTeamName(fixture.homeTeam);
  }

  return String(fixture?.home || "").trim();
}


function getFixtureAwayName(fixture) {
  if (fixture?.awayTeam) {
    return getTeamName(fixture.awayTeam);
  }

  return String(fixture?.away || "").trim();
}


function calculateLeagueTable() {

  const table = {};

  teams.forEach(function(team) {

    const name = getTeamName(team);

    if (!name) {
      return;
    }

    table[name] =
      createEmptyTeamStats(team);
  });


  fixtures.forEach(function(fixture) {

    if (fixture.voided === true) return;

    const home =
      getFixtureHomeName(fixture);

    const away =
      getFixtureAwayName(fixture);


    if (!home || !away) {
      return;
    }


    if (
      !Object.prototype.hasOwnProperty.call(
        table,
        home
      )
    ) {
      table[home] =
        createEmptyTeamStats({
          teamName: home
        });
    }


    if (
      !Object.prototype.hasOwnProperty.call(
        table,
        away
      )
    ) {
      table[away] =
        createEmptyTeamStats({
          teamName: away
        });
    }


    const hasHomeScore =
  fixture.homeScore !== null &&
  fixture.homeScore !== undefined &&
  fixture.homeScore !== "";

const hasAwayScore =
  fixture.awayScore !== null &&
  fixture.awayScore !== undefined &&
  fixture.awayScore !== "";


if (
  !hasHomeScore ||
  !hasAwayScore
) {
  return;
}


const homeScore =
  Number(fixture.homeScore);

const awayScore =
  Number(fixture.awayScore);


if (
  !Number.isFinite(homeScore) ||
  !Number.isFinite(awayScore)
) {
  return;
}


    table[home].played++;
    table[away].played++;


    table[home].goalsFor +=
      homeScore;

    table[home].goalsAgainst +=
      awayScore;


    table[away].goalsFor +=
      awayScore;

    table[away].goalsAgainst +=
      homeScore;


    if (homeScore > awayScore) {

      table[home].wins++;
      table[home].points += 3;

      table[away].losses++;

    } else if (homeScore < awayScore) {

      table[away].wins++;
      table[away].points += 3;

      table[home].losses++;

    } else {

      table[home].draws++;
      table[away].draws++;

      table[home].points++;
      table[away].points++;
    }
  });


  Object.values(table).forEach(function(row) {

    row.goalDifference =
      row.goalsFor -
      row.goalsAgainst;
  });


  return Object.values(table).sort(function(a, b) {

    if (b.points !== a.points) {
      return b.points - a.points;
    }

    if (b.goalDifference !== a.goalDifference) {
      return (
        b.goalDifference -
        a.goalDifference
      );
    }

    if (b.goalsFor !== a.goalsFor) {
      return b.goalsFor - a.goalsFor;
    }

    return a.team.localeCompare(b.team);
  });
}


// =========================================================
// RENDER ADMIN TABLE
// =========================================================

function renderTable() {

  if (!adminLeagueTable) {
    return;
  }


  adminLeagueTable.innerHTML =
    "";


  const table =
    calculateLeagueTable();


  if (table.length === 0) {

    adminLeagueTable.innerHTML = `
      <tr>
        <td colspan="10">
          No approved teams.
        </td>
      </tr>
    `;

    return;
  }


  const isChampions =
    season.format ===
    "champions";


  const qualificationCount =
    isChampions
      ? Number(
          season.qualificationCount || 0
        )
      : 0;


  table.forEach(
    function(row, index) {

      /*
       * Add the qualification
       * cutoff before the first
       * team that does not qualify.
       */

      if (
        isChampions &&
        qualificationCount > 0 &&
        index === qualificationCount
      ) {

        const cutoff =
          document.createElement(
            "tr"
          );

        cutoff.innerHTML = `
          <td
            colspan="10"
            style="
              text-align:center;
              font-weight:bold;
              padding:10px;
            "
          >
            🟢 KNOCKOUT QUALIFICATION LINE
          </td>
        `;

        adminLeagueTable.appendChild(
          cutoff
        );
      }


      const tr =
        document.createElement(
          "tr"
        );


      const qualifies =
        isChampions &&
        index <
        qualificationCount;


      tr.innerHTML = `
        <td>
          ${index + 1}
        </td>

        <td>
          ${
            qualifies
              ? "🟢 "
              : ""
          }${escapeHTML(row.team)}
        </td>

        <td>
          ${row.played}
        </td>

        <td>
          ${row.wins}
        </td>

        <td>
          ${row.draws}
        </td>

        <td>
          ${row.losses}
        </td>

        <td>
          ${row.goalsFor}
        </td>

        <td>
          ${row.goalsAgainst}
        </td>

        <td>
          ${row.goalDifference}
        </td>

        <td>
          <strong>
            ${row.points}
          </strong>
        </td>
      `;


      adminLeagueTable.appendChild(
        tr
      );
    }
  );
}


// =========================================================
// GET FIXTURE SCORE
// =========================================================

function getAdminFixtureScore(
  fixture
) {

  if (fixture?.voided === true) return null;

  const home =
    fixture.homeScore;

  const away =
    fixture.awayScore;


  if (
    home === undefined ||
    home === null ||
    away === undefined ||
    away === null
  ) {

    return null;
  }


  return {
    home: Number(home),
    away: Number(away)
  };
}


// =========================================================
// CHECK VALID SCORE
// =========================================================

function isValidScore(value) {

  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {

    return false;
  }


  const number =
    Number(value);


  return (
    Number.isInteger(number) &&
    number >= 0
  );
}


// =========================================================
// SAVE FIXTURE RESULT
// =========================================================

async function saveFixtureResult(
  fixtureId,
  homeScore,
  awayScore
) {

  if (!season.started) {

    alert(
      "Start the season before entering results."
    );

    return;
  }


  if (
    !isValidScore(homeScore) ||
    !isValidScore(awayScore)
  ) {

    alert(
      "Please enter valid whole-number scores."
    );

    return;
  }


  /*
   * First try the normal fixture ID.
   */

  let fixture =
    fixtures.find(
      function(item) {

        return (
          String(item.id || "") ===
          String(fixtureId || "")
        );
      }
    );


  /*
   * Older fixtures may not have had an ID.
   *
   * The renderer now gives those fixtures
   * a temporary/stable ID before displaying
   * the Save Result button.
   */


  if (!fixture) {

    alert(
      "Fixture not found. Please refresh the admin page and try again."
    );

    return;
  }
  if (fixture.voided === true) {
    alert("This fixture is voided and cannot receive a score.");
    return;
  }

  fixture.homeScore =
    Number(homeScore);

  fixture.awayScore =
    Number(awayScore);

  fixture.resultEntered =
    true;

  fixture.updatedAt =
    Date.now();


  const saved =
    await saveCompetition();


  if (!saved) {
    return;
  }


  renderTable();

  renderFixtures();

  updateSeasonControlState();


  alert(
    "✅ Result saved successfully."
  );
}


// =========================================================
// RENDER FIXTURES
// =========================================================

function renderFixtures() {

  if (!adminFixtureList) {
    return;
  }


  adminFixtureList.innerHTML =
    "";


  if (
    fixtures.length === 0
  ) {

    adminFixtureList.innerHTML = `
      <p>
        No fixtures generated.
      </p>
    `;

    return;
  }


  const sortedFixtures =
    [...fixtures].sort(
      function(a, b) {

        return (
          Number(a.round || 0) -
          Number(b.round || 0)
        );
      }
    );


  let currentRound =
    null;


  sortedFixtures.forEach(
  function(fixture, fixtureIndex) {

    /*
     * Some older fixtures were created without
     * an ID. Give them one now so their results
     * can be saved normally.
     */

    if (!fixture.id) {

      fixture.id =
        `legacy-${fixture.round || 1}-${fixtureIndex}-${teamKey(
          getFixtureHomeName(fixture)
        )}-${teamKey(
          getFixtureAwayName(fixture)
        )}`;
    }

      const round =
        Number(
          fixture.round || 1
        );


      if (
        round !==
        currentRound
      ) {

        currentRound =
          round;


        const heading =
          document.createElement(
            "h3"
          );

        heading.textContent =
          `MATCH DAY ${round}`;

        adminFixtureList.appendChild(
          heading
        );
      }


      const homeName =
  getFixtureHomeName(fixture);

const awayName =
  getFixtureAwayName(fixture);


      const score =
        getAdminFixtureScore(
          fixture
        );


      const card =
        document.createElement(
          "div"
        );


      card.className =
        "admin-fixture";


      card.innerHTML = `
        <div class="fixture-score-row">
          <strong class="fixture-home-team">${escapeHTML(homeName)}</strong>
          <input type="number" min="0" step="1" class="fixture-home-score" value="${score ? score.home : ""}" placeholder="0" aria-label="Home score" ${fixture.voided === true ? "disabled" : ""}>
          <span class="fixture-score-separator">${fixture.voided === true ? "VOIDED" : "-"}</span>
          <input type="number" min="0" step="1" class="fixture-away-score" value="${score ? score.away : ""}" placeholder="0" aria-label="Away score" ${fixture.voided === true ? "disabled" : ""}>
          <strong class="fixture-away-team">${escapeHTML(awayName)}</strong>
          ${fixture.voided === true ? `<strong>VOIDED</strong><button class="unvoid-fixture" data-fixture-id="${escapeHTML(fixture.id)}">↩️ Unvoid Match</button>` : `<button class="save-fixture-result" data-fixture-id="${escapeHTML(fixture.id)}">💾 Save</button><button class="void-fixture" data-fixture-id="${escapeHTML(fixture.id)}">Void Match</button>`}
        </div>
`;


      adminFixtureList.appendChild(
        card
      );
    }
  );
}


// =========================================================
// RESULT BUTTON HANDLER
// =========================================================

if (adminFixtureList) {

  adminFixtureList.addEventListener(
    "click",
    async function(event) {

      const unvoidButton = event.target.closest(".unvoid-fixture");
      if (unvoidButton) {
        if (!canModifyCompetition()) return;
        const id = unvoidButton.dataset.fixtureId;
        const fixture = fixtures.find(item => String(item.id || "") === String(id || ""));
        if (!fixture || fixture.voided !== true) return;
        if (!window.confirm("Unvoid this fixture? It will return to the league as an unplayed match. You can enter its score again. Other fixtures will remain unchanged.")) return;
        fixture.voided = false;
        fixture.homeScore = null;
        fixture.awayScore = null;
        fixture.resultEntered = false;
        fixture.updatedAt = Date.now();
        if (!(await saveCompetition())) return;
        renderTable();
        renderFixtures();
        updateSeasonControlState();
        alert("Fixture unvoided. It is now available for a new result.");
        return;
      }

      const voidButton = event.target.closest(".void-fixture");
      if (voidButton) {
        const id = voidButton.dataset.fixtureId;
        const fixture = fixtures.find(item => String(item.id || "") === String(id || ""));
        if (!fixture || fixture.voided === true) return;
        if (!window.confirm("Void this fixture? It remains visible but its score will not count. Any return fixture remains unchanged.")) return;
        fixture.voided = true; fixture.homeScore = null; fixture.awayScore = null;
        fixture.resultEntered = false; fixture.updatedAt = Date.now();
        if (!(await saveCompetition())) return;
        renderTable(); renderFixtures(); updateSeasonControlState();
        alert("Fixture marked VOIDED. Other fixtures were not changed.");
        return;
      }

      const button =
        event.target.closest(
          ".save-fixture-result"
        );


      if (!button) {
        return;
      }


      const fixtureId =
        button.dataset.fixtureId;


      const container =
        button.closest(
          ".admin-fixture"
        );


      if (!container) {
        return;
      }


      const homeInput =
        container.querySelector(
          ".fixture-home-score"
        );


      const awayInput =
        container.querySelector(
          ".fixture-away-score"
        );


      await saveFixtureResult(
        fixtureId,
        homeInput.value,
        awayInput.value
      );
    }
  );
}


// =========================================================
// UPDATE FIXTURE TITLE
// =========================================================

function updateFixtureTitle() {

  if (!adminFixtureTitle) {
    return;
  }


  if (
    season.format ===
    "champions"
  ) {

    adminFixtureTitle.textContent =
      "⚽ Champions League League Phase";

  } else {

    adminFixtureTitle.textContent =
      "⚽ Fixtures & Results";
  }
}


// =========================================================
// UPDATE TABLE TITLE
// =========================================================

function updateTableTitle() {

  if (!adminTableTitle) {
    return;
  }


  if (
    season.format ===
    "champions"
  ) {

    adminTableTitle.textContent =
      "🏆 Champions League Table";

  } else {

    adminTableTitle.textContent =
      "📊 League Table";
  }
}


// =========================================================
// UPDATE QUALIFICATION LEGEND
// =========================================================

function updateQualificationLegend() {

  if (!qualificationLegend) {
    return;
  }


  if (
    season.format ===
      "champions" &&
    Number(
      season.qualificationCount || 0
    ) > 0
  ) {

    qualificationLegend.style.display =
      "block";

  } else {

    qualificationLegend.style.display =
      "none";
  }
}

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 8 — CHAMPIONS LEAGUE KNOCKOUT DRAW
// =========================================================


// =========================================================
// GET QUALIFIED TEAMS
// =========================================================

function getQualifiedTeams() {

  if (
    season.format !== "champions"
  ) {
    return [];
  }


  const table =
    calculateLeagueTable();


  const qualificationCount =
    Number(
      season.qualificationCount || 0
    );


  if (
    qualificationCount <= 0
  ) {
    return [];
  }


  return table
    .slice(
      0,
      qualificationCount
    )
    .map(
      function(row) {
        return row.team;
      }
    );
}


// =========================================================
// CREATE KNOCKOUT MATCH
// =========================================================

function createKnockoutMatch(
  tieId,
  matchNumber,
  homeTeam,
  awayTeam
) {

  return {

    id:
      `${tieId}-M${matchNumber}`,

    tieId:

      tieId,

    matchNumber:

      matchNumber,

    homeTeam: {

      teamName:
        homeTeam

    },

    awayTeam: {

      teamName:
        awayTeam

    },

    homeScore:
      null,

    awayScore:
      null,

    resultEntered:
      false,

    winner:
      "",

    updatedAt:
      null
  };
}


// =========================================================
// CREATE KNOCKOUT TIE
// =========================================================

function createKnockoutTie(
  round,
  tieNumber,
  teamA,
  teamB,
  legsOverride = null
) {

  const tieId =
    `${round}-T${tieNumber}`;


  const matches = [];


  const legs =
    Number(
      legsOverride ??
      season.knockoutLegs ??
      1
    );


  if (legs === 2) {

    /*
     * First leg
     */

    matches.push(
      createKnockoutMatch(
        tieId,
        1,
        teamA,
        teamB
      )
    );


    /*
     * Second leg reverses
     * the home team.
     */

    matches.push(
      createKnockoutMatch(
        tieId,
        2,
        teamB,
        teamA
      )
    );

  } else {

    matches.push(
      createKnockoutMatch(
        tieId,
        1,
        teamA,
        teamB
      )
    );
  }


  return {

    id:
      tieId,

    round:
      round,

    tieNumber:
      tieNumber,

    teamA:
      teamA,

    teamB:
      teamB,

    matches:
      matches,

    winner:
      "",

    loser:
      "",

    completed:
      false
  };
}


// =========================================================
// CREATE RANDOM KNOCKOUT DRAW
// =========================================================

function createRandomKnockoutDraw(
  qualifiedTeams
) {

  const shuffled =
    shuffleArray(
      [...qualifiedTeams]
    );


  const firstRound =
    qualifiedTeams.length === 16
      ? "R16"
      : "QF";


  const ties = [];


  for (
    let i = 0;
    i < shuffled.length;
    i += 2
  ) {

    const tieNumber =
      Math.floor(i / 2) + 1;


    ties.push(
      createKnockoutTie(
        firstRound,
        tieNumber,
        shuffled[i],
        shuffled[i + 1]
      )
    );
  }


  return ties;
}


// =========================================================
// DRAW KNOCKOUT STAGE
// =========================================================

async function drawKnockoutStage() {

  if (
    season.format !==
    "champions"
  ) {

    alert(
      "Knockout stage is only available for Champions League."
    );

    return;
  }


  if (
    !season.started
  ) {

    alert(
      "Start the Champions League season first."
    );

    return;
  }


  if (
    knockout.drawLocked
  ) {

    alert(
      "🔒 The knockout draw has already been completed and locked."
    );

    return;
  }


  if (
    !areLeagueFixturesComplete()
  ) {

    alert(
      "⚠️ Complete all Champions League league-phase fixtures before drawing the knockout stage."
    );

    return;
  }


  const qualifiedTeams =
    getQualifiedTeams();


  const required =
    Number(
      season.qualificationCount || 0
    );


  if (
    qualifiedTeams.length !==
    required
  ) {

    alert(
      `Unable to create the knockout draw. ${required} qualified teams are required.`
    );

    return;
  }


  const firstRound =
    getChampionsFirstKnockoutRound();


  const confirmed =
    confirm(
      `Create the Champions League ${firstRound} draw now?\n\nThe draw will be random and permanently locked after it is saved.`
    );


  if (!confirmed) {
    return;
  }


  /*
   * Safety check immediately before
   * creating the draw.
   */

  if (
    knockout.drawLocked
  ) {

    alert(
      "The knockout draw has already been locked."
    );

    return;
  }


  const ties =
    createRandomKnockoutDraw(
      qualifiedTeams
    );


  knockout.enabled =
    true;

  knockout.qualificationCount =
    required;

  knockout.drawLocked =
    true;


  if (
    firstRound === "R16"
  ) {

    knockout.roundOf16 =
      ties;

    knockout.quarterFinals =
      [];

  } else {

    knockout.roundOf16 =
      [];

    knockout.quarterFinals =
      ties;
  }


  knockout.semiFinals =
    [];

  knockout.thirdPlace =
    null;

  knockout.final =
    null;


  season.phase =
    "knockout";


  const saved =
    await saveCompetition();


  if (!saved) {
    return;
  }


  renderKnockout();


  if (knockoutDrawStatus) {

    knockoutDrawStatus.textContent =
      `🔒 ${firstRound} draw completed and permanently locked.`;
  }


  alert(
    `🏆 ${firstRound} draw completed successfully.`
  );
}


// =========================================================
// DRAW BUTTON
// =========================================================

if (drawKnockoutButton) {

  drawKnockoutButton.addEventListener(
    "click",
    drawKnockoutStage
  );
}


// =========================================================
// GET CURRENT KNOCKOUT ROUND
// =========================================================

function getCurrentKnockoutRound() {

  if (
    knockout.final &&
    knockout.final.length > 0
  ) {

    return "FINAL";
  }


  if (knockout.directFinalist) {
    const directNotice = document.createElement("p");
    directNotice.textContent = "Direct finalist: " + knockout.directFinalist + " (paired one-leg quarter-final voided).";
    adminKnockoutList.appendChild(directNotice);
  }

  if (
    knockout.semiFinals &&
    knockout.semiFinals.length > 0
  ) {

    return "SF";
  }


  if (
    knockout.quarterFinals &&
    knockout.quarterFinals.length > 0
  ) {

    return "QF";
  }


  if (
    knockout.roundOf16 &&
    knockout.roundOf16.length > 0
  ) {

    return "R16";
  }


  return "";
}


// =========================================================
// DISPLAY KNOCKOUT MATCHES
// =========================================================

function renderKnockoutTie(
  tie,
  container,
  allowVoid = true
) {

  const wrapper =
    document.createElement(
      "div"
    );


  wrapper.style.border =
    "1px solid #ccc";

  wrapper.style.borderRadius =
    "10px";

  wrapper.style.padding =
    "12px";

  wrapper.style.marginBottom =
    "12px";


  const title =
    document.createElement(
      "h4"
    );


  title.textContent =
    `${tie.round} — Tie ${tie.tieNumber}`;


  wrapper.appendChild(
    title
  );


  const teamsLine =
    document.createElement(
      "p"
    );


  teamsLine.innerHTML = `
    <strong>
      ${escapeHTML(tie.teamA)}
    </strong>

    vs

    <strong>
      ${escapeHTML(tie.teamB)}
    </strong>
  `;


  wrapper.appendChild(
    teamsLine
  );


  tie.matches.forEach(
    function(match) {

      const matchBox =
        document.createElement(
          "div"
        );


      matchBox.style.marginTop =
        "10px";


      const score =
        getAdminFixtureScore(
          match
        );


      matchBox.innerHTML = `
        <div><strong>Leg ${match.matchNumber}</strong> ${match.voided === true ? "<strong>— VOIDED</strong>" : ""}</div>

        <div
          style="
            display:flex;
            gap:8px;
            align-items:center;
            flex-wrap:wrap;
            margin-top:6px;
          "
        >

          <span>
            ${escapeHTML(
              getTeamName(
                match.homeTeam
              )
            )}
          </span>

          <input
            type="number"
            min="0"
            step="1"
            class="knockout-home-score"
            value="${
              score
                ? score.home
                : ""
            }"
            placeholder="0"
            ${match.voided === true ? "disabled" : ""}
            style="width:65px;"
          >

          <span>
            -
          </span>

          <input
            type="number"
            min="0"
            step="1"
            class="knockout-away-score"
            value="${
              score
                ? score.away
                : ""
            }"
            placeholder="0"
            style="width:65px;"
          >

          <span>
            ${escapeHTML(
              getTeamName(
                match.awayTeam
              )
            )}
          </span>

          ${match.voided === true ? "" : `<button class="save-knockout-match" data-tie-id="${escapeHTML(tie.id)}" data-match-id="${escapeHTML(match.id)}">💾 Save</button>`}
          ${allowVoid && match.voided !== true ? `<button class="void-knockout-match" data-tie-id="${escapeHTML(tie.id)}" data-match-id="${escapeHTML(match.id)}">Void Match</button>` : ""}

        </div>
      `;


      wrapper.appendChild(
        matchBox
      );
    }
  );


  if (tie.oneLegQuarterFinalVoid === true) {
    const notice = document.createElement("p");
    notice.textContent = "VOIDED — both teams eliminated. The paired quarter-final winner advances directly to the final.";
    wrapper.appendChild(notice);
  }

  if (tie.winner) {

    const winner =
      document.createElement(
        "p"
      );


    winner.innerHTML = `
      🏆 Winner:
      <strong>
        ${escapeHTML(tie.winner)}
      </strong>
    `;


    wrapper.appendChild(
      winner
    );
  }


  container.appendChild(
    wrapper
  );
}


// =========================================================
// RENDER KNOCKOUT
// =========================================================

function renderKnockout() {

  if (
    !adminKnockoutSection ||
    !adminKnockoutList
  ) {
    return;
  }


  if (
    season.format !==
    "champions"
  ) {

    return;
  }





  adminKnockoutList.innerHTML =
    "";


  if (
    !knockout.drawLocked
  ) {

    adminKnockoutList.innerHTML = `
      <p>
        🟡 Knockout draw has not been completed.
      </p>
    `;

    if (knockoutQualificationStatus) {

      const count =
        getQualifiedTeams().length;

      const required =
        Number(
          season.qualificationCount || 0
        );

      knockoutQualificationStatus.textContent =
        `Qualified: ${count}/${required}`;
    }

    return;
  }


  if (
    knockoutQualificationStatus
  ) {

    knockoutQualificationStatus.textContent =
      `🔒 Draw locked — ${knockout.qualificationCount} teams qualified.`;
  }


  if (
    knockoutDrawStatus
  ) {

    knockoutDrawStatus.textContent =
      "🔒 Knockout draw is permanently locked.";
  }


  if (
    knockout.roundOf16 &&
    knockout.roundOf16.length > 0
  ) {

    const heading =
      document.createElement(
        "h3"
      );

    heading.textContent =
      "🏆 Round of 16";

    adminKnockoutList.appendChild(
      heading
    );


    knockout.roundOf16.forEach(
      function(tie) {

        renderKnockoutTie(
          tie,
          adminKnockoutList,
          true
        );
      }
    );
  }


  if (
    knockout.quarterFinals &&
    knockout.quarterFinals.length > 0
  ) {

    const heading =
      document.createElement(
        "h3"
      );

    heading.textContent =
      "🏆 Quarter-finals";

    adminKnockoutList.appendChild(
      heading
    );


    knockout.quarterFinals.forEach(
      function(tie) {

        renderKnockoutTie(
          tie,
          adminKnockoutList,
          true
        );
      }
    );
  }


  if (
    knockout.semiFinals &&
    knockout.semiFinals.length > 0
  ) {

    const heading =
      document.createElement(
        "h3"
      );

    heading.textContent =
      "🏆 Semi-finals";

    adminKnockoutList.appendChild(
      heading
    );


    knockout.semiFinals.forEach(
      function(tie) {

        renderKnockoutTie(
          tie,
          adminKnockoutList,
          false
        );
      }
    );
  }


  if (
    knockout.thirdPlace
  ) {

    const heading =
      document.createElement(
        "h3"
      );

    heading.textContent =
      "🥉 Third-place Match";

    adminKnockoutList.appendChild(
      heading
    );


    renderKnockoutTie(
      knockout.thirdPlace,
      adminKnockoutList,
      true
    );
  }


  if (
    knockout.final &&
    knockout.final.length > 0
  ) {

    const heading =
      document.createElement(
        "h3"
      );

    heading.textContent =
      "🏆 Final";

    adminKnockoutList.appendChild(
      heading
    );


    knockout.final.forEach(
      function(tie) {

        renderKnockoutTie(
          tie,
          adminKnockoutList,
          false
        );
      }
    );
  }
}


// =========================================================
// INITIAL KNOCKOUT RENDER
// =========================================================

renderKnockout();

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 9 — KNOCKOUT RESULTS + WINNERS
// =========================================================


// =========================================================
// FIND KNOCKOUT TIE
// =========================================================

function findKnockoutTie(tieId) {

  const allGroups = [
    knockout.roundOf16 || [],
    knockout.quarterFinals || [],
    knockout.semiFinals || [],
    knockout.thirdPlace
      ? [knockout.thirdPlace]
      : [],
    knockout.final || []
  ];


  for (
    const group of allGroups
  ) {

    const found =
      group.find(
        function(tie) {

          return (
            tie.id === tieId
          );
        }
      );


    if (found) {
      return found;
    }
  }


  return null;
}


function isKnockoutVoidAllowed(tieId) {
  if ((knockout.roundOf16 || []).some(tie => tie.id === tieId)) return true;
  if ((knockout.quarterFinals || []).some(tie => tie.id === tieId)) return true;
  return !!(knockout.thirdPlace && knockout.thirdPlace.id === tieId);
}


// =========================================================
// FIND KNOCKOUT MATCH
// =========================================================

function findKnockoutMatch(
  tie,
  matchId
) {

  if (!tie) {
    return null;
  }


  return (
    tie.matches || []
  ).find(
    function(match) {

      return (
        match.id === matchId
      );
    }
  ) || null;
}


// =========================================================
// GET KNOCKOUT AGGREGATE
// =========================================================

function getKnockoutAggregate(
  tie
) {

  if (!tie) {
    return null;
  }


  let teamAScore = 0;
  let teamBScore = 0;


  for (
    const match of tie.matches || []
  ) {

    if (match.voided === true) continue;

    if (
      !match.resultEntered
    ) {

      return null;
    }


    const homeScore =
      Number(
        match.homeScore
      );

    const awayScore =
      Number(
        match.awayScore
      );


    if (
      !Number.isFinite(homeScore) ||
      !Number.isFinite(awayScore)
    ) {

      return null;
    }


    const homeTeam =
      getTeamName(
        match.homeTeam
      );

    const awayTeam =
      getTeamName(
        match.awayTeam
      );


    if (
      homeTeam === tie.teamA
    ) {

      teamAScore +=
        homeScore;

      teamBScore +=
        awayScore;

    } else if (
      homeTeam === tie.teamB
    ) {

      teamBScore +=
        homeScore;

      teamAScore +=
        awayScore;

    } else {

      return null;
    }
  }


  return {
    teamA:
      teamAScore,

    teamB:
      teamBScore
  };
}


// =========================================================
// DETERMINE KNOCKOUT WINNER
// =========================================================

function determineKnockoutWinner(
  tie
) {

  if (!tie) {
    return {
      status: "invalid"
    };
  }


  const aggregate =
    getKnockoutAggregate(
      tie
    );


  if (!aggregate) {

    return {
      status: "incomplete"
    };
  }


  if (
    aggregate.teamA >
    aggregate.teamB
  ) {

    return {
      status: "winner",
      winner: tie.teamA,
      loser: tie.teamB
    };
  }


  if (
    aggregate.teamB >
    aggregate.teamA
  ) {

    return {
      status: "winner",
      winner: tie.teamB,
      loser: tie.teamA
    };
  }


  /*
   * A tied knockout tie cannot
   * automatically advance a team.
   *
   * The admin must select the winner.
   */

  return {
    status: "draw"
  };
}


// =========================================================
// SET KNOCKOUT WINNER
// =========================================================

async function setKnockoutWinner(
  tieId,
  winner
) {

  const tie =
    findKnockoutTie(
      tieId
    );


  if (!tie) {

    alert(
      "Knockout tie not found."
    );

    return;
  }


  if (
    winner !== tie.teamA &&
    winner !== tie.teamB
  ) {

    alert(
      "Invalid knockout winner."
    );

    return;
  }


  const result =
    determineKnockoutWinner(
      tie
    );


  if (
    result.status !==
    "draw"
  ) {

    alert(
      "A manual winner is only required when the tie is level."
    );

    return;
  }


  tie.winner =
    winner;

  tie.loser =
    winner === tie.teamA
      ? tie.teamB
      : tie.teamA;

  tie.completed =
    true;


  const saved =
    await saveCompetition();


  if (!saved) {
    return;
  }


  renderKnockout();


  alert(
    `🏆 ${winner} advances.`
  );
}


// =========================================================
// SAVE KNOCKOUT MATCH RESULT
// =========================================================

async function saveKnockoutMatchResult(
  tieId,
  matchId,
  homeScore,
  awayScore
) {

  if (
    !season.started
  ) {

    alert(
      "Start the season first."
    );

    return;
  }


  const tie =
    findKnockoutTie(
      tieId
    );


  if (!tie) {

    alert(
      "Knockout tie not found."
    );

    return;
  }


  if (
    tie.completed
  ) {

    alert(
      "This knockout tie has already been completed."
    );

    return;
  }


  const match =
    findKnockoutMatch(
      tie,
      matchId
    );


  if (!match) {

    alert(
      "Knockout match not found."
    );

    return;
  }
  if (match.voided === true) {
    alert("This knockout match is voided and cannot receive a score.");
    return;
  }

  if (
    !isValidScore(homeScore) ||
    !isValidScore(awayScore)
  ) {

    alert(
      "Please enter valid whole-number scores."
    );

    return;
  }


  match.homeScore =
    Number(homeScore);

  match.awayScore =
    Number(awayScore);

  match.resultEntered =
    true;

  match.updatedAt =
    Date.now();


  /*
   * Check whether the entire tie
   * has now been completed.
   */

  const result =
    determineKnockoutWinner(
      tie
    );


  if (
    result.status ===
    "winner"
  ) {

    tie.winner =
      result.winner;

    tie.loser =
      result.loser;

    tie.completed =
      true;
  }


  const saved =
    await saveCompetition();


  if (!saved) {
    return;
  }


  renderKnockout();


  if (
    result.status ===
    "winner"
  ) {

    alert(
      `🏆 ${result.winner} advances.`
    );

  } else if (
    result.status ===
    "draw"
  ) {

    alert(
      "The knockout tie is level. Select the team that advances."
    );

  } else {

    alert(
      "✅ Knockout result saved."
    );
  }
}


// =========================================================
// KNOCKOUT RESULT BUTTON HANDLER
// =========================================================

if (adminKnockoutList) {

  adminKnockoutList.addEventListener(
    "click",
    async function(event) {

      const voidButton = event.target.closest(".void-knockout-match");
      if (voidButton) {
        const tieId = voidButton.dataset.tieId;
        const matchId = voidButton.dataset.matchId;
        const tie = findKnockoutTie(tieId);
        if (!tie || !isKnockoutVoidAllowed(tieId)) {
          alert("Void Match is not allowed for this stage.");
          return;
        }
        if (tie.completed) {
          const isRoundOf16 = (knockout.roundOf16 || []).some(item => item.id === tieId);
          const isQuarterFinal = (knockout.quarterFinals || []).some(item => item.id === tieId);
          const downstreamAlreadyCreated =
            (isRoundOf16 && (knockout.quarterFinals || []).length > 0) ||
            (isQuarterFinal && (knockout.semiFinals || []).length > 0);
          if (downstreamAlreadyCreated) {
            alert("This tie is completed and the next round has already been created. Void Match is blocked to protect the existing downstream fixtures.");
            return;
          }
        }
        const match = findKnockoutMatch(tie, matchId);
        if (!match || match.voided === true) return;
        const isQuarterFinal = (knockout.quarterFinals || []).some(item => item.id === tieId);
        const specialVoid = isQuarterFinal && Number(season.knockoutLegs || 1) === 1 && (tie.matches || []).length === 1;
        if (specialVoid) {
          const alreadyVoided = (knockout.quarterFinals || []).some(item => item.id !== tieId && item.oneLegQuarterFinalVoid === true);
          if (alreadyVoided) {
            alert("Only one quarter-final may use this direct-final advancement rule.");
            return;
          }
          const tieIndex = knockout.quarterFinals.findIndex(item => item.id === tieId);
          const pairedTie = knockout.quarterFinals[tieIndex % 2 === 0 ? tieIndex + 1 : tieIndex - 1];
          if (!pairedTie || !pairedTie.completed || !pairedTie.winner) {
            alert("The paired quarter-final must already have a confirmed winner.");
            return;
          }
        }
        if (!window.confirm(specialVoid
          ? "Void this one-leg quarter-final? Both teams here are eliminated; the winner of the paired quarter-final advances directly to the final."
          : "Void this knockout match? It contributes no goals to the aggregate. If the tie is level afterward, manually select who advances.")) return;
        match.voided = true; match.homeScore = null; match.awayScore = null;
        match.resultEntered = false; match.updatedAt = Date.now();
        tie.winner = ""; tie.loser = ""; tie.completed = false;
        if (specialVoid) {
          tie.oneLegQuarterFinalVoid = true;
          tie.voided = true;
        }

        const recalculated = specialVoid ? { status: "voided-quarter-final" } : determineKnockoutWinner(tie);
        if (recalculated.status === "winner") {
          tie.winner = recalculated.winner;
          tie.loser = recalculated.loser;
          tie.completed = true;
        }

        if (!(await saveCompetition())) return;
        if (specialVoid) await checkKnockoutProgression();
        renderKnockout();
        if (recalculated.status === "voided-quarter-final") {
          alert("Quarter-final voided. Both teams eliminated; paired quarter-final winner advances directly to the final.");
        } else if (recalculated.status === "winner") {
          alert("Knockout match marked VOIDED. The remaining valid result still decides the tie: " + recalculated.winner + " advances.");
        } else if (recalculated.status === "draw") {
          alert("Knockout match marked VOIDED. The tie is level; manually select who advances.");
        } else {
          alert("Knockout match marked VOIDED. The tie remains incomplete until the remaining valid match is resolved.");
        }
        return;
      }

      /*
       * SAVE SCORE
       */

      const saveButton =
        event.target.closest(
          ".save-knockout-match"
        );


      if (saveButton) {

        const tieId =
          saveButton.dataset.tieId;

        const matchId =
          saveButton.dataset.matchId;


        const box =
          saveButton.parentElement;


        const homeInput =
          box.querySelector(
            ".knockout-home-score"
          );


        const awayInput =
          box.querySelector(
            ".knockout-away-score"
          );


        if (
          !homeInput ||
          !awayInput
        ) {
          return;
        }


        const confirmed =
          window.confirm(
            "⚠️ CONFIRM KNOCKOUT SCORE\n\n" +
            "Team A: " + homeInput.value + "\n" +
            "Team B: " + awayInput.value + "\n\n" +
            "Please confirm that this score is correct.\n\n" +
            "⚠️ IMPORTANT: Once this score is saved, " +
            "the admin cannot change or edit the score. " +
            "Please check it carefully before confirming.\n\n" +
            "Click OK to confirm the score or Cancel to review it."
          );

        if (!confirmed) {
          return;
        }

        await saveKnockoutMatchResult(
          tieId,
          matchId,
          homeInput.value,
          awayInput.value
        );


        return;
      }


      /*
       * MANUAL WINNER
       */

      const winnerButton =
        event.target.closest(
          ".select-knockout-winner"
        );


      if (winnerButton) {

        const tieId =
          winnerButton.dataset.tieId;

        const winner =
          winnerButton.dataset.winner;


        await setKnockoutWinner(
          tieId,
          winner
        );
      }
    }
  );
}


// =========================================================
// ADD MANUAL WINNER BUTTONS
// =========================================================

function addManualWinnerControls(
  tie,
  container
) {

  if (!tie) {
    return;
  }


  if (
    tie.completed
  ) {
    return;
  }


  const result =
    determineKnockoutWinner(
      tie
    );


  if (
    result.status !==
    "draw"
  ) {
    return;
  }


  const box =
    document.createElement(
      "div"
    );


  box.style.marginTop =
    "10px";

  box.style.padding =
    "10px";

  box.style.border =
    "1px solid #ccc";

  box.style.borderRadius =
    "8px";


  box.innerHTML = `
    <p>
      ⚠️ The tie is level.
      Select the team that advances:
    </p>

    <button
      class="select-knockout-winner"
      data-tie-id="${escapeHTML(
        tie.id
      )}"
      data-winner="${escapeHTML(
        tie.teamA
      )}"
    >
      🏆 ${escapeHTML(
        tie.teamA
      )}
    </button>

    <button
      class="select-knockout-winner"
      data-tie-id="${escapeHTML(
        tie.id
      )}"
      data-winner="${escapeHTML(
        tie.teamB
      )}"
    >
      🏆 ${escapeHTML(
        tie.teamB
      )}
    </button>
  `;


  container.appendChild(
    box
  );
}


// =========================================================
// EXTEND KNOCKOUT TIE RENDERING
// =========================================================

const originalRenderKnockoutTie =
  renderKnockoutTie;

renderKnockoutTie =
  function(
    tie,
    container,
    allowVoid = true
  ) {

    const before =
      container.children.length;


    originalRenderKnockoutTie(
      tie,
      container,
      allowVoid
    );


    /*
     * The tie wrapper is the last
     * element added by the original
     * renderer.
     */

    const wrapper =
      container.children[
        container.children.length - 1
      ];


    if (
      wrapper &&
      container.children.length >
      before
    ) {

      addManualWinnerControls(
        tie,
        wrapper
      );
    }
  };


// =========================================================
// KNOCKOUT COMPLETION CHECK
// =========================================================

function areTiesComplete(
  ties
) {

  if (
    !Array.isArray(ties) ||
    ties.length === 0
  ) {

    return false;
  }


  return ties.every(
    function(tie) {

      return (
        tie.completed === true &&
        !!tie.winner
      );
    }
  );
}


// =========================================================
// GET WINNERS FROM ROUND
// =========================================================

function getRoundWinners(
  ties
) {

  if (
    !areTiesComplete(ties)
  ) {

    return [];
  }


  return ties.map(
    function(tie) {

      return tie.winner;
    }
  );
}


// =========================================================
// GET LOSERS FROM ROUND
// =========================================================

function getRoundLosers(
  ties
) {

  if (
    !areTiesComplete(ties)
  ) {

    return [];
  }


  return ties.map(
    function(tie) {

      return tie.loser;
    }
  );
}

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 10 — NEXT KNOCKOUT ROUNDS
// =========================================================


// =========================================================
// CREATE NEXT ROUND TIES
// =========================================================

function createNextKnockoutRound(
  round,
  teamsForRound
) {

  const ties = [];


  for (
    let i = 0;
    i < teamsForRound.length;
    i += 2
  ) {

    const tieNumber =
      Math.floor(i / 2) + 1;


    ties.push(
      createKnockoutTie(
        round,
        tieNumber,
        teamsForRound[i],
        teamsForRound[i + 1]
      )
    );
  }


  return ties;
}


// =========================================================
// ADVANCE FROM ROUND OF 16
// =========================================================

async function createQuarterFinals() {

  if (
    !knockout.roundOf16 ||
    knockout.roundOf16.length === 0
  ) {
    return false;
  }


  if (
    !areTiesComplete(
      knockout.roundOf16
    )
  ) {
    return false;
  }


  if (
    knockout.quarterFinals &&
    knockout.quarterFinals.length > 0
  ) {
    return true;
  }


  const winners =
    getRoundWinners(
      knockout.roundOf16
    );


  if (
    winners.length !== 8
  ) {
    return false;
  }


  knockout.quarterFinals =
    createNextKnockoutRound(
      "QF",
      winners
    );


  return true;
}


// =========================================================
// ADVANCE FROM QUARTER-FINALS
// =========================================================

async function createSemiFinals() {
  const ties = knockout.quarterFinals || [];
  if (ties.length !== 4 || (knockout.semiFinals || []).length > 0) return false;
  const voidIndexes = ties.map((tie, index) => tie.oneLegQuarterFinalVoid === true ? index : -1).filter(index => index >= 0);
  if (voidIndexes.length === 0) {
    if (!areTiesComplete(ties)) return false;
    const winners = getRoundWinners(ties);
    if (winners.length !== 4) return false;
    knockout.directFinalist = "";
    knockout.semiFinals = createNextKnockoutRound("SF", winners);
    return true;
  }
  if (Number(season.knockoutLegs || 1) !== 1 || voidIndexes.length !== 1) return false;
  const voidIndex = voidIndexes[0];
  const pairedIndex = voidIndex % 2 === 0 ? voidIndex + 1 : voidIndex - 1;
  const pairedTie = ties[pairedIndex];
  if (!pairedTie || !pairedTie.completed || !pairedTie.winner) return false;
  const otherIndexes = voidIndex < 2 ? [2, 3] : [0, 1];
  const otherWinners = otherIndexes.map(index => ties[index].winner);
  if (otherWinners.some(winner => !winner)) return false;
  knockout.directFinalist = pairedTie.winner;
  knockout.semiFinals = createNextKnockoutRound("SF", otherWinners);
  return true;
}


// =========================================================
// CREATE FINAL + THIRD PLACE
// =========================================================

async function createFinalAndThirdPlace() {
  const directFinalist = String(knockout.directFinalist || "");
  const expectedSemis = directFinalist ? 1 : 2;
  if (!Array.isArray(knockout.semiFinals) || knockout.semiFinals.length !== expectedSemis) return false;
  if (!areTiesComplete(knockout.semiFinals)) return false;
  if (knockout.final && knockout.final.length > 0) return true;
  const winners = getRoundWinners(knockout.semiFinals);
  if (winners.length !== expectedSemis) return false;
  const finalists = directFinalist ? [directFinalist, winners[0]] : winners;
  knockout.final = [createKnockoutTie("FINAL", 1, finalists[0], finalists[1], 1)];
  if (directFinalist) {
    knockout.thirdPlace = null;
  } else {
    const losers = getRoundLosers(knockout.semiFinals);
    if (losers.length !== 2) return false;
    knockout.thirdPlace = createKnockoutTie("THIRD", 1, losers[0], losers[1], 1);
  }
  return true;
}


// =========================================================
// ADVANCE KNOCKOUT STAGE
// =========================================================

async function advanceKnockoutStage() {

  if (
    season.format !==
    "champions"
  ) {
    return;
  }


  if (
    !knockout.drawLocked
  ) {
    return;
  }


  let changed =
    false;


  /*
   * R16 → QF
   */

  if (
    knockout.roundOf16 &&
    knockout.roundOf16.length > 0 &&
    !knockout.quarterFinals.length
  ) {

    if (
      await createQuarterFinals()
    ) {

      changed =
        true;
    }
  }


  /*
   * QF → SF
   */

  if (
    knockout.quarterFinals &&
    knockout.quarterFinals.length > 0 &&
    !knockout.semiFinals.length
  ) {

    if (
      await createSemiFinals()
    ) {

      changed =
        true;
    }
  }


  /*
   * SF → Final + Third place
   */

  if (
    knockout.semiFinals &&
    knockout.semiFinals.length === (knockout.directFinalist ? 1 : 2) &&
    (!knockout.final || knockout.final.length === 0)
  ) {

    if (
      await createFinalAndThirdPlace()
    ) {

      changed =
        true;
    }
  }


  if (!changed) {
    return;
  }


  season.phase =
    "knockout";


  await saveCompetition();

  renderKnockout();
}


// =========================================================
// CHECK AND ADVANCE AFTER RESULT
// =========================================================

async function checkKnockoutProgression() {

  if (
    season.format !==
    "champions"
  ) {
    return;
  }


  await advanceKnockoutStage();
}


// =========================================================
// WRAP KNOCKOUT RESULT SAVE
// =========================================================

const originalSaveKnockoutMatchResult =
  saveKnockoutMatchResult;

saveKnockoutMatchResult =
  async function(
    tieId,
    matchId,
    homeScore,
    awayScore
  ) {

    await originalSaveKnockoutMatchResult(
      tieId,
      matchId,
      homeScore,
      awayScore
    );


    /*
     * Check whether the completed
     * result allows the competition
     * to move to the next round.
     */

    await checkKnockoutProgression();
  };


// =========================================================
// WRAP MANUAL WINNER SELECTION
// =========================================================

const originalSetKnockoutWinner =
  setKnockoutWinner;

setKnockoutWinner =
  async function(
    tieId,
    winner
  ) {

    await originalSetKnockoutWinner(
      tieId,
      winner
    );


    await checkKnockoutProgression();
  };


// =========================================================
// SHOW NEXT-ROUND STATUS
// =========================================================

function renderKnockoutProgressStatus() {

  if (
    !knockoutQualificationStatus
  ) {
    return;
  }


  if (
    !knockout.drawLocked
  ) {

    return;
  }


  if (
    knockout.roundOf16.length > 0 &&
    !knockout.quarterFinals.length
  ) {

    if (
      areTiesComplete(
        knockout.roundOf16
      )
    ) {

      knockoutQualificationStatus.textContent =
        "✅ Round of 16 complete. Quarter-finals will be created.";
    }

    return;
  }


  if (
    knockout.quarterFinals.length > 0 &&
    !knockout.semiFinals.length
  ) {

    if (
      areTiesComplete(
        knockout.quarterFinals
      )
    ) {

      knockoutQualificationStatus.textContent =
        "✅ Quarter-finals complete. Semi-finals will be created.";
    }

    return;
  }


  if (
    knockout.semiFinals.length === 2 &&
    (!knockout.final || knockout.final.length === 0)
  ) {

    if (
      areTiesComplete(
        knockout.semiFinals
      )
    ) {

      knockoutQualificationStatus.textContent =
        "✅ Semi-finals complete. Final and third-place match will be created.";
    }

    return;
  }


  if (
    knockout.final &&
    knockout.final.length > 0
  ) {

    knockoutQualificationStatus.textContent =
      "🏆 Final stage is active.";
  }
}


// =========================================================
// EXTEND KNOCKOUT RENDER
// =========================================================

const previousRenderKnockout =
  renderKnockout;

renderKnockout =
  function() {

    previousRenderKnockout();

    renderKnockoutProgressStatus();
  };


// =========================================================
// INITIAL PROGRESSION CHECK
// =========================================================

if (
  season.format === "champions" &&
  knockout.drawLocked
) {

  advanceKnockoutStage();
}

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 11 — FINAL RESULTS + PODIUM
// =========================================================


// =========================================================
// CHECK WHETHER A TIE IS COMPLETED
// =========================================================

function isKnockoutTieCompleted(tie) {

  return !!(
    tie &&
    tie.completed === true &&
    tie.winner
  );
}


// =========================================================
// GET COMPLETED FINAL
// =========================================================

function getCompletedFinal() {

  if (
    !knockout.final ||
    knockout.final.length === 0
  ) {
    return null;
  }


  const finalTie =
    knockout.final[0];


  if (
    !isKnockoutTieCompleted(
      finalTie
    )
  ) {
    return null;
  }


  return finalTie;
}


// =========================================================
// GET COMPLETED THIRD-PLACE MATCH
// =========================================================

function getCompletedThirdPlace() {

  const tie =
    knockout.thirdPlace;


  if (
    !isKnockoutTieCompleted(
      tie
    )
  ) {
    return null;
  }


  return tie;
}


// =========================================================
// UPDATE COMPETITION PODIUM
// =========================================================

async function updateCompetitionPodium() {

  if (
    season.format !==
    "champions"
  ) {
    return false;
  }


  const finalTie =
    getCompletedFinal();


  const thirdPlaceTie =
    getCompletedThirdPlace();


  if (!finalTie) {

    return false;
  }


  champions.champion =
    finalTie.winner;


  champions.runnerUp =
    finalTie.loser || "";


  if (thirdPlaceTie) {

    champions.thirdPlace =
      thirdPlaceTie.winner;
  }


  season.phase =
    "completed";


  const saved =
    await saveCompetition();


  if (!saved) {
    return false;
  }


  renderChampionsResults();


  return true;
}


// =========================================================
// CHECK WHETHER COMPETITION IS FINISHED
// =========================================================

function isChampionsCompetitionComplete() {

  if (
    season.format !==
    "champions"
  ) {
    return false;
  }


  const finalTie =
    getCompletedFinal();


  const thirdPlaceTie =
    getCompletedThirdPlace();


  return !!(
    finalTie &&
    thirdPlaceTie
  );
}


// =========================================================
// RENDER CHAMPIONS RESULTS
// =========================================================

function renderChampionsResults() {

  if (
    !adminChampionsSection ||
    !adminChampionsResults
  ) {
    return;
  }


  if (
    season.format !==
    "champions"
  ) {

    adminChampionsSection.style.display =
      "none";

    return;
  }


  adminChampionsSection.style.display =
    "block";


  adminChampionsResults.innerHTML =
    "";


  const finalTie =
    getCompletedFinal();


  const thirdPlaceTie =
    getCompletedThirdPlace();


  if (!finalTie) {

    adminChampionsResults.innerHTML = `
      <p>
        🟡 The Champions League final has not been completed yet.
      </p>
    `;

    return;
  }


  const champion =
    finalTie.winner;


  const runnerUp =
    finalTie.loser || "";


  const third =
    thirdPlaceTie
      ? thirdPlaceTie.winner
      : "";


  adminChampionsResults.innerHTML = `
    <div
      style="
        text-align:center;
        padding:20px;
      "
    >

      <h3>
        🏆 Champions League Results
      </h3>

      <p>
        🥇
        <strong>
          Champion
        </strong>
        <br>
        ${escapeHTML(
          champion
        )}
      </p>

      <p>
        🥈
        <strong>
          Runner-up
        </strong>
        <br>
        ${escapeHTML(
          runnerUp
        )}
      </p>

      <p>
        🥉
        <strong>
          Third Place
        </strong>
        <br>
        ${
          third
            ? escapeHTML(third)
            : "Third-place match pending."
        }
      </p>

    </div>
  `;


  if (
    champions.prizeAmount ||
    champions.prizeCurrency &&
    champions.prizeEnabled === true
  ) {

    const prize =
      document.createElement("p");

    prize.style.textAlign = "center";

    prize.textContent =
      "💰 Cash Prize: " +
      (champions.prizeCurrency || "") +
      " " +
      (champions.prizeAmount || "");

    adminChampionsResults.appendChild(prize);
  }


  if (
    isChampionsCompetitionComplete()
  ) {

    const complete =
      document.createElement(
        "p"
      );


    complete.style.textAlign =
      "center";


    complete.innerHTML = `
      <strong>
        🎉 Champions League season completed.
      </strong>
    `;


    adminChampionsResults.appendChild(
      complete
    );
  }
}


// =========================================================
// WRAP KNOCKOUT PROGRESSION
// =========================================================

const previousAdvanceKnockoutStage =
  advanceKnockoutStage;

advanceKnockoutStage =
  async function() {

    await previousAdvanceKnockoutStage();


    /*
     * After the final and third-place
     * match have both been completed,
     * store the official podium.
     */

    if (
      isChampionsCompetitionComplete()
    ) {

      await updateCompetitionPodium();
    }
  };


// =========================================================
// WRAP KNOCKOUT RESULT SAVE AGAIN
// =========================================================

const previousKnockoutResultSave =
  saveKnockoutMatchResult;

saveKnockoutMatchResult =
  async function(
    tieId,
    matchId,
    homeScore,
    awayScore
  ) {

    await previousKnockoutResultSave(
      tieId,
      matchId,
      homeScore,
      awayScore
    );


    /*
     * The previous wrapper advances
     * the competition. This final check
     * records the podium when applicable.
     */

    if (
      isChampionsCompetitionComplete()
    ) {

      await updateCompetitionPodium();
    }
  };


// =========================================================
// INITIAL RESULTS RENDER
// =========================================================

renderChampionsResults();

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 12 — CLEAR COMPETITION + NEW SEASON RESET
// =========================================================


// =========================================================
// CLEAR COMPETITION
// =========================================================

async function clearCompetition() {

  const confirmed =
    confirm(
      "⚠️ CLEAR COMPETITION?\n\n" +
      "This will remove:\n\n" +
      "• Fixtures\n" +
      "• Results\n" +
      "• Champions League knockout stages\n" +
      "• Current fixtures, results and season settings\n\n" +
      "🏆 League and Champions League winner records will be preserved.\n\n" +
      "✅ Approved teams will NOT be deleted.\n\n" +
      "This action cannot be undone."
    );


  if (!confirmed) {
    return;
  }


  /*
   * Second confirmation prevents
   * accidental deletion on phone.
   */

  const finalConfirmed =
    confirm(
      "FINAL CONFIRMATION\n\n" +
      "Approved teams will remain.\n" +
      "Only the current competition data will be cleared.\n\n" +
      "Continue?"
    );


  if (!finalConfirmed) {
    return;
  }


  /*
   * Reset only the active competition fields.
   * Admin-uploaded league title records are kept unchanged.
   * Restore the in-memory competition if saving fails.
   */
  const previousFixtures = fixtures;
  const previousSeason = season;
  const previousKnockout = knockout;
  const previousChampions = champions;

  fixtures = [];
  season = createDefaultSeason();
  knockout = createDefaultKnockout();
  champions = createDefaultChampions();

  const saved = await saveCompetition();

  if (!saved) {
    fixtures = previousFixtures;
    season = previousSeason;
    knockout = previousKnockout;
    champions = previousChampions;
    return;
  }


  /*
   * Refresh the dashboard.
   */

  renderAll();


  loadSeasonSettingsIntoForm();


  updateFormatSettings();

  updateChampionsSettingsFromTeams();

  updateSeasonControlState();

  enforceFormatLock();


  if (seasonControlMessage) {

    seasonControlMessage.textContent =
      "🟢 Competition cleared. Approved teams were kept. A new season can now be configured.";
  }


  alert(
    "✅ Competition cleared successfully.\n\n" +
    "Approved teams were kept.\n\n" +
    "You can now choose League or Champions League for the new season."
  );
}


// =========================================================
// CLEAR COMPETITION BUTTON
// =========================================================

if (clearCompetitionButton) {

  clearCompetitionButton.addEventListener(
    "click",
    clearCompetition
  );
}


// =========================================================
// LOGOUT
// =========================================================

if (logoutButton) {

  logoutButton.addEventListener(
    "click",
    async function() {

      const confirmed =
        confirm(
          "Logout from the admin dashboard?"
        );


      if (!confirmed) {
        return;
      }


      try {

        await signOut(auth);

      } catch (error) {

        console.error(
          "Logout error:",
          error
        );

        alert(
          "Unable to logout. Please try again."
        );
      }
    }
  );
}


// =========================================================
// FINAL DASHBOARD REFRESH
// =========================================================

function refreshAdminDashboard() {

  renderSeasonDetails();

  renderTeams();

  renderTable();

  renderFixtures();

  renderKnockout();

  renderChampionsResults();

  updateFixtureTitle();

  updateTableTitle();

  updateQualificationLegend();

  updateChampionsSettingsFromTeams();

  updateSeasonControlState();

  enforceFormatLock();
}


// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 13 — KNOCKOUT SAFETY FIXES
// =========================================================


// =========================================================
// SAFE CHECK FOR KNOCKOUT FINAL
// =========================================================

function hasKnockoutFinal() {

  return (
    Array.isArray(knockout.final) &&
    knockout.final.length > 0
  );
}


// =========================================================
// SAFE CHECK FOR THIRD-PLACE MATCH
// =========================================================

function hasThirdPlaceMatch() {

  return !!(
    knockout.thirdPlace &&
    typeof knockout.thirdPlace === "object"
  );
}


// =========================================================
// SAFE CHECK FOR SEMI-FINALS
// =========================================================

function hasSemiFinals() {
  const expected = knockout.directFinalist ? 1 : 2;
  return Array.isArray(knockout.semiFinals) &&
    knockout.semiFinals.length === expected;
}


// =========================================================
// REPLACE KNOCKOUT PROGRESSION
// =========================================================

async function runSafeKnockoutProgression() {

  if (
    season.format !==
    "champions"
  ) {
    return;
  }


  if (
    !knockout.drawLocked
  ) {
    return;
  }


  /*
   * R16 → QF
   */

  if (
    Array.isArray(
      knockout.roundOf16
    ) &&
    knockout.roundOf16.length > 0 &&
    (
      !Array.isArray(
        knockout.quarterFinals
      ) ||
      knockout.quarterFinals.length === 0
    )
  ) {

    if (
      areTiesComplete(
        knockout.roundOf16
      )
    ) {

      await createQuarterFinals();
    }
  }


  /*
   * QF → SF
   */

  if (
    Array.isArray(
      knockout.quarterFinals
    ) &&
    knockout.quarterFinals.length > 0 &&
    (
      !Array.isArray(
        knockout.semiFinals
      ) ||
      knockout.semiFinals.length === 0
    )
  ) {

    const qfVoids = (knockout.quarterFinals || []).filter(tie => tie.oneLegQuarterFinalVoid === true);
    if (qfVoids.length ? qfVoids.length === 1 : areTiesComplete(knockout.quarterFinals)) {
      await createSemiFinals();
    }
  }


  /*
   * SF → Final + Third Place
   */

  if (
    hasSemiFinals() &&
    !hasKnockoutFinal()
  ) {

    if (
      areTiesComplete(
        knockout.semiFinals
      )
    ) {

      await createFinalAndThirdPlace();
    }
  }


  season.phase =
    "knockout";


  await saveCompetition();


  renderKnockout();

  renderChampionsResults();
}


// =========================================================
// SAFE INITIAL STATE NORMALIZATION
// =========================================================

function normalizeKnockoutArrays() {

  if (
    !Array.isArray(
      knockout.roundOf16
    )
  ) {

    knockout.roundOf16 = [];
  }


  if (
    !Array.isArray(
      knockout.quarterFinals
    )
  ) {

    knockout.quarterFinals = [];
  }


  if (
    !Array.isArray(
      knockout.semiFinals
    )
  ) {

    knockout.semiFinals = [];
  }


  if (
    knockout.final !== null &&
    !Array.isArray(
      knockout.final
    )
  ) {

    knockout.final = [];
  }
}


// =========================================================
// NORMALIZATION IS RUN AFTER AUTHENTICATED DATA LOAD.
// =========================================================

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 14 — FINAL SEASON SAFETY + EDIT LOCK
// =========================================================


// =========================================================
// CHECK WHETHER THE SEASON IS COMPLETED
// =========================================================

function isSeasonCompleted() {

  return (
    season.phase === "completed" ||
    (
      season.format === "champions" &&
      isChampionsCompetitionComplete()
    )
  );
}


// =========================================================
// BLOCK CHANGES AFTER SEASON COMPLETION
// =========================================================

function canModifyCompetition() {

  if (isSeasonCompleted()) {

    alert(
      "This season is completed. " +
      "Start a new season before making further changes."
    );

    return false;
  }

  return true;
}


// =========================================================
// PROTECT FIXTURE RESULTS
// =========================================================

const originalSaveFixtureResultPart14 =
  saveFixtureResult;

saveFixtureResult = async function () {

  if (!canModifyCompetition()) {
    return;
  }

  return originalSaveFixtureResultPart14.apply(
    this,
    arguments
  );
};


// =========================================================
// PROTECT KNOCKOUT RESULTS
// =========================================================

const originalSaveKnockoutMatchResultPart14 =
  saveKnockoutMatchResult;

saveKnockoutMatchResult = async function () {

  if (!canModifyCompetition()) {
    return;
  }

  return originalSaveKnockoutMatchResultPart14.apply(
    this,
    arguments
  );
};


// =========================================================
// PROTECT MANUAL KNOCKOUT WINNER
// =========================================================

const originalSetKnockoutWinnerPart14 =
  setKnockoutWinner;

setKnockoutWinner = async function () {

  if (!canModifyCompetition()) {
    return;
  }

  return originalSetKnockoutWinnerPart14.apply(
    this,
    arguments
  );
};


// =========================================================
// UPDATE SEASON CONTROL MESSAGE
// =========================================================

function updateCompletedSeasonMessage() {

  if (!seasonControlMessage) {
    return;
  }

  if (isSeasonCompleted()) {

    seasonControlMessage.textContent =
      "Season completed. Clear the competition to start a new season.";

    seasonControlMessage.style.display = "block";

    return;
  }

  if (
    season.started &&
    season.formatLocked
  ) {

    seasonControlMessage.textContent =
      "Season is active. Format and team changes are locked.";

    seasonControlMessage.style.display = "block";

    return;
  }

  seasonControlMessage.textContent = "";

  seasonControlMessage.style.display = "none";
}


// =========================================================
// WRAP DASHBOARD REFRESH
// =========================================================

const originalRefreshAdminDashboardPart14 =
  refreshAdminDashboard;

refreshAdminDashboard = function () {

  originalRefreshAdminDashboardPart14();

  updateCompletedSeasonMessage();
};


// =========================================================
// COMPLETION MESSAGE IS UPDATED AFTER AUTHENTICATION.
// =========================================================

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 15 — CHAMPIONS SEASON COMPLETION LOCK
// =========================================================


// =========================================================
// LOCK CHAMPIONS CONTROLS AFTER COMPLETION
// =========================================================

function enforceChampionsCompletionLock() {

  if (
    season.format !== "champions" ||
    !isSeasonCompleted()
  ) {
    return;
  }


  if (drawKnockoutButton) {
    drawKnockoutButton.disabled = true;
  }


  if (generateFixturesButton) {
    generateFixturesButton.disabled = true;
  }


  if (startSeasonButton) {
    startSeasonButton.disabled = true;
  }


  if (reopenRegistrationButton) {
    reopenRegistrationButton.disabled = true;
  }


  if (matchesPerTeam) {
    matchesPerTeam.disabled = true;
  }


  if (knockoutLegFormat) {
    knockoutLegFormat.disabled = true;
  }


  if (competitionFormat) {
    competitionFormat.disabled = true;
  }


  if (seasonStart) {
    seasonStart.disabled = true;
  }


  if (seasonEnd) {
    seasonEnd.disabled = true;
  }


  if (legFormat) {
    legFormat.disabled = true;
  }
}


// =========================================================
// UPDATE COMPLETION LOCK AFTER DASHBOARD REFRESH
// =========================================================

const originalUpdateSeasonControlStatePart15 =
  updateSeasonControlState;

updateSeasonControlState = function () {

  originalUpdateSeasonControlStatePart15();

  enforceChampionsCompletionLock();
};


// =========================================================
// COMPLETION LOCK IS APPLIED AFTER AUTHENTICATED DATA LOAD.
// =========================================================

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 16 — FINAL ADMIN STATUS DISPLAY
// =========================================================

function renderFinalCompetitionStatus() {

  const statusElement =
    document.getElementById("knockoutDrawStatus");

  if (!statusElement) {
    return;
  }

  if (
    season.format !== "champions"
  ) {
    return;
  }

  if (
    !season.started
  ) {
    statusElement.textContent =
      "Champions League has not started.";

    return;
  }

  if (
    season.phase === "completed"
  ) {

    statusElement.textContent =
      "Champions League completed.";

    return;
  }

  if (
    knockout.drawLocked
  ) {

    statusElement.textContent =
      "Knockout draw locked. Results can now be entered.";

    return;
  }

  statusElement.textContent =
    "Knockout draw is ready when the league phase is complete.";
}


// =========================================================
// ADD STATUS TO DASHBOARD REFRESH
// =========================================================

const originalRefreshAdminDashboardPart16 =
  refreshAdminDashboard;

refreshAdminDashboard = function () {

  originalRefreshAdminDashboardPart16();

  renderFinalCompetitionStatus();
};


// =========================================================
// STATUS IS RENDERED AFTER AUTHENTICATION.
// =========================================================

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 17 — FINAL ADMIN VALIDATION
// =========================================================


// =========================================================
// CHECK REQUIRED CHAMPIONS DATA
// =========================================================

function validateChampionsDataIntegrity() {

  if (
    season.format !== "champions"
  ) {
    return true;
  }


  if (
    !Array.isArray(teams) ||
    teams.length < 9 ||
    teams.length > 40
  ) {
    return false;
  }


  const expectedQualification =
    getChampionsQualificationCount(
      teams.length
    );


  if (
    season.qualificationCount !==
    expectedQualification
  ) {
    return false;
  }


  if (
    knockout.qualificationCount !==
    expectedQualification
  ) {
    return false;
  }


  if (
    knockout.enabled !== true
  ) {
    return false;
  }


  return true;
}


// =========================================================
// SHOW DATA WARNING IF NEEDED
// =========================================================

function renderChampionsDataWarning() {

  const warning =
    document.getElementById(
      "championsQualificationInfo"
    );

  if (!warning) {
    return;
  }


  if (
    season.format !== "champions"
  ) {
    return;
  }


  if (
    validateChampionsDataIntegrity()
  ) {
    return;
  }


  warning.textContent =
    "Champions League settings need to be refreshed before starting the season.";

  warning.style.display =
    "block";
}


// =========================================================
// ADD VALIDATION TO DASHBOARD REFRESH
// =========================================================

const originalRefreshAdminDashboardPart17 =
  refreshAdminDashboard;

refreshAdminDashboard = function () {

  originalRefreshAdminDashboardPart17();

  renderChampionsDataWarning();
};


// =========================================================
// DATA WARNING IS RENDERED AFTER AUTHENTICATION.
// =========================================================

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 18 — ADMIN.JS FINAL INITIALIZATION
// =========================================================


// =========================================================
// LOAD COMPETITION DATA
// =========================================================

async function initializeAdminApplication() {

  try {

    await waitForFirebase();

    setupAuthentication();

  } catch (error) {

    console.error(
      "Admin initialization failed:",
      error
    );

    if (seasonControlMessage) {

      seasonControlMessage.textContent =
        "Unable to load competition data. Please refresh the page.";

      seasonControlMessage.style.display =
        "block";
    }
  }
}


// =========================================================
// START ADMIN APPLICATION
// =========================================================

initializeAdminApplication();

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 19 — ADMIN ERROR HANDLER
// =========================================================


// =========================================================
// GLOBAL FIREBASE ERROR HANDLER
// =========================================================

window.addEventListener(
  "unhandledrejection",
  function (event) {

    console.error(
      "Unhandled admin error:",
      event.reason
    );

  }
);


// =========================================================
// GLOBAL JAVASCRIPT ERROR HANDLER
// =========================================================

window.addEventListener(
  "error",
  function (event) {

    console.error(
      "Admin JavaScript error:",
      event.error || event.message
    );

  }
);


// =========================================================
// FIREBASE READY CHECK
// =========================================================

function verifyAdminFirebaseConnection() {

  if (
    !window.firebaseReady ||
    !window.db ||
    !window.auth
  ) {

    console.error(
      "Firebase is not ready."
    );

    return false;
  }

  return true;
}


// =========================================================
// DISPLAY CONNECTION STATUS
// =========================================================

function renderFirebaseStatus() {

  const status =
    document.getElementById(
      "seasonControlMessage"
    );

  if (!status) {
    return;
  }


  if (
    verifyAdminFirebaseConnection()
  ) {
    return;
  }


  status.textContent =
    "Firebase connection is not ready. Please refresh the page.";

  status.style.display =
    "block";
}


// =========================================================
// FIREBASE CONNECTION STATUS IS CHECKED DURING AUTHENTICATED STARTUP.
// =========================================================

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 20 — ADMIN DATA VALIDATION
// =========================================================

function validateAdminDataBeforeSave() {

  if (!Array.isArray(teams)) {
    teams = [];
  }

  if (!Array.isArray(fixtures)) {
    fixtures = [];
  }

  if (!Array.isArray(registrations)) {
    registrations = [];
  }

  if (!season || typeof season !== "object") {
    season = createDefaultSeason();
  }

  if (!knockout || typeof knockout !== "object") {
    knockout = createDefaultKnockout();
  }

  if (!champions || typeof champions !== "object") {
    champions = createDefaultChampions();
  }

  normalizeKnockoutArrays();

  return true;
}


// =========================================================
// VALIDATE BEFORE SAVING
// =========================================================

const originalSaveCompetitionPart20 =
  saveCompetition;

saveCompetition = async function () {

  validateAdminDataBeforeSave();

  return originalSaveCompetitionPart20.apply(
    this,
    arguments
  );
};


// =========================================================
// DATA VALIDATION IS RUN BEFORE SAVES AND AFTER AUTHENTICATED LOAD.
// =========================================================

// =========================================================
// DLS COMPETITION
// ADMIN.JS
// PART 21 — FINAL ADMIN.JS CHECK
// =========================================================

function runAdminFinalCheck() {

  const checks = {
    firebase:
      !!window.db &&
      !!window.auth,

    teams:
      Array.isArray(teams),

    fixtures:
      Array.isArray(fixtures),

    registrations:
      Array.isArray(registrations),

    season:
      !!season &&
      typeof season === "object",

    knockout:
      !!knockout &&
      typeof knockout === "object",

    champions:
      !!champions &&
      typeof champions === "object"
  };


  const failed =
    Object.keys(checks).filter(
      key => !checks[key]
    );


  if (failed.length > 0) {

    console.error(
      "DLS Admin validation failed:",
      failed
    );

    return false;
  }


  console.log(
    "DLS Admin validation passed."
  );

  return true;
}


// =========================================================
// FINAL ADMIN STARTUP
// =========================================================
// All data-dependent rendering is intentionally started only from
// setupAuthentication() after Firebase Auth has established the user.
// =========================================================