const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const DATA_FILE = path.join(__dirname, 'data.json');
const ADMIN_USER = process.env.ADMIN_USER || 'sharun';
const ADMIN_PASS = process.env.ADMIN_PASS || 'adminlgsharun123';
const PORT = process.env.PORT || 3000;

// simple in-memory cache for profile pics
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ ids: [] }, null, 2));
}

function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}
function writeData(d) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));
}

async function fetchInstagramProfilePic(username) {
  username = String(username).trim();
  if (!username) return null;

  const cached = cache.get(username);
  if (cached && (Date.now() - cached.ts) < CACHE_TTL_MS) {
    return cached.url;
  }

  try {
    const url = `https://www.instagram.com/${encodeURIComponent(username)}/`;
    const resp = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      timeout: 10000
    });
    const html = resp.data;
    const $ = cheerio.load(html);
    const og = $('meta[property="og:image"]').attr('content') || null;
    cache.set(username, { url: og, ts: Date.now() });
    return og;
  } catch (err) {
    console.warn('fetchInstagramProfilePic error for', username, err.message || err);
    cache.set(username, { url: null, ts: Date.now() });
    return null;
  }
}

// PUBLIC: list IDs with live profilePicUrl (no storage of images)
app.get('/api/ids', async (req, res) => {
  try {
    const data = readData();
    const ids = data.ids || [];
    // fetch profile pics in parallel with concurrency limit
    const results = await Promise.all(ids.map(async (entry) => {
      const username = (entry.username || '').trim();
      const pic = await fetchInstagramProfilePic(username).catch(()=>null);
      return {
        username,
        addedAt: entry.addedAt || null,
        profilePicUrl: pic
      };
    }));
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ADMIN: add ID (Basic Auth)
function basicAuth(req, res, next) {
  const auth = req.headers.authorization;
  if(!auth || !auth.startsWith('Basic ')) {
    res.set('WWW-Authenticate', 'Basic realm="Admin"');
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const creds = Buffer.from(auth.split(' ')[1], 'base64').toString();
  const [user, pass] = creds.split(':');
  if (user === ADMIN_USER && pass === ADMIN_PASS) return next();
  return res.status(403).json({ error: 'Forbidden' });
}

app.post('/api/ids', basicAuth, (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    if (!username) return res.status(400).json({ error: 'username required' });
    const d = readData();
    if ((d.ids || []).some(e => (e.username || '').toLowerCase() === username.toLowerCase())) {
      return res.status(409).json({ error: 'username exists' });
    }
    const entry = { username, addedAt: new Date().toISOString() };
    d.ids.push(entry);
    writeData(d);
    res.json(entry);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Serve root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log('Server listening on port', PORT);
});
