Meme Generator — SUPINFO Project
================================

Générateur de mèmes en ligne en HTML/CSS/JavaScript avec Fabric.js. Import d’images, ajout de texte, filtres de base, export PNG local et Galerie Cloud en temps réel via Firebase (Storage + Firestore).

Sommaire
--------
- Aperçu
- Fonctionnalités
- Structure du projet
- Prérequis
- Installation
- Lancement
- Configuration Firebase
- Utilisation
- Dépannage
- Sécurité et règles Firebase
- Crédits

Aperçu
------
- Interface moderne et responsive (type Canva) avec la police Poppins.
- Canvas Fabric.js pour composer le mème (image + textes + filtres + rotation).
- Téléchargement local du mème (PNG) et sauvegarde Cloud.
- Galerie Cloud temps réel alimentée par Firestore/Storage avec bouton « Copier lien ».

Fonctionnalités
--------------
- Import d’image depuis l’ordinateur
- Ajout de textes « haut » et « bas » éditables
- Filtres d’image: luminosité, contraste, saturation (+ rotation)
- Aperçu en temps réel
- Export PNG local
- Sauvegarde Cloud (Storage) + métadonnées dans Firestore
- Galerie Cloud temps réel (+ bouton « Copier lien »)

Structure du projet
-------------------
```
meme-generator-supinfo/
├── index.html        # Page principale + SDK Firebase compat
├── style.css         # Styles modernes et responsives
├── script.js         # Fabric.js + intégration Firebase (upload + galerie)
└── README.md         # Ce fichier
```

Prérequis
---------
- Navigateur récent (Chrome/Edge/Firefox/Safari)
- Compte Firebase avec un projet créé
- Services Firebase activés: Firestore et Storage

Installation
------------
1. Clonez le dépôt ou copiez les fichiers dans un dossier local.
2. Ouvrez `index.html` dans un navigateur, ou servez le dossier via un serveur local:
   - Python 3: `python -m http.server 5173`
   - Node.js: `npx serve .`

Lancement
---------
- Accédez à l’URL locale (ex: `http://localhost:5173`).
- Application 100% statique (pas de build nécessaire).

Configuration Firebase
----------------------
Les SDK Firebase « compat » (v9) sont inclus dans `index.html`. Pour activer la sauvegarde Cloud et la galerie temps réel:

1) Récupérez la configuration web Firebase (Firebase Console → Project settings → General → Your apps → SDK setup and configuration).
2) Ouvrez `script.js` et remplacez:
```js
// --- TODO : REMPLACER PAR VOTRE FIREBASE CONFIG ---
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```
3) Assurez-vous que Firestore et Storage sont activés.

Utilisation
-----------
1. Cliquez « Importer une image » et choisissez un fichier.
2. Ajoutez du texte haut/bas; déplacez/redimensionnez/éditez si besoin.
3. Ajustez les filtres (luminosité, contraste, saturation) et la rotation.
4. Téléchargez le mème (PNG) via « Télécharger le mème ».
5. Sauvegardez dans le cloud via « ☁️ Sauvegarder Cloud » (bouton ajouté dynamiquement). La galerie se met à jour automatiquement (temps réel) et vous pouvez copier le lien public.

Dépannage
---------
- Rien ne s’affiche dans la galerie Cloud:
  - Remplacez `firebaseConfig` dans `script.js`.
  - Vérifiez que Firestore et Storage sont activés.
  - Ouvrez la console (F12) pour diagnostiquer.
- Erreur « permission-denied »:
  - En dev, passez temporairement les règles en mode test (voir ci-dessous) puis restreignez-les avant la prod.
- « Copier lien » ne marche pas:
  - Essayez en HTTPS ou hors navigation privée (restrictions API presse-papiers).

Sécurité et règles Firebase
--------------------------
Règles de développement temporaires (à ne pas laisser en production):

Firestore (Rules):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.time < timestamp.date(2025, 12, 31);
    }
  }
}
```

Storage (Rules):
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.time < timestamp.date(2025, 12, 31);
    }
  }
}
```

Crédits
-------
- Fabric.js — édition/annotations sur canvas
- Firebase (Firestore/Storage) — persistance et partage
- Design: style clair, moderne et responsive (Poppins)

Auteur: Ameth Toure — SUPINFO

