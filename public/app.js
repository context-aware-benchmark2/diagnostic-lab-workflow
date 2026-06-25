function getToken() {
  return localStorage.getItem("labToken");
}

function getTechnician() {
  const raw = localStorage.getItem("labTechnician");
  return raw ? JSON.parse(raw) : null;
}

function requireSession() {
  if (!getToken()) {
    window.location.href = "/login.html";
  }
}

function logout() {
  localStorage.removeItem("labToken");
  localStorage.removeItem("labTechnician");
  window.location.href = "/login.html";
}

function authHeaders(extra) {
  return Object.assign(
    { Authorization: "Bearer " + (getToken() || "") },
    extra || {}
  );
}

async function apiGet(url) {
  const res = await fetch(url, { headers: authHeaders() });
  if (res.status === 401) {
    logout();
    return null;
  }
  return res.json();
}

async function apiPost(url, body, authed) {
  const headers = { "Content-Type": "application/json" };
  if (authed) Object.assign(headers, authHeaders());
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body || {}),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

function renderNav(active) {
  const tech = getTechnician();
  const links = [
    ["dashboard.html", "Worklist"],
    ["reports.html", "Manifest"],
    ["admin.html", "Lab Admin"],
    ["settings.html", "Settings"],
    ["diagnostics.html", "Diagnostics"],
  ];
  const nav = links
    .map(
      ([href, label]) =>
        `<a href="/${href}" class="${active === href ? "active" : ""}">${label}</a>`
    )
    .join("");
  document.getElementById("nav").innerHTML = nav;
  if (tech) {
    document.getElementById("who").textContent = tech.full_name + " · " + tech.role;
  }
}
