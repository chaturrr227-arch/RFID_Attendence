import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-database.js";


const firebaseConfig = {
  databaseURL: "https://attendanceapp-466a9-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Load registered users from Firebase on page load
onValue(ref(db, 'rfid/users'), (snapshot) => {
  const data = snapshot.val() || {};
  users = Object.entries(data).map(([uid, info]) => ({
    uid,
    name: info.name,
    sno: info.sno
  }));
  renderTable();
});

// Reset mode to attendance on page load
set(ref(db, 'rfid/mode'), 'attendance');
set(ref(db, 'rfid/pending_uid'), '');

let users = [];

function goHome() {
  window.location.href = "index.html";
}

// -------- RENDER TABLE --------
function renderTable() {
  const table = document.getElementById("userTable");
  table.innerHTML = "";
  users.forEach((user, index) => {
    table.innerHTML += `
      <tr>
        <td>${user.name}</td>
        <td>${user.sno}</td>
        <td>
          <button class="edit" onclick="editUser(${index})">✏️</button>
          <button class="delete" onclick="deleteUser(${index})">🗑️</button>
        </td>
      </tr>
    `;
  });
}

// -------- DELETE --------
function deleteUser(index) {
  if (!confirm("Delete this user?")) return;

  const uid = users[index].uid;
  set(ref(db, 'rfid/users/' + uid), null); // null deletes the node in Firebase
}

// -------- EDIT --------
function editUser(index) {
  let newName = prompt("Enter new name:", users[index].name);
  if (!newName) return;

  let newSno = prompt("Enter new Service No.:", users[index].sno);
  if (!newSno) return;

  newSno = newSno.trim().toUpperCase();

  const uid = users[index].uid;
  set(ref(db, 'rfid/users/' + uid), { name: newName.trim(), sno: newSno });
}



//------------------------------------------------------------------------------
//------------------------------------------------------------------------------


// -------- SCAN --------
let uidListener = null;

let scanning = false;

function toggleScan() {
  scanning = !scanning;
  const btn = document.getElementById('btn-scan');
  const radar = document.getElementById('radar');
  const dot = document.getElementById('dot');

  if (scanning) {
  const uidDisplay = document.getElementById('uid-display');
  uidDisplay.textContent = 'Waiting for card...';
  uidDisplay.className = 'waiting';

  btn.textContent = 'Stop Scanning';
  btn.classList.add('scanning');
  radar.classList.add('active');
  dot.classList.add('active');

  set(ref(db, 'rfid/mode'), 'register');
  set(ref(db, 'rfid/pending_uid'), '');

  if (uidListener) uidListener();
  uidListener = onValue(ref(db, 'rfid/pending_uid'), (snapshot) => {
    const uid = snapshot.val();
    if (uid) {
      const uidDisplay = document.getElementById('uid-display');
      uidDisplay.textContent = 'UID: ' + uid;
      uidDisplay.className = 'found';
      document.getElementById('name').disabled = false;
      document.getElementById('sno').disabled = false;
      document.getElementById('add-btn').disabled = false;
      document.getElementById('name').focus();
    }
  });
  }else {
    // Stop scanning
    btn.textContent = 'Start Scanning';
    btn.classList.remove('scanning');
    radar.classList.remove('active');
    dot.classList.remove('active');
    document.getElementById('uid-display').textContent = '';

    if (uidListener) { uidListener(); uidListener = null; }

    set(ref(db, 'rfid/mode'), 'attendance');
    set(ref(db, 'rfid/pending_uid'), '');

    document.getElementById('name').disabled = true;
    document.getElementById('sno').disabled = true;
    document.getElementById('add-btn').disabled = true;
    document.getElementById('name').value = '';
    document.getElementById('sno').value = '';
  }
}

//-----Add User--------------

function addUser() {
  const name = document.getElementById("name").value.trim();
  const sno = document.getElementById("sno").value.trim().toUpperCase();
  const uid = document.getElementById('uid-display').textContent.replace('UID: ', '');

  if (!name || !sno) { alert("Please enter both fields"); return; }
  if (!uid) { alert("No card scanned!"); return; }

  //If card is already registered

   const existingUser = users.find(u => u.uid === uid);
  if (existingUser) {
    alert("This card is already registered to " + existingUser.name + "!");
    return;
  }

  // Save to Firebase
  set(ref(db, 'rfid/users/' + uid), { name, sno });

  // Reset mode and clear pending UID
  set(ref(db, 'rfid/mode'), 'attendance');
  set(ref(db, 'rfid/pending_uid'), '');

  // Stop listener
  if (uidListener) { uidListener(); uidListener = null; }

  // Lock form
  document.getElementById('name').disabled = true;
  document.getElementById('sno').disabled = true;
  document.getElementById('add-btn').disabled = true;
  document.getElementById('uid-display').textContent = '';
  document.getElementById('name').value = '';
  document.getElementById('sno').value = '';

  users.push({ name, sno });
  renderTable();

  // ewset button state
  scanning = false;
  document.getElementById('btn-scan').textContent = 'Start Scanning';
  document.getElementById('btn-scan').classList.remove('scanning');
  document.getElementById('radar').classList.remove('active');
  document.getElementById('dot').classList.remove('active');
}


//-------------------------------------------------------------------------------

// make functions global so onclick works with modules
window.goHome = goHome;
window.addUser = addUser;
window.deleteUser = deleteUser;
window.editUser = editUser;
window.toggleScan = toggleScan;

lucide.createIcons();

