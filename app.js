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
const auth = firebase.auth();

// Admin Email
const ADMIN_EMAIL = "priyanshuyadav969541@gmail.com";

// Auto check: Agar Admin pehle se logged in hai toh dashboard khol do
auth.onAuthStateChanged((user) => {
  if (user && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    document.getElementById("admin-login-section").style.display = "none";
    document.getElementById("admin-dashboard").style.display = "block";
    document.getElementById("btn-logout").style.display = "block";
    loadAdminTournaments();
    loadUsers();
    loadTransactions();
    loadSettings();
    loadAdminGames();

    // Deposit & Withdrawal Requests Load karein
    if (typeof loadAdminDeposits === "function") loadAdminDeposits("pending");
    if (typeof loadAdminWithdrawals === "function") loadAdminWithdrawals("pending");

    // Live Pending Count Badges
    db.collection("deposits").where("status", "==", "pending")
      .onSnapshot((snap) => {
        const el = document.getElementById("pendingDepositCount");
        if (el) el.textContent = snap.size;
      }, () => {});

    db.collection("withdrawals").where("status", "==", "pending")
      .onSnapshot((snap) => {
        const el = document.getElementById("pendingWithdrawCount");
        if (el) el.textContent = snap.size;
      }, () => {});
  } else {
    document.getElementById("admin-dashboard").style.display = "none";
    document.getElementById("admin-login-section").style.display = "block";
    document.getElementById("btn-logout").style.display = "none";
  }
});

// Firebase Admin Email + Password Login
function checkAdminLogin() {
  const emailEl = document.getElementById("admin-email");
  const email = emailEl ? emailEl.value.trim() : ADMIN_EMAIL;
  const pass = document.getElementById("admin-password").value.trim();

  if (!email || !pass) {
    alert("Email aur Password dono daalein!");
    return;
  }

  auth.signInWithEmailAndPassword(email, pass)
    .then((cred) => {
      if (cred.user.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        alert("Access Denied: Yeh Admin account nahi hai!");
        auth.signOut();
      }
    })
    .catch((err) => {
      alert("Login Error: " + err.message);
    });
}

function adminLogout() {
  auth.signOut().then(() => {
    document.getElementById("admin-password").value = "";
    const emailEl = document.getElementById("admin-email");
    if (emailEl) emailEl.value = "";
  });
}

function switchTab(tabName, btn) {
  document.querySelectorAll(".tab-content").forEach(el => el.style.display = "none");
  document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
  const target = document.getElementById("tab-" + tabName);
  if (target) target.style.display = "block";
  if (btn) btn.classList.add("active");
}

// ==========================================
// 1. TOURNAMENTS (PER KILL, ROOM ID/PASS, JOINED COUNT, END & RESULTS)
// ==========================================
async function addTournament() {
  const title = document.getElementById("t-title").value.trim();
  const game = document.getElementById("t-game").value;
  const entryFee = Number(document.getElementById("t-entry").value) || 0;
  const prizePool = Number(document.getElementById("t-prize").value) || 0;
  const perKill = Number(document.getElementById("t-per-kill").value) || 0;
  const time = document.getElementById("t-time").value.trim();
  const slots = Number(document.getElementById("t-slots").value) || 100;
  const roomId = document.getElementById("t-room-id").value.trim();
  const roomPassword = document.getElementById("t-room-pass").value.trim();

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
      perKill,
      fee: entryFee,
      prize: prizePool,
      time,
      slots,
      joinedCount: 0,
      status: "upcoming",
      roomId,
      roomPassword,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    alert("Tournament Live ho gaya!");
    document.getElementById("t-title").value = "";
    document.getElementById("t-entry").value = "";
    document.getElementById("t-prize").value = "";
    document.getElementById("t-per-kill").value = "";
    document.getElementById("t-time").value = "";
    document.getElementById("t-slots").value = "";
    document.getElementById("t-room-id").value = "";
    document.getElementById("t-room-pass").value = "";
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
        const perKill = t.perKill ?? 0;
        const joinedCount = t.joinedCount || 0;
        const status = t.status || "upcoming";
        const div = document.createElement("div");
        div.className = "t-item";
        div.style.flexDirection = "column";
        div.style.alignItems = "flex-start";
        div.innerHTML = `
          <div>
            <h4>${t.title} (${t.game}) ${status === "ended" ? '<span style="color:#f87171;">[ENDED]</span>' : ''}</h4>
            <p>📅 ${t.time}</p>
            <p>💰 Entry: ₹${fee} • 🏆 Prize: ₹${prize} • 🔫 Kill: ₹${perKill} • 👥 <strong style="color:#4ade80;">${joinedCount}/${t.slots} Joined</strong></p>
            <p>🔑 Room: <strong>${t.roomId || "Not set"}</strong> • Pass: <strong>${t.roomPassword || "Not set"}</strong></p>
          </div>
          <div class="actions" style="margin-top:8px; flex-wrap:wrap; gap:6px;">
            <button class="btn-green" onclick="updateRoomDetails('${doc.id}', '${t.roomId || ""}', '${t.roomPassword || ""}')">Room ID/Pass</button>
            <button class="btn-green" style="background:#7e22ce;" onclick="viewJoinedPlayers('${doc.id}')">Players (${joinedCount}) 👥</button>
            <button class="btn-green" style="background:#ca8a04;" onclick="endTournament('${doc.id}', '${status}')">${status === "ended" ? "Re-Open" : "End Match"}</button>
            <button class="btn-green" style="background:#0284c7;" onclick="setMatchResults('${doc.id}', ${perKill})">Results 🏆</button>
            <button class="btn-small" onclick="deleteTournament('${doc.id}')">Delete</button>
          </div>
        `;
        listEl.appendChild(div);
      });
    });
}

