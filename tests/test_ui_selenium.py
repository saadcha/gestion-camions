import os
import uuid

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

FRONT_URL = os.getenv("FRONT_URL", "http://localhost:5173")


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


def attendre_message(driver, delai=10):
    WebDriverWait(driver, delai).until(
        lambda d: d.find_element(By.CSS_SELECTOR, "form p").text != ""
    )
    return driver.find_element(By.CSS_SELECTOR, "form p").text


def remplir_formulaire(driver, email, mot_de_passe):
    driver.find_element(By.CSS_SELECTOR, "input[type='email']").send_keys(email)
    driver.find_element(By.CSS_SELECTOR, "input[type='password']").send_keys(mot_de_passe)
    driver.find_element(By.CSS_SELECTOR, "form button").click()


def test_page_de_connexion_s_affiche(driver):
    driver.get(FRONT_URL)
    assert attendre(driver, (By.CSS_SELECTOR, "form h2")).text == "Connexion"
    assert driver.find_element(By.CSS_SELECTOR, "input[type='email']").is_displayed()
    assert driver.find_element(By.CSS_SELECTOR, "input[type='password']").is_displayed()
    assert driver.find_element(By.CSS_SELECTOR, "form button").text == "Se connecter"


def test_lien_creer_un_compte(driver):
    driver.get(FRONT_URL)
    attendre(driver, (By.LINK_TEXT, "Créer un compte")).click()
    WebDriverWait(driver, 10).until(EC.url_contains("/inscription"))
    assert attendre(driver, (By.CSS_SELECTOR, "form h2")).text == "Inscription"


def test_connexion_avec_mauvais_identifiants(driver):
    driver.get(FRONT_URL)
    attendre(driver, (By.CSS_SELECTOR, "form"))
    remplir_formulaire(driver, "inconnu@example.com", "mauvais-mot-de-passe")
    assert "Erreur d'authentification" in attendre_message(driver)

@pytest.mark.xfail(reason="BUG : l'inscription échoue (voir Issue #3)", strict=True)
def test_inscription_avec_un_nouvel_email(driver):
    driver.get(f"{FRONT_URL}/inscription")
    attendre(driver, (By.CSS_SELECTOR, "form"))
    email = f"test-{uuid.uuid4().hex[:8]}@example.com"
    remplir_formulaire(driver, email, "MotDePasse123!")
    assert "Inscription réussie" in attendre_message(driver)