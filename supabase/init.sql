-- Création de la table artisans
CREATE TABLE IF NOT EXISTS artisans (
  id          BIGSERIAL PRIMARY KEY,
  nom         TEXT NOT NULL CHECK (char_length(trim(nom)) >= 2),
  metier      TEXT NOT NULL CHECK (metier IN ('Plombier','Électricien','Coiffeur','Maçon','Mécanicien','Menuisier','Couturier','Peintre','Autre')),
  ville       TEXT NOT NULL CHECK (ville IN ('Cotonou','Abomey-Calavi','Porto-Novo')),
  quartier    TEXT NOT NULL CHECK (char_length(trim(quartier)) >= 2),
  adresse     TEXT CHECK (adresse IS NULL OR char_length(adresse) <= 200),
  latitude    DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  longitude   DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180)),
  telephone   TEXT NOT NULL CHECK (telephone ~ '^[0-9+()\s.-]{8,25}$'),
  whatsapp    TEXT CHECK (whatsapp IS NULL OR whatsapp ~ '^[0-9]{8,20}$'),
  experience  TEXT CHECK (experience IS NULL OR char_length(experience) <= 50),
  description TEXT CHECK (char_length(description) <= 500),
  services    TEXT[] DEFAULT ARRAY[]::TEXT[] CHECK (services IS NULL OR array_length(services, 1) <= 10),
  disponible  BOOLEAN NOT NULL DEFAULT true,
  note        NUMERIC(2,1) NOT NULL DEFAULT 0 CHECK (note >= 0 AND note <= 5),
  avis        INTEGER NOT NULL DEFAULT 0 CHECK (avis >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE artisans DROP CONSTRAINT IF EXISTS artisans_experience_check;

-- Mise à niveau des installations existantes.
ALTER TABLE artisans ADD COLUMN IF NOT EXISTS adresse TEXT;
ALTER TABLE artisans ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE artisans ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'artisans_latitude_check'
  ) THEN
    ALTER TABLE artisans
      ADD CONSTRAINT artisans_latitude_check
      CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'artisans_longitude_check'
  ) THEN
    ALTER TABLE artisans
      ADD CONSTRAINT artisans_longitude_check
      CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180));
  END IF;
END $$;

-- Protection supplémentaire : éviter les doublons basés sur le nom + téléphone + ville.
CREATE UNIQUE INDEX IF NOT EXISTS artisans_signature_unique
  ON artisans (
    lower(trim(nom)),
    lower(regexp_replace(trim(telephone), '[^0-9]', '', 'g')),
    lower(trim(ville))
  );

ALTER TABLE artisans ENABLE ROW LEVEL SECURITY;

-- Lecture publique autorisée pour la recherche dans la vitrine.
DROP POLICY IF EXISTS "Lecture publique" ON artisans;
CREATE POLICY "Lecture publique"
  ON artisans FOR SELECT
  USING (true);

-- Les écritures doivent respecter les règles de validation ci-dessus.
DROP POLICY IF EXISTS "Insertion sécurisée" ON artisans;
CREATE POLICY "Insertion sécurisée"
  ON artisans FOR INSERT
  WITH CHECK (
    char_length(trim(nom)) >= 2 AND
    metier IN ('Plombier','Électricien','Coiffeur','Maçon','Mécanicien','Menuisier','Couturier','Peintre','Autre') AND
    ville IN ('Cotonou','Abomey-Calavi','Porto-Novo') AND
    char_length(trim(quartier)) >= 2 AND
    telephone ~ '^[0-9+()\s.-]{8,25}$' AND
    (whatsapp IS NULL OR whatsapp ~ '^[0-9]{8,20}$') AND
    (description IS NULL OR char_length(description) <= 500)
  );

DROP POLICY IF EXISTS "Mise à jour sécurisée" ON artisans;
CREATE POLICY "Mise à jour sécurisée"
  ON artisans FOR UPDATE
  USING (true)
  WITH CHECK (
    char_length(trim(nom)) >= 2 AND
    metier IN ('Plombier','Électricien','Coiffeur','Maçon','Mécanicien','Menuisier','Couturier','Peintre','Autre') AND
    ville IN ('Cotonou','Abomey-Calavi','Porto-Novo') AND
    char_length(trim(quartier)) >= 2 AND
    telephone ~ '^[0-9+()\s.-]{8,25}$' AND
    (whatsapp IS NULL OR whatsapp ~ '^[0-9]{8,20}$') AND
    (description IS NULL OR char_length(description) <= 500)
  );