async function updateRoomDetails(id, oldId, oldPass) {
  const newId = prompt("Room ID daalein:", oldId);
  if (newId === null) return;
  const newPass = prompt("Room Password daalein:", oldPass);
  if (newPass === null) return;

  try {
    await db.collection("tournaments").doc(id).update({
      roomId: newId.trim(),
      roomPassword: newPass.trim()
    });
    alert("Room ID & Password update ho gaye! ✅");
  } catch (err) {
    alert("Error: " + err.message);
  }
}

async function viewJoinedPlayers(tournamentId) {
  try {
    const snap = await db.collection("registrations")
      .where("tournamentId", "==", tournamentId)
      .get();

    if (snap.empty) {
      alert("Abhi is match mein kisi player ne join nahi kiya hai.");
      return;
    }

    let text = "👥 Joined Players (" + snap.size + "):\n\n";
    let i = 1;
    snap.forEach((doc) => {
      const r = doc.data();
      text += i + ". " + (r.gameName || "No Name") +
              " | ID: " + (r.gameId || "N/A") +
              " | Lvl: " + (r.idLevel || "-") +
              " (" + (r.email || "") + ")\n";
      i++;
    });
    alert(text);
  } catch (err) {
    alert("Error: " + err.message);
  }
}


async function endTournament(id, currentStatus) {
  const newStatus = currentStatus === "ended" ? "upcoming" : "ended";
  if (!confirm("Kya is match ka status '" + newStatus.toUpperCase() + "' karna hai?")) return;

  try {
    await db.collection("tournaments").doc(id).update({ status: newStatus });
    alert("Match status update ho gaya: " + newStatus.toUpperCase() + " ✅");
  } catch (err) {
    alert("Error: " + err.message);
  }
}

