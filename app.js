// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyDmUU5RDEdIiL34Bnqa_tfxKnFb_7OT1Kc",
  authDomain: "priyanshu-638ae.firebaseapp.com",
  projectId: "priyanshu-638ae",
  storageBucket: "priyanshu-638ae.firebasestorage.app",
  messagingSenderId: "810261602850",
  appId: "1:810261602850:web:b4fdb13a87e16f00f5607b",
  measurementId: "G-Q4B37Y6LL5"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Admin Password Check
function checkAdminLogin() {
  const pass = document.getElementById("admin-password").value;
  if (pass === "gamingwar@2026") {
    document.getElementById("admin-login-section").style.display = "none";
    document.getElementById("admin-dashboard").style.display = "block";
    document.getElementById("btn-logout").style.display = "block";
    loadAdminTournaments();
    loadUsers();
    loadTransactions();
    loadSettings();
  } else {
    alert("Galat password! Sahi password daalein.");
  }
}

function adminLogout() {
  document.getElementById("admin-dashboard").style.display = "none";
  document.getElementById("admin-login-section").style.display = "block";
  document.getElementById("btn-logout").style.display = "none";
  document.getElementById("admin-password").value = "";
}

// Switch Tabs
function switchTab(tabName, btn) {
  document.querySelectorAll(".tab-content").forEach(el => el.style.display = "none");
  document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
  document.getElementById("tab-" + tabName).style.display = "block";
  btn.classList.add("active");
}

