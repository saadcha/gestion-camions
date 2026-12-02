# Gestion des camions

![Tests API](https://github.com/saadcha/gestion-camions/actions/workflows/tests.yml/badge.svg)

Application web de gestion de flotte de camions, réalisée dans le cadre d'un projet de fin d'année (PFA) : API **FastAPI** avec **MongoDB**, interface **React**. Des tests automatisés de l'API et de l'interface y ont été ajoutés ensuite.

## Fonctionnalités

- Gestion des camions, chauffeurs, itinéraires et livraisons (créer, lire, modifier, supprimer)
- Interface React avec une page par ressource
- Authentification par JWT avec FastAPI Users : **non fonctionnelle dans l'état actuel** (voir l'Issue #3)

## Stack technique

| Partie | Technologies |
|--------|--------------|
| Backend | Python, FastAPI, Beanie, Motor, FastAPI Users |
| Base de données | MongoDB |
| Frontend | React, Vite, Tailwind CSS |
| Tests | Pytest, Requests, Selenium, Postman |
| Intégration continue | GitHub Actions (avec un service MongoDB) |

## Tests automatisés

- **Pytest** (`tests/`) : 10 tests sur l'API (camions et authentification), dont 7 qui passent et 3 qui documentent des anomalies connues (marqués `xfail`).
  - créer, lire, lister, modifier et supprimer un camion
  - camion inexistant (404) et données incomplètes (422)
  - refus d'une création sans token
  - identifiant invalide
  - inscription d'un utilisateur
- **Selenium** (`tests/test_ui_selenium.py`) : 4 tests sur l'interface React (page de connexion, lien d'inscription, mauvaise connexion, inscription). 3 passent et 1 documente une anomalie. Ils se lancent en local, avec l'API et l'interface démarrées, et nécessitent Chrome.
- **Postman** (`postman/`) : collection de 5 requêtes avec 8 vérifications sur le cycle de vie d'un camion.
- **GitHub Actions** : à chaque push, un MongoDB est démarré, l'API est lancée, puis les tests Pytest s'exécutent. Les tests Selenium n'y sont pas encore inclus.

## Anomalies connues

Chaque anomalie est suivie dans une Issue et documentée par un test marqué `xfail`.

- Issue #1 : les routes `/camions/` sont accessibles sans authentification.
- Issue #2 : un identifiant de camion invalide provoque une erreur 500 au lieu d'un 404 ou 422.
- Issue #3 : l'inscription (`POST /auth/register`) renvoie une erreur 500.

## Lancer le projet

Prérequis : Python, MongoDB (service lancé sur `localhost:27017`), Node.js pour le frontend, Chrome pour les tests Selenium.

**API** (Windows) :

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Sous Linux ou macOS, remplacer `venv\Scripts\activate` par `source venv/bin/activate`. L'API est alors disponible sur `http://127.0.0.1:8000/docs`.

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

## Limites

- Les tests de l'API couvrent seulement les camions et l'inscription. Les routes chauffeurs, itinéraires et livraisons ne sont pas encore testées.
- Les routes de maintenance sont des squelettes non implémentés.
- Les tests Selenium ne tournent pas encore dans GitHub Actions.
- Les clés secrètes dans le code sont des valeurs d'exemple : pour un vrai déploiement, elles iraient dans un fichier `.env`.