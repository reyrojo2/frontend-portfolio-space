const express = require('express');
const path = require('path');
const cors = require('cors');
const fs = require('fs');

const app = express();
app.use(cors());

const PORT = process.env.PORT || 8083;

// Serve static public folder so GLB/audio are reachable
app.use('/assets', express.static(path.join(__dirname, '..', 'public', 'assets')));

app.get('/', (req, res) => {
  res.send(`<!doctype html><html><head><title>Mock API Server</title></head><body style="font-family:system-ui,sans-serif;background:#05050b;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><div style="max-width:540px;padding:24px;border:1px solid rgba(255,255,255,0.08);border-radius:16px;background:rgba(0,0,0,0.75);box-shadow:0 20px 60px rgba(0,0,0,0.25)"><h1>Mock API Server</h1><p>Este servidor solo expone la API de prueba. Usa <code>/navigation</code> o <code>/health</code>.</p><p>El frontend corre en <strong>http://localhost:4321</strong> con <code>npm run dev</code>.</p></div></body></html>`);
});

app.get('/navigation', (req, res) => {
  const lang = req.headers['accept-language'] || 'es';
  const samplePath = path.join(__dirname, '..', 'src', 'data', 'sample-navigation.json');
  fs.readFile(samplePath, 'utf8', (err, data) => {
    if(err) return res.status(500).json({ error: 'no sample' });
    const json = JSON.parse(data);
    if(lang && String(lang).startsWith('en')){
      json.profile.title = 'Software Developer';
      json.galaxies.forEach(g=>{ g.name = (g.name || '') + ' (EN)'; });
    }
    res.json(json);
  });
});

app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, ()=>{
  console.log(`Mock server listening on http://localhost:${PORT}`);
});
