import pytest
import requests

from conftest import PAYLOAD, get_id


def test_creer_un_camion(base_url):
    reponse = requests.post(f"{base_url}/camions/", json=PAYLOAD, timeout=10)
    assert reponse.status_code == 200
    data = reponse.json()
    assert data["marque"] == "Volvo"
    assert data["etat"] == "en service"
    requests.delete(f"{base_url}/camions/{get_id(data)}", timeout=10)


def test_lire_un_camion(base_url, camion):
    reponse = requests.get(f"{base_url}/camions/{camion['id']}", timeout=10)
    assert reponse.status_code == 200
    assert reponse.json()["modele"] == "FH16"


def test_lister_les_camions(base_url, camion):
    reponse = requests.get(f"{base_url}/camions/", timeout=10)
    assert reponse.status_code == 200
    ids = [get_id(c) for c in reponse.json()]
    assert camion["id"] in ids


def test_modifier_un_camion(base_url, camion):
    reponse = requests.put(
        f"{base_url}/camions/{camion['id']}", json={"etat": "en réparation"}, timeout=10
    )
    assert reponse.status_code == 200
    assert reponse.json()["etat"] == "en réparation"


def test_supprimer_un_camion(base_url, camion):
    reponse = requests.delete(f"{base_url}/camions/{camion['id']}", timeout=10)
    assert reponse.status_code == 200
    apres = requests.get(f"{base_url}/camions/{camion['id']}", timeout=10)
    assert apres.status_code == 404


def test_camion_inexistant_renvoie_404(base_url):
    reponse = requests.get(f"{base_url}/camions/000000000000000000000000", timeout=10)
    assert reponse.status_code == 404


def test_creation_sans_champ_obligatoire_renvoie_422(base_url):
    reponse = requests.post(f"{base_url}/camions/", json={"marque": "Volvo"}, timeout=10)
    assert reponse.status_code == 422


@pytest.mark.xfail(
    reason="BUG : un identifiant invalide provoque une erreur 500 (voir Issue #2)", strict=True
)
def test_identifiant_invalide_ne_plante_pas(base_url):
    reponse = requests.get(f"{base_url}/camions/abc", timeout=10)
    assert reponse.status_code in (404, 422)


@pytest.mark.xfail(
    reason="BUG : les routes /camions/ ne sont pas protégées (voir Issue #1)", strict=True
)
def test_creation_sans_token_est_refusee(base_url):
    reponse = requests.post(f"{base_url}/camions/", json=PAYLOAD, timeout=10)
    if reponse.status_code == 200:
        requests.delete(f"{base_url}/camions/{get_id(reponse.json())}", timeout=10)
    assert reponse.status_code in (401, 403)