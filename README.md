# ArtisansBenin

ArtisansBenin est une vitrine responsive permettant de rechercher, consulter, inscrire et administrer des artisans au Bénin.

## Fonctionnalités

- Recherche par nom, métier, ville ou quartier
- Filtres de disponibilité et de rayon géographique
- Géolocalisation du navigateur
- Sélection d’adresse avec Google Maps
- Fiches détaillées et contacts téléphone / WhatsApp
- Inscription, modification et suppression des profils
- Tableau de bord administrateur
- Assistant chatbot via une fonction Supabase Edge
- Mode local de secours avec `localStorage`
- Supabase pour les données persistantes

## Structure

```text
index.html                 Page d’accueil
artisans.html              Recherche et liste des artisans
detail.html                Fiche détaillée
inscription.html           Inscription et modification
admin.html                 Tableau de bord administrateur
css/                      Styles
js/data.js                Données locales de démonstration
js/config.js              Configuration, normalisation et intégrations
js/app.js                 Cartes, suppression et chatbot
supabase/init.sql         Schéma PostgreSQL Supabase
supabase/functions/       Fonction Edge du chatbot
```

## Installation locale

Le projet est composé de fichiers statiques. Lancez-le depuis un serveur HTTP local :

```bash
python3 -m http.server 8082
```

Puis ouvrez `http://localhost:8082`.

## Configuration Supabase

1. Créez un projet Supabase.
2. Exécutez [supabase/init.sql](supabase/init.sql) dans l’éditeur SQL Supabase.
3. Copiez `js/config.local.example.js` vers `js/config.local.js` (ce dernier est ignoré par Git), puis renseignez :

```js
window.APP_CONFIG = {
  SUPABASE_URL: 'https://VOTRE-PROJET.supabase.co',
  SUPABASE_ANON: 'VOTRE_CLE_ANON_PUBLIQUE',
  GOOGLE_MAPS_API_KEY: '',
  ADMIN_PASSWORD: ''
};
```

Si Supabase n’est pas configuré ou inaccessible, le site utilise automatiquement les données locales de `js/data.js` et `localStorage`.
N’ajoutez jamais de clé `service_role`, de mot de passe de base de données ou de clé Groq dans cette configuration : elle est envoyée au navigateur. La clé anonyme Supabase et la clé Google Maps doivent être limitées et protégées par les règles/politiques du service.

## Google Maps

Renseignez `GOOGLE_MAPS_API_KEY` dans `js/config.local.js`.

Activez les APIs Maps JavaScript et Places pour votre clé, avec des restrictions HTTP adaptées au domaine du site.

## Chatbot

La fonction Edge se trouve dans `supabase/functions/chatbot/index.ts`.

Déployez-la avec Supabase CLI :

```bash
supabase functions deploy chatbot --project-ref VOTRE_PROJECT_REF
supabase secrets set GROQ_API_KEY=VOTRE_CLE_GROQ
```

Le point d’accès est dérivé de l’URL Supabase. Vous pouvez le remplacer avec `CHATBOT_FUNCTION_URL` dans `js/config.local.js`.

## Administration

Le gestionnaire administrateur intégré est conçu comme une démonstration locale. Définissez `ADMIN_PASSWORD` dans `js/config.local.js` pour l’activer ; ce contrôle côté navigateur ne constitue pas un système d’authentification sécurisé.

Pour une mise en production, remplacez ce mécanisme par Supabase Auth et des politiques RLS fondées sur les rôles. Les politiques actuelles autorisent les opérations publiques afin de préserver le mode démonstration.

## Sécurité et production

Avant une mise en production :

- activez Supabase Auth pour les administrateurs ;
- remplacez les politiques publiques de mise à jour/suppression par des règles vérifiant le rôle utilisateur ;
- restreignez les clés Google Maps par domaine ;
- configurez CORS et les headers de sécurité ;
- validez les données côté serveur ;
- ajoutez un stockage réel des avis et une modération des profils ;
- remplacez les témoignages et compteurs de démonstration par des données vérifiées.
