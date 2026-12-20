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

// Add New Tournament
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
      fee: entryFee,    // User app ke liye
      prize: prizePool, // User app ke liye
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

// Live Load & Delete Tournaments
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
        const div = document.createElement("div");
        div.className = "t-item";
        div.innerHTML = `
          <div>
            <h4>${t.title} (${t.game})</h4>
            <p>📅 ${t.time}</p>
            <p>💰 Entry: ₹${t.entryFee} • 🏆 Prize: ₹${t.prizePool} • 👥 ${t.slots} Slots</p>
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
