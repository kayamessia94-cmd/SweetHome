require('dotenv').config();
const express = require('express'), sql = require('mssql'), bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'), cookies = require('cookie-parser'), path = require('path');

const app = express();
app.use(express.json(), cookies());
const SECRET = process.env.JWT_SECRET || 'change-me';
const pool = sql.connect({
  server: process.env.DB_SERVER || 'localhost', database: 'sweethome',
  port: 33664,
  user: process.env.DB_USER, password: process.env.DB_PASS,
  options: { trustServerCertificate: true, encrypt: false }
});

async function q(text, params = {}) {
  const r = (await pool).request();
  for (const k in params) r.input(k, params[k]);
  return (await r.query(text)).recordset;
}
const wrap = fn => (req, res) => fn(req, res).catch(e => { console.error(e); res.status(500).json({ error: 'Server error. Try again.' }); });
const sign = (res, u) => res.cookie('token', jwt.sign({ usid: u.usid }, SECRET, { expiresIn: '7d' }),
  { httpOnly: true, sameSite: 'lax', maxAge: 7 * 864e5 });
const current = async req => {
  try { const { usid } = jwt.verify(req.cookies.token, SECRET);
        return (await q('SELECT usid, fullname, email, role FROM users WHERE usid=@id', { id: usid }))[0] || null;
  } catch { return null; }
};

app.post('/api/signup', wrap(async (req, res) => {
  const { fullname = '', email = '', password = '' } = req.body;
  if (!fullname.trim() || !/^\S+@\S+\.\S+$/.test(email)) return res.json({ error: 'Enter your name and a valid email.' });
  if (password.length < 6) return res.json({ error: 'Use a password of at least 6 characters.' });
  const mail = email.trim().toLowerCase();
  if ((await q('SELECT 1 x FROM users WHERE email=@e', { e: mail })).length) return res.json({ error: 'This email already has an account. Try logging in.' });
  const hash = await bcrypt.hash(password, 10);
  const [u] = await q(`INSERT INTO users(fullname,email,passwords) OUTPUT INSERTED.usid VALUES(@n,@e,@p)`, { n: fullname.trim(), e: mail, p: hash });
  sign(res, u); res.json({ ok: true });
}));

app.post('/api/login', wrap(async (req, res) => {
  const [u] = await q('SELECT usid, passwords FROM users WHERE email=@e', { e: String(req.body.email || '').trim().toLowerCase() });
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.passwords))) return res.json({ error: 'Wrong email or password.' });
  sign(res, u); res.json({ ok: true });
}));

app.post('/api/logout', (req, res) => res.clearCookie('token').json({ ok: true }));
app.get('/api/me', wrap(async (req, res) => res.json(await current(req))));
app.put('/api/me', wrap(async (req, res) => {
  const me = await current(req);
  if (!me) return res.status(401).json({ error: 'Please log in.' });
  const name = String(req.body.fullname || '').trim();
  if (!name) return res.json({ error: 'Name cannot be empty.' });
  await q('UPDATE users SET fullname=@n WHERE usid=@id', { n: name, id: me.usid });
  res.json({ ok: true });
}));

app.get('/api/houses', wrap(async (req, res) => res.json(await q(`
  SELECT h.hid, ISNULL(h.title,h.adress) name, ISNULL(h.area,h.adress) area, ISNULL(h.type,'House') type,
         ISNULL(h.rooms,1) beds, ISNULL(h.baths,1) baths, h.price,
         ISNULL((SELECT TOP 1 imagepath FROM images i WHERE i.hid=h.hid ORDER BY himg),'Image/pexels-eberhardgross-1612351.jpg') img
  FROM houses h WHERE h.offer=@o AND h.stock>0 ORDER BY h.hid DESC`,
  { o: req.query.offer === 'sale' ? 'sale' : 'rent' }))));

app.use(express.static(path.join(__dirname, 'public')));
app.listen(process.env.PORT || 3001, () => console.log('Sweet Home on http://localhost:' + (process.env.PORT || 3000)));
