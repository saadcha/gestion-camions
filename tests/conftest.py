import os

import pytest
import requests

BASE_URL = os.getenv("API_URL", "http://127.0.0.1:8000")
PAYLOAD = {"marque": "Volvo", "modele": "FH16", "capacite": 18.5}


def get_id(data):
    return data.get("_id") or data.get("id")


@pytest.fixture
def base_url():
    return BASE_URL


@pytest.fixture
def camion(base_url):
    """Crée un camion pour un test, puis le supprime."""
    reponse = requests.post(f"{base_url}/camions/", json=PAYLOAD, timeout=10)
    assert reponse.status_code == 200
    camion_id = get_id(reponse.json())
    yield {"id": camion_id, **PAYLOAD}
    requests.delete(f"{base_url}/camions/{camion_id}", timeout=10)