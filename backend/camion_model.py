from beanie import Document
from pydantic import Field
from typing import Optional, Literal

class Camion(Document):
    marque: str = Field(..., description="Marque du camion")
    modele: str = Field(..., description="Modèle du camion")
    capacite: float = Field(..., description="Capacité en tonnes")
    etat: Literal['en service', 'en réparation', 'hors service'] = Field('en service', description="État du camion")
    chauffeur_id: Optional[str] = Field(None, description="ID du chauffeur associé")
    immatriculation: str = Field(..., description="Numéro d'immatriculation")
    annee: Optional[int] = Field(None, description="Année de mise en circulation")

    class Settings:
        name = "camions"

    class Config:
        schema_extra = {
            "example": {
                "marque": "Renault",
                "modele": "T High",
                "capacite": 18.0,
                "etat": "en service",
                "chauffeur_id": None,
                "immatriculation": "AB-123-CD",
                "annee": 2021
            }
        }
