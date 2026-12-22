// ============================================================
//  CONFIGURATION SUPABASE
//  Configuration de l'application
// ============================================================

const APP_CONFIG = window.APP_CONFIG || {};
const STORAGE_KEY = 'artisans-benin-local-data';
const ALLOWED_METIERS = ['Plombier', 'Électricien', 'Coiffeur', 'Maçon', 'Mécanicien', 'Menuisier', 'Couturier', 'Peintre', 'Autre'];
const ALLOWED_VILLES = ['Cotonou', 'Abomey-Calavi', 'Porto-Novo'];

const SUPABASE_URL = APP_CONFIG.SUPABASE_URL || '';
const SUPABASE_ANON = APP_CONFIG.SUPABASE_ANON || '';
const GOOGLE_MAPS_API_KEY = APP_CONFIG.GOOGLE_MAPS_API_KEY || '';
const GOOGLE_MAPS_DEFAULT_CENTER = { lat: 6.3703, lng: 2.3912 };

function getGoogleMapsApiKey() {
  const fromWindow = window.GOOGLE_MAPS_API_KEY || '';
  const fromStorage = (() => {
    try {
      return localStorage.getItem('artisansbenin-google-maps-key') || '';
    } catch (e) {
      return '';
    }
  })();
  const key = fromWindow || fromStorage || GOOGLE_MAPS_API_KEY || '';
  return String(key).trim();
}

window.GOOGLE_MAPS_API_KEY = getGoogleMapsApiKey();
window.GOOGLE_MAPS_DEFAULT_CENTER = window.GOOGLE_MAPS_DEFAULT_CENTER || GOOGLE_MAPS_DEFAULT_CENTER;
window.getGoogleMapsApiKey = getGoogleMapsApiKey;

function sanitizeText(value, maxLength = 200) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/<script.*?>.*?<\/script>/gi, '')
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim()
    .slice(0, maxLength);
}

function normalizePhone(value) {
  return String(value || '').replace(/[^0-9+]/g, '').slice(0, 25);
}

function normalizeWhatsapp(value) {
  return String(value || '').replace(/[^0-9]/g, '').slice(0, 20);
}

function normalizeExperience(value) {
  const normalized = sanitizeText(value, 50);
  return normalized || null;
}

function normalizeServices(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map(item => sanitizeText(item, 80))
    .filter(Boolean)
    .slice(0, 10);
}

function buildSafeArtisanPayload(data = {}) {
  const metier = sanitizeText(data.metier || '', 60);
  const ville = sanitizeText(data.ville || '', 60);
  const quartier = sanitizeText(data.quartier || '', 80);
  const nom = sanitizeText(data.nom || '', 80);

  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);

  return {
    nom,
    metier: ALLOWED_METIERS.includes(metier) ? metier : 'Autre',
    ville: ALLOWED_VILLES.includes(ville) ? ville : 'Cotonou',
    quartier,
    adresse: sanitizeText(data.adresse || '', 200),
    telephone: normalizePhone(data.telephone),
    whatsapp: normalizeWhatsapp(data.whatsapp || ''),
    experience: normalizeExperience(data.experience),
    description: sanitizeText(data.description || '', 500),
    services: normalizeServices(data.services),
    latitude: Number.isFinite(latitude) && latitude !== 0 && latitude >= -90 && latitude <= 90 ? latitude : null,
    longitude: Number.isFinite(longitude) && longitude !== 0 && longitude >= -180 && longitude <= 180 ? longitude : null,
    disponible: !!data.disponible,
    note: Number(data.note || 0),
    avis: Number(data.avis || 0)
  };
}

function artisanSignature(artisan = {}) {
  const nom = sanitizeText(artisan.nom || '', 80).toLowerCase();
  const telephone = normalizePhone(artisan.telephone || '');
  const ville = sanitizeText(artisan.ville || '', 60).toLowerCase();
  return `${nom}|${telephone}|${ville}`;
}

function dedupeArtisans(list = []) {
  const seen = new Map();
  (Array.isArray(list) ? list : []).forEach(item => {
    if (!item || typeof item !== 'object') return;
    const key = item.id ? `id:${String(item.id)}` : artisanSignature(item);
    if (!seen.has(key)) {
      seen.set(key, item);
      return;
    }
    seen.set(key, { ...seen.get(key), ...item });
  });
  return [...seen.values()];
}

