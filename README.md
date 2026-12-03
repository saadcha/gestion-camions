# Gestion des camions

![Tests API](https://github.com/saadcha/gestion-camions/actions/workflows/tests.yml/badge.svg)

Application web de gestion de flotte de camions, réalisée dans le cadre d'un projet de fin d'année (PFA) : API **FastAPI** avec **MongoDB**, interface **React**. Des tests automatisés (API, interface, collection Postman) et une intégration continue y ont été ajoutés ensuite.

## Fonctionnalités

- Camions : immatriculation, marque, modèle, capacité, état (en service, en réparation, ...)
- Chauffeurs : permis, certifications, disponibilités
- Livraisons : statut, camion assigné
- Itinéraires : suivi GPS et historique des missions
- Maintenance : entretiens, réparations, notifications
- Authentification par JWT (inscription, connexion, profil) avec FastAPI Users

## Stack technique

| Partie | Technologies |
|--------|--------------|
| Backend | Python, FastAPI, Beanie, Motor, FastAPI Users |
| Base de données | MongoDB |
| Frontend | React, Vite, Tailwind CSS, Leaflet |
| Tests | Pytest, Requests, Selenium, Postman |
| Intégration continue | GitHub Actions (avec un service MongoDB) |

Les versions des dépendances du backend sont fixées dans `backend/requirements.txt` : FastAPI Users 12 attend Pydantic 1, et une version plus récente fait échouer l'inscription (voir l'Issue #3).

## Tests automatisés

- **Pytest** (`tests/test_camions.py`, `tests/test_auth.py`) : 17 tests sur l'API. 16 passent et 1 documente une anomalie connue (marqué `xfail`).
  - camions : créer, lire, lister, modifier, supprimer, camion inexistant (404), identifiant invalide (400), champ obligatoire manquant (422), état invalide (422)
  - authentification : inscription, mot de passe trop court, email déjà utilisé, connexion, mauvais mot de passe, profil avec et sans token
- **Selenium** (`tests/test_ui_selenium.py`) : 6 tests sur l'interface React : page de connexion, bouton « Créer un compte », mauvaise connexion, connexion valide, déconnexion, inscription. Ils se lancent en local, avec l'API et l'interface démarrées, et nécessitent Chrome.
- **Postman** (`postman/`) : collection de 10 requêtes avec vérifications automatiques (cycle de vie d'un camion, cas d'erreur, inscription, connexion, profil).
- **GitHub Actions** : à chaque push, un MongoDB est démarré, l'API est lancée, puis les tests Pytest s'exécutent. Les tests Selenium n'y sont pas inclus.

## Anomalies

Chaque anomalie est suivie dans une Issue. Un test marqué `xfail` documente celles qui restent ouvertes.

| Issue | Anomalie | État |
|-------|----------|------|
| #1 | Les routes `/camions` sont accessibles sans authentification | ouverte |
| #2 | Un identifiant de camion invalide provoque une erreur 500 | fermée : constatée sur une version intermédiaire du code, absente de la version finale (400) |
| #3 | L'inscription renvoie une erreur 500 (versions incompatibles de FastAPI Users et Pydantic) | fermée : versions fixées |
| #4 | Le formulaire d'inscription appelle une route inexistante | fermée : adresse corrigée dans `Register.jsx` |

## Lancer le projet

Prérequis : Python 3.11, MongoDB (service lancé sur `localhost:27017`), Node.js, Chrome pour les tests Selenium.

**API** (Windows) :

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Sous Linux ou macOS, remplacer `venv\Scripts\activate` par `source venv/bin/activate`. La documentation de l'API est sur `http://127.0.0.1:8000/docs`.

**Interface** (dans un second terminal) :

```bash
cd frontend
npm install
npm run dev
```

**Tests** (dans un troisième terminal, à la racine du projet, avec l'environnement virtuel activé) :

```bash
pip install -r tests/requirements.txt

# Tests de l'API (l'API doit être démarrée)
pytest tests/test_camions.py tests/test_auth.py -v

# Tests de l'interface (l'API et l'interface doivent être démarrées)
pytest tests/test_ui_selenium.py -v
```

Pour lancer Selenium sans fenêtre visible : `HEADLESS=1 pytest tests/test_ui_selenium.py -v` (sous PowerShell : `$env:HEADLESS="1"` avant la commande).

La collection Postman s'importe depuis `postman/API-Gestion-Camions.postman_collection.json` ; la variable `base_url` vaut `http://127.0.0.1:8000`.

## Limites

- Les tests de l'API couvrent seulement les camions et l'authentification. Les chauffeurs, livraisons, itinéraires et la maintenance ne sont pas encore testés.
- Les tests Selenium ne tournent pas encore dans GitHub Actions.
- Les routes métier ne sont pas protégées par l'authentification (Issue #1).
- Les clés secrètes dans le code sont des valeurs d'exemple : pour un vrai déploiement, elles iraient dans un fichier `.env`.