// ==========================================
// 1. TOURNAMENTS
// ==========================================
async function addTournament() {
  const title = document.getElementById("t-title").value.trim();
  const game = document.getElementById("t-game").value;
  const entryFee = Number(document.getElementById("t-entry").value) || 0;
  const prizePool = Number(document.getElementById("t-prize").value) || 0;
  const time = document.getElementById("t-time").value.trim();
  const slots = Number(document.getElementById("t-slots").value) || 100;

  if (!title || !time) {
    alert("Title aur Date & Time zaroor bharein!");
    return;
  }

  try {
    await db.collection("tournaments").add({
      title,
      game,
      entryFee,
      prizePool,
      fee: entryFee,
      prize: prizePool,
      time,
      slots,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    alert("Tournament Live ho gaya!");
    document.getElementById("t-title").value = "";
    document.getElementById("t-entry").value = "";
    document.getElementById("t-prize").value = "";
    document.getElementById("t-time").value = "";
    document.getElementById("t-slots").value = "";
  } catch (err) {
    alert("Error: " + err.message);
  }
}

function loadAdminTournaments() {
  const listEl = document.getElementById("admin-tournaments-list");
  db.collection("tournaments")
    .orderBy("createdAt", "desc")
    .onSnapshot((snapshot) => {
      if (snapshot.empty) {
        listEl.innerHTML = '<p class="muted">Abhi koi tournament nahi hai.</p>';
        return;
      }
      listEl.innerHTML = "";
      snapshot.forEach((doc) => {
        const t = doc.data();
        const fee = t.fee ?? t.entryFee ?? 0;
        const prize = t.prize ?? t.prizePool ?? 0;
        const div = document.createElement("div");
        div.className = "t-item";
        div.innerHTML = `
          <div>
            <h4>${t.title} (${t.game})</h4>
            <p>📅 ${t.time}</p>
            <p>💰 Entry: ₹${fee} • 🏆 Prize: ₹${prize} • 👥 ${t.slots} Slots</p>
          </div>
          <button class="btn-small" onclick="deleteTournament('${doc.id}')">Delete</button>
        `;
        listEl.appendChild(div);
      });
    });
}

async function deleteTournament(id) {
  if (confirm("Kya is tournament ko delete karna hai?")) {
    await db.collection("tournaments").doc(id).delete();
  }
}

// ==========================================
// 2. USERS & WALLET MANAGER
// ==========================================
function loadUsers() {
  const listEl = document.getElementById("admin-users-list");
  db.collection("users").onSnapshot((snapshot) => {
    if (snapshot.empty) {
      listEl.innerHTML = '<p class="muted">Abhi koi user registered nahi hai.</p>';
      return;
    }
    listEl.innerHTML = "";
    snapshot.forEach((doc) => {
      const u = doc.data();
      const bal = u.balance || 0;
      const div = document.createElement("div");
      div.className = "t-item";
      div.innerHTML = `
        <div>
          <h4>${u.name || "Player"}</h4>
          <p>${u.email || ""}</p>
          <p>💰 Wallet: <strong style="color:#4ade80;">₹${bal}</strong></p>
        </div>
        <div class="actions">
          <button class="btn-green" onclick="updateBalance('${doc.id}', ${bal}, 1)">+₹</button>
          <button class="btn-small" onclick="updateBalance('${doc.id}', ${bal}, -1)">-₹</button>
        </div>
      `;
      listEl.appendChild(div);
    });
  }, (err) => {
    listEl.innerHTML = `<p class="muted">Users load error: ${err.message}</p>`;
  });
}

async function updateBalance(uid, currentBal, multiplier) {
  const action = multiplier > 0 ? "Add" : "Cut";
  const input = prompt(`Kitne ₹ ${action} karne hain?`);
  const amount = parseInt(input);
  if (isNaN(amount) || amount <= 0) return;

  const change = amount * multiplier;
  try {
    await db.collection("users").doc(uid).update({
      balance: firebase.firestore.FieldValue.increment(change)
    });
    await db.collection("transactions").add({
      userId: uid,
      type: multiplier > 0 ? "credit" : "debit",
      amount: amount,
      note: `Admin ${action} Balance`,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    alert(`₹${amount} ${action} ho gaye!`);
  } catch (err) {
    alert("Error: " + err.message);
  }
}

// ==========================================
// 3. RECENT TRANSACTIONS
// ==========================================
function loadTransactions() {
  const listEl = document.getElementById("admin-transactions-list");
  db.collection("transactions")
    .orderBy("createdAt", "desc")
    .limit(20)
    .onSnapshot((snapshot) => {
      if (snapshot.empty) {
        listEl.innerHTML = '<p class="muted">Abhi koi transaction nahi hai.</p>';
        return;
      }
      listEl.innerHTML = "";
      snapshot.forEach((doc) => {
        const tx = doc.data();
        const color = tx.type === "credit" ? "#4ade80" : "#f87171";
        const sign = tx.type === "credit" ? "+" : "-";
        const div = document.createElement("div");
        div.className = "t-item";
        div.innerHTML = `
          <div>
            <h4>${tx.note || "Transaction"}</h4>
            <p>User ID: ${tx.userId}</p>
          </div>
          <strong style="color:${color};">${sign}₹${tx.amount}</strong>
        `;
        listEl.appendChild(div);
      });
    }, () => {});
}

// ==========================================
// 4. SETTINGS (LOGO, BANNER, LOGIN BACKGROUND)
// ==========================================
function loadSettings() {
  db.collection("settings").doc("app_config").get().then((doc) => {
    if (doc.exists) {
      const data = doc.data();
      if (data.logoUrl) {
        document.getElementById("logo-url").value = data.logoUrl;
        const lp = document.getElementById("logo-preview");
        lp.src = data.logoUrl;
        lp.style.display = "block";
      }
      if (data.bannerUrl) {
        document.getElementById("banner-url").value = data.bannerUrl;
        const bp = document.getElementById("banner-preview");
        bp.src = data.bannerUrl;
        bp.style.display = "block";
      }
      if (data.loginBgUrl) {
        document.getElementById("login-bg-url").value = data.loginBgUrl;
        const bgp = document.getElementById("login-bg-preview");
        bgp.src = data.loginBgUrl;
        bgp.style.display = "block";
      }
    }
  }).catch(() => {});
}

function previewImage(input, urlInputId, previewImgId) {
  const file = input.files[0];
  if (!file) return;

  if (file.size > 600 * 1024) {
    alert("Kripya 600KB se chhoti image chunein (ya image ka URL paste karein).");
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const base64Data = e.target.result;
    document.getElementById(urlInputId).value = base64Data;
    const img = document.getElementById(previewImgId);
    img.src = base64Data;
    img.style.display = "block";
  };
  reader.readAsDataURL(file);
}

async function saveSetting(fieldKey, inputId, labelName) {
  const value = document.getElementById(inputId).value.trim();
  if (!value) {
    alert(`Pehle ${labelName} chunein ya URL paste karein!`);
    return;
  }

  try {
    await db.collection("settings").doc("app_config").set({
      [fieldKey]: value
    }, { merge: true });
    alert(`${labelName} save ho gaya! ✅`);
  } catch (err) {
    alert("Error: " + err.message);
  }
}
