const API_BASE = (import.meta.env.VITE_API_URL) ?? 'http://localhost:8082';

async function withFallback(fetcher, fallbackImporter){
  try{
    return await fetcher();
  }catch(e){
    const fb = await fallbackImporter();
    return fb.default ?? fb;
  }
}

export async function fetchNavigation(lang = 'es'){
  const url = `${API_BASE}/navigation`;
  return withFallback(async ()=>{
    const res = await fetch(url, { headers: { 'Accept-Language': lang } });
    if(!res.ok) throw new Error('fetch navigation failed');
    return res.json();
  }, async ()=> import('../data/sample-navigation.json'));
}

export async function fetchProjects(lang = 'es'){
  const url = `${API_BASE}/projects`;
  return withFallback(async ()=>{
    const res = await fetch(url, { headers: { 'Accept-Language': lang } });
    if(!res.ok) throw new Error('fetch projects failed');
    return res.json();
  }, async ()=> {
    const nav = await import('../data/sample-navigation.json');
    // map planets to a flat projects array
    const planets = [];
    nav.default.galaxies?.forEach(g=> g.planets?.forEach(p=> planets.push(Object.assign({}, p, { galaxyName: g.name }))));
    return planets;
  });
}

export async function fetchProfiles(lang = 'es'){
  const url = `${API_BASE}/profiles`;
  return withFallback(async ()=>{
    const res = await fetch(url, { headers: { 'Accept-Language': lang } });
    if(!res.ok) throw new Error('fetch profiles failed');
    return res.json();
  }, async ()=>{
    const nav = await import('../data/sample-navigation.json');
    return [nav.default.profile];
  });
}

export async function fetchExperiences(lang = 'es'){
  const url = `${API_BASE}/experiences`;
  return withFallback(async ()=>{
    const res = await fetch(url, { headers: { 'Accept-Language': lang } });
    if(!res.ok) throw new Error('fetch experiences failed');
    return res.json();
  }, async ()=>{
    const nav = await import('../data/sample-navigation.json');
    return nav.default.galaxies?.filter(g=> g.type === 'experience') ?? [];
  });
}

export async function fetchStudies(lang = 'es'){
  const url = `${API_BASE}/studies`;
  return withFallback(async ()=>{
    const res = await fetch(url, { headers: { 'Accept-Language': lang } });
    if(!res.ok) throw new Error('fetch studies failed');
    return res.json();
  }, async ()=>{
    const nav = await import('../data/sample-navigation.json');
    return nav.default.galaxies?.filter(g=> g.type === 'study') ?? [];
  });
}