DROP POLICY IF EXISTS "Suppression sécurisée" ON artisans;
CREATE POLICY "Suppression sécurisée"
  ON artisans FOR DELETE
  USING (true);

-- Données de départ (les artisans déjà dans data.js)
INSERT INTO artisans (nom, metier, ville, quartier, adresse, latitude, longitude, telephone, whatsapp, experience, description, services, disponible, note, avis)
VALUES
('Kokou Mensah',      'Plombier',    'Cotonou',        'Akpakpa',     'Akpakpa, Cotonou', 6.3730, 2.3830, '+229 97 12 34 56', '22997123456', '8 ans',  'Spécialiste en installation et réparation de plomberie. Intervention rapide pour urgences. Devis gratuit.',       ARRAY['Installation sanitaire','Réparation fuite','Débouchage','Chauffe-eau'],   true,  4.8, 23),
('Abíódún Sènou',     'Électricien', 'Abomey-Calavi',  'Godomey',     'Godomey, Abomey-Calavi', 6.4550, 2.3480, '+229 96 78 90 12', '22996789012', '5 ans',  'Câblage électrique, installation de compteurs, dépannage rapide. Travaux en toute sécurité.',                   ARRAY['Câblage','Installation compteur','Dépannage','Climatisation'],            true,  4.6, 17),
('Fatou Donou',       'Coiffeur',    'Cotonou',        'Cadjehoun',   'Cadjehoun, Cotonou', 6.3520, 2.4050, '+229 95 45 67 89', '22995456789', '10 ans', 'Coiffure femme et homme. Tresses africaines, soins capillaires, lissage. À domicile possible.',                ARRAY['Tresses africaines','Coupe femme','Coupe homme','Soins capillaires'],      true,  4.9, 41),
('Théodore Amoussou', 'Maçon',       'Porto-Novo',     'Centre-ville','Centre-ville, Porto-Novo', 6.4980, 2.6050, '+229 97 23 45 67', '22997234567', '15 ans', 'Construction, rénovation et carrelage. Travaux de qualité avec matériaux résistants. Devis gratuit.',          ARRAY['Construction','Rénovation','Carrelage','Enduit'],                         false, 4.5, 12),
('Ibrahim Alabi',     'Mécanicien',  'Cotonou',        'Vèdoko',      'Vèdoko, Cotonou', 6.3880, 2.4510, '+229 96 34 56 78', '22996345678', '12 ans', 'Réparation auto et moto. Vidange, diagnostic électronique, freins. Pièces d''origine disponibles.',           ARRAY['Réparation auto','Réparation moto','Vidange','Diagnostic'],               true,  4.7, 29),
('Pascal Kpossou',    'Menuisier',   'Abomey-Calavi',  'Calavi',      'Calavi, Abomey-Calavi', 6.4300, 2.3300, '+229 95 67 89 01', '22995678901', '7 ans',  'Meubles sur mesure, portes, fenêtres et parquet. Bois locaux et exotiques. Livraison et pose incluses.',      ARRAY['Meubles sur mesure','Portes & fenêtres','Parquet','Cuisine équipée'],     true,  4.4, 8),
('Mariama Bah',       'Couturier',   'Cotonou',        'Zogbo',       'Zogbo, Cotonou', 6.3600, 2.4200, '+229 97 89 01 23', '22997890123', '9 ans',  'Couture sur mesure pour hommes et femmes. Tenues traditionnelles, modernes et mariages.',                    ARRAY['Tenue traditionnelle','Tenue moderne','Retouche','Robe de mariée'],        true,  4.8, 35),
('Serge Hounkanrin',  'Peintre',     'Porto-Novo',     'Agboville',   'Agboville, Porto-Novo', 6.4900, 2.6200, '+229 96 01 23 45', '22996012345', '4 ans',  'Peinture intérieure et extérieure. Enduit, ravalement de façade. Finitions soignées garanties.',               ARRAY['Peinture intérieure','Peinture extérieure','Ravalement','Décoration'],    true,  4.3, 6)
ON CONFLICT DO NOTHING;
