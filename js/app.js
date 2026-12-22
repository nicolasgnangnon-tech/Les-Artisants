window.getArtisanFallbackData = function () {
  if (typeof artisans !== 'undefined' && Array.isArray(artisans)) return [...artisans];
  return Array.isArray(window.artisans) ? [...window.artisans] : [];
};

window.getSupabaseConfigStatus = function () {
  return !!(
    window.artisansSupabase &&
    typeof window.artisansSupabase.from === 'function' &&
    window.artisansSupabase !== window.__ARTISANS_FALLBACK__
  );
};

// Couleurs par métier
const couleursMetier = {
  "Plombier":    { bg: "#E6F1FB", text: "#185FA5", initBg: "#B5D4F4" },
  "Électricien": { bg: "#FAEEDA", text: "#854F0B", initBg: "#FAC775" },
  "Coiffeur":    { bg: "#EEEDFE", text: "#534AB7", initBg: "#CECBF6" },
  "Maçon":       { bg: "#FAECE7", text: "#993C1D", initBg: "#F5C4B3" },
  "Mécanicien":  { bg: "#E1F5EE", text: "#0F6E56", initBg: "#9FE1CB" },
  "Menuisier":   { bg: "#E6F1FB", text: "#185FA5", initBg: "#B5D4F4" },
  "Couturier":   { bg: "#FBEAF0", text: "#993556", initBg: "#F4C0D1" },
  "Peintre":     { bg: "#EAF3DE", text: "#3B6D11", initBg: "#C0DD97" },
};

function getCouleur(metier) {
  return couleursMetier[metier] || { bg: "#F1EFE8", text: "#5F5E5A", initBg: "#D3D1C7" };
}

function getInitiales(nom) {
  return nom.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
}

function renderEtoiles(note) {
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html += `<span class="${i <= Math.floor(note) ? 'etoile-pleine' : 'etoile-vide'}">★</span>`;
  }
  return html;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function toRadians(value) {
  return (Number(value) * Math.PI) / 180;
}

