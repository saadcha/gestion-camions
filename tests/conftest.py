import os
import uuid

import pytest
import requests

BASE_URL = os.getenv("API_URL", "http://127.0.0.1:8000")


def get_id(data):
    return data.get("_id") or data.get("id")


def nouveau_camion():
    return {
        "marque": "Volvo",
        "modele": "FH16",
        "capacite": 18.5,
        "immatriculation": f"TEST-{uuid.uuid4().hex[:6].upper()}",
    }


@pytest.fixture
def base_url():
    return BASE_URL


@pytest.fixture
def camion(base_url):
    """Crée un camion pour un test, puis le supprime."""
    payload = nouveau_camion()
    reponse = requests.post(f"{base_url}/camions", json=payload, timeout=10)
    assert reponse.status_code == 200
    camion_id = get_id(reponse.json())
    yield {"id": camion_id, **payload}
    requests.delete(f"{base_url}/camions/{camion_id}", timeout=10)