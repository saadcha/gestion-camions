from typing import List, Optional
from pydantic import BaseModel, Field
from datetime import datetime
from beanie import Document

class Permis(BaseModel):
    type: str
    date_expiration: Optional[datetime] = None

class Certification(BaseModel):
    nom: str
    date_obtention: Optional[datetime] = None
    date_expiration: Optional[datetime] = None

class Disponibilite(BaseModel):
    debut: datetime
    fin: datetime

class Chauffeur(Document):
    nom: str
    prenom: str
    email: str
    telephone: str
    statut: str = Field(default="actif")  # 'actif', 'inactif', 'suspendu'
    permis: List[Permis] = []
    certifications: List[Certification] = []
    disponibilites: List[Disponibilite] = []
    date_creation: datetime = Field(default_factory=datetime.utcnow)
