from typing import Optional, List
from pydantic import BaseModel, Field
from datetime import datetime
from beanie import Document

class Entretien(BaseModel):
    type: str  # vidange, contrôle technique, révision...
    date_prevue: datetime
    commentaire: Optional[str] = None
    realise: bool = False
    date_realisation: Optional[datetime] = None

class Reparation(BaseModel):
    description: str
    date: datetime
    cout: Optional[float] = None
    commentaire: Optional[str] = None

class Maintenance(Document):
    camion_id: str
    entretiens: List[Entretien] = []
    reparations: List[Reparation] = []
    notifications_envoyees: List[str] = []  # dates des notifications déjà envoyées
    date_creation: datetime = Field(default_factory=datetime.utcnow)
