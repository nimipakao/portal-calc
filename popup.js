const $ = (id) => document.getElementById(id);
function setResult(el, main, sub) {
  el.textContent = "";
  el.append(document.createTextNode(main));
  const small = document.createElement("small");
  small.textContent = sub;
  el.append(small);
}
const num = (id) => {
  const v = $(id).value.trim();
  return v === "" ? null : Number(v);
};

/* ---------- Tabs ---------- */
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab, .panel").forEach((el) => el.classList.remove("active"));
    btn.classList.add("active");
    $(btn.dataset.tab).classList.add("active");
  });
});

/* ---------- Convert ---------- */
function convert() {
  const x = num("cx"), y = num("cy"), z = num("cz");
  const dir = document.querySelector('input[name="dir"]:checked').value;
  if (x === null || z === null) {
    $("convResult").textContent = "Enter coordinates to convert.";
    return;
  }
  const f = dir === "o2n" ? 1 / 8 : 8;
  const nx = Math.floor(x * f), nz = Math.floor(z * f);
  const ny = y === null ? "~" : y;
  const target = dir === "o2n" ? "Nether" : "Overworld";
  setResult($("convResult"), `${nx}, ${ny}, ${nz}`, `${target} coordinates · click to copy`);
  $("convResult").dataset.copy = `${nx} ${ny} ${nz}`;
}
["cx", "cy", "cz"].forEach((id) => $(id).addEventListener("input", convert));
document.querySelectorAll('input[name="dir"]').forEach((r) => r.addEventListener("change", convert));

/* ---------- Distance ---------- */
function distance() {
  const a = ["ax", "ay", "az"].map(num), b = ["bx", "by", "bz"].map(num);
  if (a[0] === null || a[2] === null || b[0] === null || b[2] === null) {
    $("distResult").textContent = "Enter two points.";
    return;
  }
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const dy = a[1] !== null && b[1] !== null ? b[1] - a[1] : 0;
  const flat = Math.sqrt(dx * dx + dz * dz);
  const full = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const nether = flat / 8;
  setResult($("distResult"), `${Math.round(full)} blocks`,
    `Horizontal: ${Math.round(flat)} · Via Nether: ~${Math.round(nether)} blocks`);
  $("distResult").dataset.copy = `${Math.round(full)} blocks`;
}
["ax", "ay", "az", "bx", "by", "bz"].forEach((id) => $(id).addEventListener("input", distance));

/* ---------- Copy result ---------- */
document.querySelectorAll(".result").forEach((el) => {
  el.addEventListener("click", async () => {
    if (!el.dataset.copy) return;
    try {
      await navigator.clipboard.writeText(el.dataset.copy);
      const small = el.querySelector("small");
      if (small) {
        const old = small.textContent;
        small.textContent = "Copied!";
        setTimeout(() => (small.textContent = old), 1000);
      }
    } catch (e) { /* clipboard not available */ }
  });
});

/* ---------- Waypoints ---------- */
const store = (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) || null;

function loadWaypoints(cb) {
  if (store) store.get({ waypoints: [] }, (r) => cb(r.waypoints));
  else {
    try { cb(JSON.parse(localStorage.getItem("waypoints") || "[]")); } catch (e) { cb([]); }
  }
}
function saveWaypoints(list, cb) {
  if (store) store.set({ waypoints: list }, cb);
  else {
    try { localStorage.setItem("waypoints", JSON.stringify(list)); } catch (e) {}
    cb && cb();
  }
}
function renderWaypoints() {
  loadWaypoints((list) => {
    const ul = $("wpList");
    ul.textContent = "";
    if (!list.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "No waypoints saved yet.";
      ul.append(li);
      return;
    }
    list.forEach((wp, i) => {
      const li = document.createElement("li");
      li.className = wp.dim;
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = wp.name;
      const c = document.createElement("div");
      c.className = "c";
      c.textContent = `${wp.dim}: ${wp.x}, ${wp.y}, ${wp.z}`;
      info.append(name, c);
      const del = document.createElement("button");
      del.title = "Delete";
      del.textContent = "✕";
      del.addEventListener("click", () => {
        list.splice(i, 1);
        saveWaypoints(list, renderWaypoints);
      });
      li.append(info, del);
      ul.append(li);
    });
  });
}
$("wpAdd").addEventListener("click", () => {
  const name = $("wpName").value.trim() || "Waypoint";
  const x = num("wx"), y = num("wy"), z = num("wz");
  if (x === null || z === null) { $("wx").focus(); return; }
  loadWaypoints((list) => {
    list.unshift({ name, dim: $("wpDim").value, x, y: y === null ? "~" : y, z });
    saveWaypoints(list.slice(0, 50), () => {
      ["wpName", "wx", "wy", "wz"].forEach((id) => ($(id).value = ""));
      renderWaypoints();
    });
  });
});
renderWaypoints();
