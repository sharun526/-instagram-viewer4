const BACKEND_BASE = window.BACKEND_BASE || "https://instagram-id-views.onrender.com";
const ADMIN_USER = "sharun";
const ADMIN_PASSWORD = "adminlgsharun123";

const $ = id => document.getElementById(id);

async function fetchIds() {
  const list = $("currentList");
  list.innerHTML = "<li>Loading…</li>";
  try {
    const res = await fetch(`${BACKEND_BASE}/api/ids`);
    const data = await res.json();
    list.innerHTML = "";
    if(!Array.isArray(data) || data.length===0){
      list.innerHTML = "<li>No IDs yet. Add one via Admin Panel.</li>";
      return;
    }
    data.forEach(item => {
      const li = document.createElement("li");
      li.className = "card";
      const pic = item.profilePicUrl || "https://i.imgur.com/OV3D9aq.png";
      li.innerHTML = `<a href="https://instagram.com/${item.username}" target="_blank" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit">
        <img src="${pic}" class="dp" alt="${item.username}">
        <div class="meta"><div class="username">@${item.username}</div><div class="muted">${item.addedAt||''}</div></div>
      </a>`;
      list.appendChild(li);
    });
  } catch (err) {
    list.innerHTML = "<li style='color:red'>Backend error or offline.</li>";
  }
}

function showAdmin() {
  const panel = $("adminPanel");
  panel.style.display = "block";
  $("newId").focus();
}

document.addEventListener("DOMContentLoaded", ()=>{
  $("openAdmin").addEventListener("click", ()=>{
    const user = prompt("Admin Username:");
    if(user !== ADMIN_USER) return alert("Access Denied");
    const pass = prompt("Admin Password:");
    if(pass !== ADMIN_PASSWORD) return alert("Access Denied");
    showAdmin();
  });

  $("addForm").addEventListener("submit", async (e)=>{
    e.preventDefault();
    const username = $("newId").value.trim();
    if(!username) return alert("Enter a username");
    const auth = 'Basic ' + btoa(`${ADMIN_USER}:${ADMIN_PASSWORD}`);
    try {
      const res = await fetch(`${BACKEND_BASE}/api/ids`, {
        method: 'POST',
        headers: {'Content-Type':'application/json','Authorization': auth},
        body: JSON.stringify({ username })
      });
      const body = await res.json();
      if(body?.error) return alert(body.error);
      $("newId").value = '';
      fetchIds();
    } catch (err) {
      alert('Add failed');
    }
  });

  fetchIds();
});