async function api(url, body, method) {
  method = method || (body === undefined ? 'GET' : 'POST');
  try {
    const r = await fetch(url, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return await r.json();
  } catch (e) { return { error: 'Cannot reach the server. Start it with: npm start' }; }
}
(function () {
  const menu = document.querySelector('.menu'), burger = document.querySelector('.burger');
  if (burger && menu) burger.onclick = () => menu.classList.toggle('open');
  document.querySelectorAll('.dropdown > a').forEach(a => a.onclick = e => {
    if (innerWidth <= 900) { e.preventDefault(); a.parentElement.classList.toggle('open'); }
  });
  document.querySelectorAll('.search form').forEach(f => f.onsubmit = e => {
    e.preventDefault();
    const v = f.querySelector('input').value.trim();
    if (v) location.href = 'rent.html?q=' + encodeURIComponent(v);
  });
  api('/api/me').then(me => {
    const a = document.getElementById('authButtons'), p = document.getElementById('profileMenu');
    if (!a || !p) return;
    const on = !!(me && me.usid);
    a.hidden = on; p.hidden = !on;
    if (on) document.getElementById('profileName').textContent = me.fullname.split(' ')[0] + ' \u25be';
  });
  const lo = document.getElementById('logoutBtn');
  if (lo) lo.onclick = async e => { e.preventDefault(); await api('/api/logout', {}); location.reload(); };
})();
