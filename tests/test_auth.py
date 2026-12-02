import uuid

import requests

from conftest import BASE_URL

MOT_DE_PASSE = "MotDePasse123!"


def email_unique():
    return f"api-{uuid.uuid4().hex[:8]}@example.com"


def inscrire(email, mot_de_passe=MOT_DE_PASSE):
    return requests.post(
        f"{BASE_URL}/auth/jwt/register",
        json={"email": email, "password": mot_de_passe},
        timeout=10,
    )


def se_connecter(email, mot_de_passe=MOT_DE_PASSE):
    return requests.post(
        f"{BASE_URL}/auth/jwt/login",
        data={"username": email, "password": mot_de_passe},
        timeout=10,
    )


def test_inscription_renvoie_201():
    email = email_unique()
    reponse = inscrire(email)
    assert reponse.status_code == 201
    assert reponse.json()["email"] == email


def test_inscription_mot_de_passe_trop_court_renvoie_400():
    assert inscrire(email_unique(), "court").status_code == 400


def test_inscription_email_deja_utilise_renvoie_400():
    email = email_unique()
    assert inscrire(email).status_code == 201
    assert inscrire(email).status_code == 400


def test_connexion_valide_renvoie_un_token():
    email = email_unique()
    inscrire(email)
    reponse = se_connecter(email)
    assert reponse.status_code == 200
    assert "access_token" in reponse.json()


def test_connexion_mauvais_mot_de_passe_renvoie_400():
    email = email_unique()
    inscrire(email)
    assert se_connecter(email, "mauvais-mot-de-passe").status_code == 400


def test_profil_avec_token():
    email = email_unique()
    inscrire(email)
    token = se_connecter(email).json()["access_token"]
    reponse = requests.get(
        f"{BASE_URL}/auth/users/me",
        headers={"Authorization": f"Bearer {token}"},
        timeout=10,
    )
    assert reponse.status_code == 200
    assert reponse.json()["email"] == email


def test_profil_sans_token_renvoie_401():
    reponse = requests.get(f"{BASE_URL}/auth/users/me", timeout=10)
    assert reponse.status_code == 401