function hasDuplicateArtisan(candidate = [], list = []) {
  const target = Array.isArray(candidate) ? candidate[0] || {} : candidate;
  const candidateNom = sanitizeText(target.nom || '', 80).toLowerCase();
  const candidatePhone = normalizePhone(target.telephone || '');
  const candidateVille = sanitizeText(target.ville || '', 60).toLowerCase();

  if (!candidateNom && !candidatePhone) return false;

  return (Array.isArray(list) ? list : []).some(item => {
    const itemNom = sanitizeText(item?.nom || '', 80).toLowerCase();
    const itemPhone = normalizePhone(item?.telephone || '');
    const itemVille = sanitizeText(item?.ville || '', 60).toLowerCase();

    if (candidatePhone && itemPhone && candidatePhone === itemPhone) return true;
    if (candidateNom && itemNom && candidateVille && itemVille && candidateNom === itemNom && candidateVille === itemVille) return true;
    return false;
  });
}

window.sanitizeText = sanitizeText;
window.normalizePhone = normalizePhone;
window.normalizeWhatsapp = normalizeWhatsapp;
window.normalizeExperience = normalizeExperience;
window.normalizeServices = normalizeServices;
window.buildSafeArtisanPayload = buildSafeArtisanPayload;
window.artisanSignature = artisanSignature;
window.dedupeArtisans = dedupeArtisans;
window.hasDuplicateArtisan = hasDuplicateArtisan;
window.readLocalArtisans = readLocalArtisans;
window.writeLocalArtisans = writeLocalArtisans;
window.getArtisanFallbackData = getArtisanFallbackData;
window.ajouterArtisanLocal = ajouterArtisanLocal;

function normalizeStoredArtisan(item = {}) {
  if (!item || typeof item !== 'object') return null;
  const payload = buildSafeArtisanPayload(item);
  return {
    ...payload,
    id: item.id ?? Date.now() + Math.random(),
    nom: sanitizeText(item.nom || '', 80),
    metier: sanitizeText(item.metier || '', 60),
    ville: sanitizeText(item.ville || '', 60),
    quartier: sanitizeText(item.quartier || '', 80),
    adresse: sanitizeText(item.adresse || '', 200),
    telephone: normalizePhone(item.telephone || ''),
    whatsapp: normalizeWhatsapp(item.whatsapp || ''),
    experience: normalizeExperience(item.experience),
    description: sanitizeText(item.description || '', 500),
    services: normalizeServices(item.services),
    latitude: Number.isFinite(Number(item.latitude)) ? Number(item.latitude) : null,
    longitude: Number.isFinite(Number(item.longitude)) ? Number(item.longitude) : null,
    disponible: !!item.disponible,
    note: Number(item.note || 0),
    avis: Number(item.avis || 0)
  };
}

function ensureUniqueArtisanList(list = []) {
  const rows = (Array.isArray(list) ? list : [])
    .map(item => normalizeStoredArtisan(item))
    .filter(Boolean);
  return dedupeArtisans(rows);
}

function readLocalArtisans() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return ensureUniqueArtisanList(saved);
  } catch (e) {
    return [];
  }
}

function writeLocalArtisans(data) {
  try {
    const uniqueData = ensureUniqueArtisanList(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(uniqueData));
    window.artisans = uniqueData;
  } catch (e) {
    console.warn('Impossible de sauvegarder les artisans localement.', e);
  }
}

function getArtisanFallbackData() {
  const localData = readLocalArtisans();
  if (localData.length) return [...localData];
  if (typeof artisans !== 'undefined' && Array.isArray(artisans)) return ensureUniqueArtisanList(artisans);
  return Array.isArray(window.artisans) ? ensureUniqueArtisanList(window.artisans) : [];
}

function ajouterArtisanLocal(artisan) {
  const list = getArtisanFallbackData();
  const next = ensureUniqueArtisanList([...list, normalizeStoredArtisan(artisan)]);
  writeLocalArtisans(next);
  return next.find(item => String(item.id) === String(artisan.id)) || next[next.length - 1] || artisan;
}

