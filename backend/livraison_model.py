from typing import Optional
from pydantic import BaseModel, Field
from datetime import datetime
from beanie import Document

class Livraison(Document):
    client: str
    adresse: str
    date_livraison: datetime
    statut: str = "en cours"  # en cours, livré, annulé
    camion_id: Optional[str] = None
    chauffeur_id: Optional[str] = None
    ordre_transport: Optional[str] = None
    date_creation: datetime = Field(default_factory=datetime.utcnow)