async function setMatchResults(tournamentId, perKill) {
  try {
    const snap = await db.collection("registrations")
      .where("tournamentId", "==", tournamentId)
      .get();

    if (snap.empty) {
      alert("Is match mein koi player joined nahi hai.");
      return;
    }

    let creditedCount = 0;

    for (const doc of snap.docs) {
      const r = doc.data();
      const playerLabel = (r.gameName || r.gameId || r.email || "Player");
      const alreadyCredited = r.credited === true;

      const killInput = prompt(
        `${playerLabel} (ID: ${r.gameId || "N/A"}) ke kitne KILLS hue?` +
        (alreadyCredited ? "\n[Note: Winning pehle hi credit ho chuki hai!]" : "") +
        "\n(Cancel to skip)",
        r.kills || 0
      );
      if (killInput === null) continue;
      const kills = parseInt(killInput, 10) || 0;

      const defaultWin = kills * (perKill || 0);
      const winInput = prompt(
        `${playerLabel} ki Total Winning (₹) daalein:`,
        r.winnings || defaultWin
      );
      if (winInput === null) continue;
      const winnings = parseInt(winInput, 10) || 0;

      const regRef = db.collection("registrations").doc(doc.id);

      // Agar pehle credit nahi hua hai aur winnings > 0 hai, toh Auto Credit karein
      if (!alreadyCredited && winnings > 0 && r.userId) {
        const userRef = db.collection("users").doc(r.userId);

        await db.runTransaction(async (transaction) => {
          const userDoc = await transaction.get(userRef);
          const currentBal = userDoc.exists ? Number(userDoc.data().balance || 0) : 0;

          transaction.set(userRef, { balance: currentBal + winnings }, { merge: true });
          transaction.update(regRef, {
            kills: kills,
            winnings: winnings,
            credited: true,
            creditedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        });

        // Transaction history mein add karein
        await db.collection("transactions").add({
          userId: r.userId,
          type: "credit",
          amount: winnings,
          note: `Match Winning: ${r.title || "Tournament"} (${kills} Kills)`,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        creditedCount++;
      } else {
        // Sirf kills & winnings update karein (double credit se bachne ke liye)
        await regRef.update({
          kills: kills,
          winnings: winnings
        });
      }
    }

    alert(`Match Results save ho gaye! 🏆\n${creditedCount} player(s) ke wallet mein winning automatically credit ho gayi.`);
  } catch (err) {
    alert("Error: " + err.message);
  }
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
// 4. SETTINGS (LOGO, BANNER, BG, 4 GAME CARDS)
// ==========================================
function loadSettings() {
  db.collection("settings").doc("app_config").get().then((doc) => {
    if (doc.exists) {
      const data = doc.data();
      const map = [
        { key: "logoUrl", input: "logo-url", preview: "logo-preview" },
        { key: "bannerUrl", input: "banner-url", preview: "banner-preview" },
        { key: "loginBgUrl", input: "login-bg-url", preview: "login-bg-preview" },
        { key: "bgmiCardUrl", input: "card-bgmi-url", preview: "card-bgmi-preview" },
        { key: "ffCardUrl", input: "card-ff-url", preview: "card-ff-preview" },
        { key: "mcCardUrl", input: "card-mc-url", preview: "card-mc-preview" },
        { key: "cocCardUrl", input: "card-coc-url", preview: "card-coc-preview" }
      ];
      map.forEach((item) => {
        if (data[item.key]) {
          const inp = document.getElementById(item.input);
          const img = document.getElementById(item.preview);
          if (inp) inp.value = data[item.key];
          if (img) {
            img.src = data[item.key];
            img.style.display = "block";
          }
        }
      });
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

// ==========================================
// 5. DYNAMIC GAMES MANAGER (ADD / DELETE)
// ==========================================
async function addNewGame() {
  const name = document.getElementById("new-game-name").value.trim();
  const imageUrl = document.getElementById("new-game-url").value.trim();

  if (!name) {
    alert("Game ka naam daalna zaroori hai!");
    return;
  }

  try {
    await db.collection("games").add({
      name,
      imageUrl: imageUrl || "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    alert(name + " add ho gaya! ✅");
    document.getElementById("new-game-name").value = "";
    document.getElementById("new-game-url").value = "";
    document.getElementById("new-game-preview").style.display = "none";
  } catch (err) {
    alert("Error: " + err.message);
  }
}

function loadAdminGames() {
  const listEl = document.getElementById("admin-games-list");
  const selectEl = document.getElementById("t-game");

  db.collection("games").orderBy("createdAt", "asc").onSnapshot((snapshot) => {
    if (listEl) listEl.innerHTML = "";

    if (selectEl) {
      selectEl.innerHTML = `
        <option value="BGMI">BGMI</option>
        <option value="Free Fire">Free Fire</option>
        <option value="Minecraft">Minecraft</option>
        <option value="Clash of Clans">Clash of Clans</option>
      `;
    }

    if (snapshot.empty) {
      if (listEl) listEl.innerHTML = '<p class="muted">Abhi koi extra game add nahi hua hai.</p>';
      return;
    }

    snapshot.forEach((doc) => {
      const g = doc.data();

      if (selectEl) {
        const opt = document.createElement("option");
        opt.value = g.name;
        opt.textContent = g.name;
        selectEl.appendChild(opt);
      }

      if (listEl) {
        const div = document.createElement("div");
        div.className = "t-item";
        div.innerHTML = `
          <div style="display:flex; align-items:center; gap:10px;">
            ${g.imageUrl ? `<img src="${g.imageUrl}" style="width:40px; height:40px; border-radius:8px; object-fit:cover;">` : ""}
            <h4>${g.name}</h4>
          </div>
          <button class="btn-small" onclick="deleteGame('${doc.id}')">Delete</button>
        `;
        listEl.appendChild(div);
      }
    });
  });
}

async function deleteGame(id) {
  if (confirm("Kya is game ko delete karna hai?")) {
    await db.collection("games").doc(id).delete();
  }
}
