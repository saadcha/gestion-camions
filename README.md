# Gestion des camions

![Tests API](https://github.com/saadcha/gestion-camions/actions/workflows/tests.yml/badge.svg)

Application web de gestion de flotte de camions, réalisée dans le cadre d'un projet de fin d'année (PFA) : API **FastAPI** avec **MongoDB**, interface **React**. Une suite de tests automatisés de l'API y a été ajoutée ensuite.

## Fonctionnalités de l'API

- Authentification par JWT (inscription, connexion)
- Gestion des camions, chauffeurs, itinéraires et livraisons (créer, lire, modifier, supprimer)

## Stack technique

| Partie | Technologies |
|--------|--------------|
| Backend | Python, FastAPI, Beanie, Motor, FastAPI Users |
| Base de données | MongoDB |
| Frontend | React, Vite, Tailwind CSS |
| Tests | Pytest, Requests, Postman |
| Intégration continue | GitHub Actions (avec un service MongoDB) |

## Tests automatisés

- **Pytest** (`tests/`) : 9 tests sur l'API des camions, dont 7 qui passent et 2 qui documentent des anomalies connues (marqués `xfail`).
  - créer, lire, lister, modifier et supprimer un camion
  - camion inexistant (404) et données incomplètes (422)
  - refus d'une création sans token
  - identifiant invalide
- **Postman** (`postman/`) : collection de 5 requêtes avec 8 vérifications sur le cycle de vie d'un camion.
- **GitHub Actions** : à chaque push, un MongoDB est démarré, l'API est lancée, puis les tests s'exécutent.

## Anomalies connues

- Issue #1 : les routes `/camions/` sont accessibles sans authentification.
- Issue #2 : un identifiant de camion invalide provoque une erreur 500 au lieu d'un 404 ou 422.

## Lancer le projet

Prérequis : Python, MongoDB (service lancé sur `localhost:27017`), Node.js pour le frontend.

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

L'API est alors disponible sur `http://127.0.0.1:8000/docs`.

Dans un second terminal, à la racine du projet :

```bash
pip install -r tests/requirements.txt
pytest -v
```

Frontend :

```bash
cd frontend
npm install
npm run dev
```

## Limites

- Les tests couvrent seulement les routes des camions. Les routes chauffeurs, itinéraires et livraisons ne sont pas encore testées.
- Les routes de maintenance sont des squelettes non implémentés.
- Pas encore de tests de l'interface React.
- Les clés secrètes dans le code sont des valeurs d'exemple : pour un vrai déploiement, elles iraient dans un fichier `.env`.