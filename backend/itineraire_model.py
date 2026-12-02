from typing import List, Optional
from pydantic import BaseModel, Field
from datetime import datetime
from beanie import Document

class GPSPoint(BaseModel):
    latitude: float
    longitude: float
    timestamp: datetime

class Itineraire(Document):
    camion_id: str
    chauffeur_id: Optional[str]
    depart: str
    arrivee: str
    date_depart: datetime
    date_prevue: Optional[datetime] = None  # Date d'arrivée prévue
    date_arrivee: Optional[datetime] = None
    points_gps: List[GPSPoint] = []
    statut: str = "en cours"  # ou "terminé", "retard"
    retard: Optional[bool] = False