const fallbackSupabase = {
  from(tableName) {
    const data = ensureUniqueArtisanList(getArtisanFallbackData());

    const performUpdate = (changes, filterValue, filterKey = 'id') => {
      const next = data
        .map(item => (String(item[filterKey]) === String(filterValue) ? { ...item, ...normalizeStoredArtisan(changes) } : item));
      const cleaned = ensureUniqueArtisanList(next);
      writeLocalArtisans(cleaned);
      return Promise.resolve({ data: cleaned, error: null });
    };

    const performDelete = (filterValue, filterKey = 'id') => {
      const next = data.filter(item => String(item[filterKey]) !== String(filterValue));
      const cleaned = ensureUniqueArtisanList(next);
      writeLocalArtisans(cleaned);
      return Promise.resolve({ data: cleaned, error: null });
    };

    return {
      select() {
        return Promise.resolve({ data: ensureUniqueArtisanList(data), error: null });
      },
      order() {
        return Promise.resolve({ data: ensureUniqueArtisanList(data), error: null });
      },
      insert(rows) {
        const items = (Array.isArray(rows) ? rows : [rows]).map(item => normalizeStoredArtisan({
          id: Date.now() + Math.random(),
          ...item,
        }));
        const next = ensureUniqueArtisanList([...data, ...items]);
        writeLocalArtisans(next);
        return Promise.resolve({ data: next, error: null });
      },
      update(changes) {
        return {
          eq(column, value) {
            return performUpdate(changes, value, column);
          }
        };
      },
      delete() {
        return {
          eq(column, value) {
            return performDelete(value, column);
          }
        };
      },
      eq(column, value) {
        const match = data.find(item => String(item[column]) === String(value));
        return {
          single: async () => ({ data: match || null, error: null }),
          maybeSingle: async () => ({ data: match || null, error: null })
        };
      }
    };
  }
};

window.__ARTISANS_FALLBACK__ = fallbackSupabase;

const artisansSupabase = (
  window.supabase &&
  typeof window.supabase.createClient === 'function' &&
  SUPABASE_URL &&
  SUPABASE_ANON &&
  SUPABASE_URL !== 'https://ton-projet.supabase.co' &&
  SUPABASE_ANON !== 'ta-cle-anon-publice'
)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON)
  : fallbackSupabase;

window.artisansSupabase = artisansSupabase;
window.__artisansSupabaseClient = artisansSupabase;

const ADMIN_STORAGE_KEY = 'artisansbenin-admin-token';
const ADMIN_PASSWORD = String(APP_CONFIG.ADMIN_PASSWORD || '');
const ADMIN_SESSION_TOKEN = ADMIN_PASSWORD ? 'admin:' + ADMIN_PASSWORD : '';

function isAdminSession() {
  if (!ADMIN_PASSWORD) return false;
  try {
    const localToken = localStorage.getItem(ADMIN_STORAGE_KEY);
    const sessionToken = sessionStorage.getItem(ADMIN_STORAGE_KEY);
    const token = String(localToken || sessionToken || '').trim();
    return token === ADMIN_SESSION_TOKEN || token === ADMIN_PASSWORD;
  } catch (error) {
    return false;
  }
}

function setAdminSession(token) {
  if (!ADMIN_PASSWORD) return false;
  const cleaned = String(token || '').trim();
  const allowed = [ADMIN_PASSWORD, ADMIN_SESSION_TOKEN];
  if (!allowed.includes(cleaned)) return false;
  try {
    localStorage.setItem(ADMIN_STORAGE_KEY, ADMIN_SESSION_TOKEN);
    return true;
  } catch (error) {
    return false;
  }
}

function clearAdminSession() {
  try {
    localStorage.removeItem(ADMIN_STORAGE_KEY);
    sessionStorage.removeItem(ADMIN_STORAGE_KEY);
  } catch (error) {
    // ignore storage errors on restricted contexts
  }
}

function requireAdminAction(message = 'Cette action est réservée aux administrateurs.') {
  if (!isAdminSession()) {
    alert(message);
    return false;
  }
  return true;
}

function getSupabaseConfigStatus() {
  return !!(
    SUPABASE_URL &&
    SUPABASE_ANON &&
    SUPABASE_URL !== 'https://ton-projet.supabase.co' &&
    SUPABASE_ANON !== 'ta-cle-anon-publice' &&
    window.artisansSupabase &&
    typeof window.artisansSupabase.from === 'function' &&
    window.artisansSupabase !== fallbackSupabase
  );
}

window.ADMIN_STORAGE_KEY = ADMIN_STORAGE_KEY;
window.ADMIN_SESSION_TOKEN = ADMIN_SESSION_TOKEN;
window.isAdminSession = isAdminSession;
window.setAdminSession = setAdminSession;
window.clearAdminSession = clearAdminSession;
window.requireAdminAction = requireAdminAction;
window.getArtisanFallbackData = getArtisanFallbackData;
window.getSupabaseConfigStatus = getSupabaseConfigStatus;
window.ajouterArtisanLocal = ajouterArtisanLocal;

window.CHATBOT_FUNCTION_URL = APP_CONFIG.CHATBOT_FUNCTION_URL ||
  (SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/chatbot` : '');
window.CHATBOT_ANON_KEY = SUPABASE_ANON;
window.CHATBOT_MESSAGE_LIMIT = 10;
