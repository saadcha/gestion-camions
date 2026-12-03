import os
import uuid

import pytest
import requests
from selenium import webdriver
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

FRONT_URL = os.getenv("FRONT_URL", "http://localhost:5173")
API_URL = os.getenv("API_URL", "http://127.0.0.1:8000")
MOT_DE_PASSE = "MotDePasse123!"

TITRE = (By.CSS_SELECTOR, "form h2")
CHAMP_EMAIL = (By.CSS_SELECTOR, "input[type='email']")
CHAMP_MOT_DE_PASSE = (By.CSS_SELECTOR, "input[type='password']")


@pytest.fixture
def driver():
    options = Options()
    if os.getenv("HEADLESS") == "1":
        options.add_argument("--headless=new")
    options.add_argument("--window-size=1280,900")
    navigateur = webdriver.Chrome(options=options)
    yield navigateur
    navigateur.quit()


def attendre(driver, locator, delai=10):
    return WebDriverWait(driver, delai).until(EC.visibility_of_element_located(locator))


def attendre_titre(driver, texte, delai=10):
    WebDriverWait(driver, delai).until(EC.text_to_be_present_in_element(TITRE, texte))


def bouton(driver, texte):
    return attendre(driver, (By.XPATH, f"//button[normalize-space()='{texte}']"))


def remplir_formulaire(driver, email, mot_de_passe):
    attendre(driver, CHAMP_EMAIL).send_keys(email)
    driver.find_element(*CHAMP_MOT_DE_PASSE).send_keys(mot_de_passe)


def message_erreur(driver, delai=10):
    return attendre(driver, (By.CSS_SELECTOR, "form div.text-red-600"), delai).text


def email_unique():
    return f"ui-{uuid.uuid4().hex[:8]}@example.com"


def creer_utilisateur_via_api(email):
    reponse = requests.post(
        f"{API_URL}/auth/jwt/register",
        json={"email": email, "password": MOT_DE_PASSE},
        timeout=10,
    )
    assert reponse.status_code == 201


def se_connecter_via_interface(driver, email):
    driver.get(FRONT_URL)
    attendre_titre(driver, "Connexion")
    remplir_formulaire(driver, email, MOT_DE_PASSE)
    bouton(driver, "Se connecter").click()
    bouton(driver, "Camions")  # la barre de navigation apparaît après la connexion


def test_page_de_connexion_s_affiche(driver):
    driver.get(FRONT_URL)
    attendre_titre(driver, "Connexion")
    assert attendre(driver, CHAMP_EMAIL).is_displayed()
    assert attendre(driver, CHAMP_MOT_DE_PASSE).is_displayed()
    assert bouton(driver, "Se connecter").is_displayed()


def test_bouton_creer_un_compte(driver):
    driver.get(FRONT_URL)
    bouton(driver, "Créer un compte").click()
    attendre_titre(driver, "Créer un compte")
    assert bouton(driver, "Créer le compte").is_displayed()


def test_connexion_avec_mauvais_identifiants(driver):
    driver.get(FRONT_URL)
    attendre_titre(driver, "Connexion")
    remplir_formulaire(driver, "inconnu@example.com", "mauvais-mot-de-passe")
    bouton(driver, "Se connecter").click()
    assert "Identifiants invalides" in message_erreur(driver)


def test_connexion_valide_affiche_la_navigation(driver):
    email = email_unique()
    creer_utilisateur_via_api(email)
    se_connecter_via_interface(driver, email)
    assert driver.execute_script("return localStorage.getItem('token')")
    for texte in ("Camions", "Livraisons", "Chauffeurs", "Maintenance", "Profil"):
        assert bouton(driver, texte).is_displayed()


def test_deconnexion_ramene_a_la_page_de_connexion(driver):
    email = email_unique()
    creer_utilisateur_via_api(email)
    se_connecter_via_interface(driver, email)
    bouton(driver, "Profil").click()
    bouton(driver, "Se déconnecter").click()
    attendre_titre(driver, "Connexion")
    assert driver.execute_script("return localStorage.getItem('token')") is None

    



def test_inscription_via_l_interface(driver):
    driver.get(FRONT_URL)
    bouton(driver, "Créer un compte").click()
    attendre_titre(driver, "Créer un compte")
    remplir_formulaire(driver, email_unique(), MOT_DE_PASSE)
    bouton(driver, "Créer le compte").click()
    try:
        # après une inscription réussie, l'application revient à la page de connexion
        attendre_titre(driver, "Connexion")
    except TimeoutException:
        erreurs = driver.find_elements(By.CSS_SELECTOR, "form div.text-red-600")
        affiche = erreurs[0].text if erreurs else "aucun message"
        pytest.fail(f"Inscription non aboutie. Message affiché : {affiche}")