function calculerDistanceKm(lat1, lng1, lat2, lng2) {
  if (!Number.isFinite(Number(lat1)) || !Number.isFinite(Number(lng1)) || !Number.isFinite(Number(lat2)) || !Number.isFinite(Number(lng2))) {
    return Infinity;
  }

  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function creerCarteArtisan(artisan) {
  const couleur = getCouleur(artisan.metier);
  const initiales = getInitiales(artisan.nom);
  const artisanNomEscaped = JSON.stringify(String(artisan.nom || ''));
  const canManage = !!(window.isAdminSession && window.isAdminSession());
  const distanceText = Number.isFinite(Number(artisan.distanceKm))
    ? `<span class="distance-badge">📍 À ${Number(artisan.distanceKm).toFixed(1)} km</span>`
    : '';

  return `
    <div class="carte-artisan" onclick="voirDetail(${artisan.id})">
      <div class="carte-header">
        <div class="avatar" style="background:${couleur.initBg};color:${couleur.text}">${escapeHtml(initiales)}</div>
        <div class="carte-info">
          <div class="carte-nom">${escapeHtml(artisan.nom)}</div>
          <div class="carte-lieu">
            <span class="icone-lieu">📍</span> ${escapeHtml(artisan.quartier)}, ${escapeHtml(artisan.ville)}
          </div>
        </div>
        <span class="badge-metier" style="background:${couleur.bg};color:${couleur.text}">${escapeHtml(artisan.metier)}</span>
      </div>
      <div class="carte-footer">
        <div class="carte-note">
          <span class="etoiles">${renderEtoiles(artisan.note)}</span>
          <span class="note-val">${escapeHtml(artisan.note)}</span>
          <span class="note-avis">(${escapeHtml(artisan.avis)} avis)</span>
        </div>
        <div class="carte-dispo" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:flex-end;">
          ${distanceText}
          <span class="badge-dispo ${artisan.disponible ? 'dispo-oui' : 'dispo-non'}">
            ${artisan.disponible ? '● Disponible' : '● Occupé'}
          </span>
          ${canManage ? `<button type="button" onclick="event.stopPropagation(); supprimerArtisan(${artisan.id}, ${artisanNomEscaped});" style="background:#FDECEC;color:#B42318;border:1px solid #F9B8B8;border-radius:8px;padding:4px 8px;cursor:pointer;font-size:12px;font-weight:700;">Supprimer</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

function voirDetail(id) {
  window.location.href = `detail.html?id=${id}`;
}

function filtrerArtisans(liste, recherche, metierFiltre, villeFiltre) {
  return liste.filter(a => {
    const q = recherche.toLowerCase();
    const matchRecherche = !q ||
      a.nom.toLowerCase().includes(q) ||
      a.metier.toLowerCase().includes(q) ||
      a.ville.toLowerCase().includes(q) ||
      a.quartier.toLowerCase().includes(q);
    const matchMetier = !metierFiltre || a.metier === metierFiltre;
    const matchVille = !villeFiltre || a.ville === villeFiltre;
    return matchRecherche && matchMetier && matchVille;
  });
}

function getArtisansDisponibles(data) {
  if (!Array.isArray(data)) return [];
  return data.filter(a => a.disponible).slice(0, 3);
}

async function supprimerArtisan(id, nom = 'cet artisan') {
  if (!(window.requireAdminAction && window.requireAdminAction('Connexion admin requise pour supprimer un artisan.'))) {
    return;
  }

  const confirmed = window.confirm(`Voulez-vous vraiment supprimer ${nom} ?`);
  if (!confirmed) return;

  try {
    if (window.artisansSupabase && typeof window.artisansSupabase.from === 'function') {
      const { error } = await window.artisansSupabase.from('artisans').delete().eq('id', id);
      if (error) {
        alert(`Erreur lors de la suppression : ${error.message}`);
        return;
      }
    }

    const localList = getArtisanFallbackData().filter(item => String(item.id) !== String(id));
    writeLocalArtisans(localList);
    if (window.location.pathname.endsWith('detail.html')) {
      window.location.href = 'artisans.html?inserted=1';
    } else {
      window.location.reload();
    }
  } catch (error) {
    console.error('Suppression impossible :', error);
    alert('Suppression impossible. Vérifiez la configuration Supabase.');
  }
}

window.supprimerArtisan = supprimerArtisan;

function appelArtisan(tel) {
  window.location.href = `tel:${tel}`;
}

function whatsappArtisan(numero, nom) {
  const message = encodeURIComponent(`Bonjour ${nom}, j'ai trouvé vos coordonnées sur ArtisansBenin et j'aimerais avoir vos services.`);
  window.open(`https://wa.me/${numero}?text=${message}`, '_blank');
}

(function () {
  const widget = document.getElementById('chatbot-widget');
  if (!widget) return;

  const panel = document.getElementById('chatbot-panel');
  const toggleButton = document.getElementById('chatbot-toggle');
  const closeButton = document.getElementById('chatbot-close');
  const form = document.getElementById('chatbot-form');
  const input = document.getElementById('chatbot-input');
  const messagesBox = document.getElementById('chatbot-messages');

  if (!panel || !toggleButton || !closeButton || !form || !input || !messagesBox) return;

  const config = {
    functionUrl: window.CHATBOT_FUNCTION_URL || 'https://VOTRE_PROJECT_REF.supabase.co/functions/v1/chatbot',
    storageKey: 'artisansbenin-chat-session-id',
    countKey: 'artisansbenin-chat-count',
  };

  function safeLocalStorageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function safeLocalStorageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      // ignore storage issues in restricted contexts
    }
  }

  function getSessionId() {
    let sessionId = safeLocalStorageGet(config.storageKey);
    if (!sessionId) {
      sessionId = `chat-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      safeLocalStorageSet(config.storageKey, sessionId);
    }
    return sessionId;
  }

  function getCount() {
    const raw = Number(safeLocalStorageGet(config.countKey) || 0);
    return Number.isFinite(raw) ? raw : 0;
  }

  function setCount(value) {
    safeLocalStorageSet(config.countKey, String(value));
  }

  function addMessage(role, text) {
    const message = document.createElement('div');
    message.className = `chatbot-message ${role}`;
    message.textContent = text;
    messagesBox.appendChild(message);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }

  function getConversationHistory() {
    const items = Array.from(messagesBox.querySelectorAll('.chatbot-message'));
    return items.map((node) => {
      const role = node.classList.contains('user') ? 'user' : 'bot';
      return {
        role,
        content: node.textContent,
      };
    }).slice(-8);
  }

  function ensureWelcome() {
    if (messagesBox.children.length > 0) return;
    addMessage('bot', 'Bonjour ! Je suis l’assistant ArtisansBenin. Je peux vous aider à trouver un artisan, répondre à des questions générales, ou vous orienter selon votre besoin au Bénin.');
  }

  function isLimitReached() {
    return false;
  }

  function applyLimitState() {
    const status = document.getElementById('chatbot-limit-status');
    if (status) status.remove();
    input.disabled = false;
    return false;
  }

  function toggleChat() {
    panel.classList.toggle('hidden');
  }

  toggleButton.addEventListener('click', toggleChat);
  closeButton.addEventListener('click', toggleChat);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const value = input.value.trim();
    if (!value) return;

    const previousHistory = getConversationHistory();
    addMessage('user', value);
    input.value = '';
    input.disabled = true;

    try {
      const currentCount = getCount();
      setCount(currentCount + 1);
      applyLimitState();

      const anonKey = window.CHATBOT_ANON_KEY || window.SUPABASE_ANON || SUPABASE_ANON || '';

      const response = await fetch(config.functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${window.CHATBOT_ANON_KEY}`,
        },
        body: JSON.stringify({
          prompt: value,
          history: previousHistory,
          sessionId: getSessionId(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Erreur serveur');
      }

      addMessage('bot', data.answer || 'Je n’ai pas pu générer une réponse pour le moment.');
    } catch (error) {
      console.error(error);
      addMessage('bot', 'Désolé, le chatbot est temporairement indisponible. Réessayez dans un moment.');
    } finally {
      input.disabled = false;
      input.focus();
    }
  });

  ensureWelcome();
  applyLimitState();
})();
