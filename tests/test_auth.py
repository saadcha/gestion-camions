import uuid

import pytest
import requests

from conftest import BASE_URL


@pytest.mark.xfail(reason="BUG : l'inscription renvoie 500 (voir Issue #3)", strict=True)
def test_inscription_renvoie_201():
    email = f"api-{uuid.uuid4().hex[:8]}@example.com"
    reponse = requests.post(
        f"{BASE_URL}/auth/register",
        json={"email": email, "password": "MotDePasse123!"},
        timeout=10,
    )
    assert reponse.status_code == 201