import sys
import traceback

def excepthook(type, value, tb):
    traceback.print_exception(type, value, tb)
sys.excepthook = excepthook

import os
from fastapi import FastAPI, Request, status
from fastapi.security import OAuth2PasswordBearer
from passlib.context import CryptContext
from fastapi.responses import JSONResponse
from fastapi_users import FastAPIUsers
from fastapi_users.authentication.strategy.jwt import JWTStrategy
from fastapi_users.authentication.transport.bearer import BearerTransport
from fastapi_users.authentication import AuthenticationBackend
from fastapi_users.db import BeanieUserDatabase
from beanie import Document, init_beanie
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import EmailStr
from typing import Optional
import uuid
import os

from fastapi_users.manager import BaseUserManager
from fastapi_users.exceptions import UserAlreadyExists, UserNotExists, InvalidPasswordException
from fastapi_users_db_beanie import BeanieBaseUser, BeanieUserDatabase

SECRET = os.getenv("SECRET", "SUPERSECRET")  # À personnaliser en prod

# Modèle utilisateur Beanie
from beanie import PydanticObjectId

class User(BeanieBaseUser, Document):
    nom: Optional[str] = None
    prenom: Optional[str] = None
    role: Optional[str] = None


from fastapi_users.schemas import BaseUser, CreateUpdateDictModel
from pydantic import EmailStr

from pydantic import validator

class UserRead(BaseUser):
    id: str
    email: EmailStr
    is_active: bool
    is_superuser: bool
    is_verified: bool
    nom: Optional[str] = None
    prenom: Optional[str] = None
    role: Optional[str] = None
    
    @validator('id', pre=True, always=True)
    def str_id(cls, v):
        return str(v)
    class Config:
        orm_mode = True

class UserCreate(CreateUpdateDictModel):
    email: EmailStr
    password: str
    nom: Optional[str] = None
    prenom: Optional[str] = None
    role: Optional[str] = None

    @validator('email', pre=True, always=True)
    def email_validator(cls, v):
        return str(v)
    class Config:
        orm_mode = True

class UserUpdate(CreateUpdateDictModel):
    email: EmailStr | None = None
    password: str | None = None
    nom: Optional[str] = None
    prenom: Optional[str] = None
    role: Optional[str] = None

    @validator('email', pre=True, always=True)
    def email_validator(cls, v):
        if v is None:
            return None
        return str(v)
    class Config:
        orm_mode = True

# User database
async def get_user_db():
    yield BeanieUserDatabase(User)

# User manager provider moderne
from fastapi import Depends
async def get_user_manager(user_db=Depends(get_user_db)):
    yield UserManager(user_db)

# User manager
from bson import ObjectId
class UserManager(BaseUserManager[User, User]):
    user_db_model = User
    reset_password_token_secret = SECRET
    verification_token_secret = SECRET

    def parse_id(self, value: str) -> ObjectId:
        return ObjectId(value)

    async def on_after_register(self, user: User, request=None):
        print(f"Utilisateur enregistré: {user.id}")

    async def validate_password(self, password: str, user: User) -> None:
        if len(password) < 8:
            raise InvalidPasswordException("Le mot de passe doit contenir au moins 8 caractères.")

    async def create(self, user_create: User, safe: bool = False, request=None):
        try:
            return await super().create(user_create, safe, request)
        except UserAlreadyExists:
            raise UserAlreadyExists("Un utilisateur avec cet e-mail existe déjà.")

bearer_transport = BearerTransport(tokenUrl="auth/jwt/login")

def get_jwt_strategy():
    return JWTStrategy(secret=SECRET, lifetime_seconds=3600)

auth_backend = AuthenticationBackend(
    name="jwt",
    transport=bearer_transport,
    get_strategy=get_jwt_strategy,
)

fastapi_users = FastAPIUsers(
    get_user_manager,
    [auth_backend],
)

from fastapi.openapi.utils import get_openapi

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="API Auth Gestion Camions")

# Autoriser le front-end React (localhost:5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
        }
    }
    for path in openapi_schema["paths"].values():
        for method in path.values():
            method.setdefault("security", []).append({"BearerAuth": []})
    app.openapi_schema = openapi_schema
    return app.openapi_schema

app.openapi = custom_openapi

# Route personnalisée pour /auth/users/me
@app.get("/auth/users/me", response_model=UserRead, tags=["users"])
def read_current_user(user: User = Depends(fastapi_users.current_user())):
    user_dict = user.dict()
    user_dict["id"] = str(user.id)
    return UserRead(**user_dict)

# Route de modification de profil
from fastapi import Body
@app.put("/profil", response_model=UserRead, tags=["users"])
async def update_profile(
    user_update: UserUpdate = Body(...),
    user: User = Depends(fastapi_users.current_user())
):
    for field, value in user_update.dict(exclude_unset=True).items():
        setattr(user, field, value)
    await user.save()
    user_dict = user.dict()
    user_dict["id"] = str(user.id)
    return UserRead(**user_dict)

# Route de suppression de profil
@app.delete("/profil", tags=["users"])
async def delete_profile(user: User = Depends(fastapi_users.current_user())):
    await user.delete()
    return {"message": "Compte supprimé avec succès"}

# Middleware pour logger toutes les exceptions non gérées
from fastapi import Request
import logging

@app.middleware("http")
async def catch_exceptions_middleware(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception as e:
        logging.exception("Unhandled exception: %s", e)
        raise

from camion_model import Camion
from itineraire_model import Itineraire, GPSPoint
from chauffeur_model import Chauffeur, Permis, Certification, Disponibilite
from livraison_model import Livraison
from maintenance_model import Maintenance, Entretien, Reparation

@app.on_event("startup")
async def on_startup():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    await init_beanie(database=client["gestion_camions"], document_models=[User, Camion, Itineraire, Chauffeur, Livraison, Maintenance])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/token")
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def get_current_user(token: str = Depends(oauth2_scheme)):
    import jwt
    from beanie import PydanticObjectId
    from fastapi import Request
    SECRET_KEY = "secret"  # À sécuriser !
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token invalide")
        return user_id
    except Exception:
        raise HTTPException(status_code=401, detail="Token invalide")

@app.get("/profil", tags=["profil"])
async def get_profil(token: str = Depends(oauth2_scheme)):
    user_id = get_current_user(token)
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    return user

@app.patch("/profil", tags=["profil"])
async def update_profil(data: dict, token: str = Depends(oauth2_scheme)):
    user_id = get_current_user(token)
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    if "email" in data and data["email"]:
        user.email = data["email"]
    if "telephone" in data:
        user.telephone = data["telephone"]
    if "password" in data and data["password"]:
        user.hashed_password = pwd_context.hash(data["password"])
    await user.save()
    return user

# --- Microservice Gestion des Chauffeurs ---
from fastapi import HTTPException
from typing import List

@app.post("/chauffeurs", response_model=Chauffeur, tags=["chauffeurs"])
async def creer_chauffeur(chauffeur: Chauffeur):
    await chauffeur.create()
    return chauffeur

@app.get("/chauffeurs", response_model=List[Chauffeur], tags=["chauffeurs"])
async def lister_chauffeurs():
    return await Chauffeur.find_all().to_list()

@app.get("/chauffeur/{chauffeur_id}", response_model=Chauffeur, tags=["chauffeurs"])
async def get_chauffeur(chauffeur_id: str):
    ch = await Chauffeur.get(chauffeur_id)
    if not ch:
        raise HTTPException(status_code=404, detail="Chauffeur non trouvé")
    return ch

@app.put("/chauffeur/{chauffeur_id}/disponibilites", response_model=Chauffeur, tags=["chauffeurs"])
async def maj_disponibilites(chauffeur_id: str, dispos: List[Disponibilite]):
    ch = await Chauffeur.get(chauffeur_id)
    if not ch:
        raise HTTPException(status_code=404, detail="Chauffeur non trouvé")
    ch.disponibilites = dispos
    await ch.save()
    return ch

@app.put("/chauffeur/{chauffeur_id}/permis", response_model=Chauffeur, tags=["chauffeurs"])
async def maj_permis(chauffeur_id: str, permis: List[Permis]):
    ch = await Chauffeur.get(chauffeur_id)
    if not ch:
        raise HTTPException(status_code=404, detail="Chauffeur non trouvé")
    ch.permis = permis
    await ch.save()
    return ch

@app.put("/chauffeur/{chauffeur_id}/certifications", response_model=Chauffeur, tags=["chauffeurs"])
async def maj_certifications(chauffeur_id: str, certifications: List[Certification]):
    ch = await Chauffeur.get(chauffeur_id)
    if not ch:
        raise HTTPException(status_code=404, detail="Chauffeur non trouvé")
    ch.certifications = certifications
    await ch.save()
    return ch

# --- Microservice Maintenance et Réparations ---
from datetime import timedelta

@app.post("/maintenance", response_model=Maintenance, tags=["maintenance"])
async def creer_maintenance(maintenance: Maintenance):
    await maintenance.create()
    return maintenance

@app.get("/maintenance/{camion_id}", response_model=Maintenance, tags=["maintenance"])
async def get_maintenance(camion_id: str):
    dossier = await Maintenance.find_one(Maintenance.camion_id == camion_id)
    if not dossier:
        raise HTTPException(status_code=404, detail="Dossier maintenance non trouvé")
    return dossier

@app.put("/maintenance/{camion_id}/entretien", response_model=Maintenance, tags=["maintenance"])
async def maj_entretien(camion_id: str, entretien: Entretien):
    dossier = await Maintenance.find_one(Maintenance.camion_id == camion_id)
    if not dossier:
        raise HTTPException(status_code=404, detail="Dossier maintenance non trouvé")
    # Ajoute ou met à jour l'entretien (par date_prevue/type)
    for i, e in enumerate(dossier.entretiens):
        if e.type == entretien.type and e.date_prevue == entretien.date_prevue:
            dossier.entretiens[i] = entretien
            break
    else:
        dossier.entretiens.append(entretien)
    await dossier.save()
    return dossier

@app.delete("/maintenance/{camion_id}/entretien", response_model=Maintenance, tags=["maintenance"])
async def supprimer_entretien(camion_id: str, type: str, date_prevue: str):
    dossier = await Maintenance.find_one(Maintenance.camion_id == camion_id)
    if not dossier:
        raise HTTPException(status_code=404, detail="Dossier maintenance non trouvé")
    dossier.entretiens = [e for e in dossier.entretiens if not (e.type == type and str(e.date_prevue) == date_prevue)]
    await dossier.save()
    return dossier

@app.put("/maintenance/{camion_id}/reparation", response_model=Maintenance, tags=["maintenance"])
async def ajouter_reparation(camion_id: str, reparation: Reparation):
    dossier = await Maintenance.find_one(Maintenance.camion_id == camion_id)
    if not dossier:
        raise HTTPException(status_code=404, detail="Dossier maintenance non trouvé")
    dossier.reparations.append(reparation)
    await dossier.save()
    return dossier

@app.delete("/maintenance/{camion_id}/reparation", response_model=Maintenance, tags=["maintenance"])
async def supprimer_reparation(camion_id: str, description: str, date: str):
    dossier = await Maintenance.find_one(Maintenance.camion_id == camion_id)
    if not dossier:
        raise HTTPException(status_code=404, detail="Dossier maintenance non trouvé")
    dossier.reparations = [r for r in dossier.reparations if not (r.description == description and str(r.date) == date)]
    await dossier.save()
    return dossier

@app.get("/maintenance/notifications/prochaines", response_model=list, tags=["maintenance"])
async def entretiens_a_venir():
    from datetime import datetime
    now = datetime.utcnow()
    soon = now + timedelta(days=15)
    dossiers = await Maintenance.find_all().to_list()
    alertes = []
    for dossier in dossiers:
        for entretien in dossier.entretiens:
            if not entretien.realise and now <= entretien.date_prevue <= soon:
                alertes.append({
                    "camion_id": dossier.camion_id,
                    "type": entretien.type,
                    "date_prevue": entretien.date_prevue
                })
    return alertes

# --- Microservice Gestion des Livraisons ---
from fastapi import Body
from typing import Optional

@app.post("/livraisons", response_model=Livraison, tags=["livraisons"])
async def creer_livraison(livraison: Livraison):
    await livraison.create()
    return livraison

@app.get("/livraisons", response_model=List[Livraison], tags=["livraisons"])
async def lister_livraisons():
    return await Livraison.find_all().to_list()

@app.get("/livraison/{livraison_id}", response_model=Livraison, tags=["livraisons"])
async def get_livraison(livraison_id: str):
    liv = await Livraison.get(livraison_id)
    if not liv:
        raise HTTPException(status_code=404, detail="Livraison non trouvée")
    return liv

@app.put("/livraison/{livraison_id}/assigner_camion", response_model=Livraison, tags=["livraisons"])
async def assigner_camion(livraison_id: str, camion_id: str = Body(...), chauffeur_id: Optional[str] = Body(None)):
    liv = await Livraison.get(livraison_id)
    if not liv:
        raise HTTPException(status_code=404, detail="Livraison non trouvée")
    liv.camion_id = camion_id
    if chauffeur_id:
        liv.chauffeur_id = chauffeur_id
    await liv.save()
    return liv

from pydantic import BaseModel

class StatutBody(BaseModel):
    statut: str

@app.put("/livraison/{livraison_id}/statut", response_model=Livraison, tags=["livraisons"])
async def changer_statut(livraison_id: str, body: StatutBody):
    liv = await Livraison.get(livraison_id)
    if not liv:
        raise HTTPException(status_code=404, detail="Livraison non trouvée")
    liv.statut = body.statut
    await liv.save()
    return liv

# --- Microservice Suivi des Itinéraires ---
from fastapi import Body
from datetime import datetime
from typing import List

from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

@app.get("/itineraire", tags=["itineraire"])
async def lister_itineraires():
    res = []
    for itin in await Itineraire.find_all().to_list():
        d = itin.dict()
        d["id"] = str(d.pop("_id")) if "_id" in d else None
        res.append(d)
    return res

class GPSPointCreate(BaseModel):
    latitude: float
    longitude: float
    timestamp: datetime

class ItineraireCreate(BaseModel):
    camion_id: str
    depart: str
    arrivee: str
    date_depart: datetime
    chauffeur_id: Optional[str] = None
    date_prevue: Optional[datetime] = None
    date_arrivee: Optional[datetime] = None
    points_gps: Optional[List[GPSPointCreate]] = None
    statut: Optional[str] = None
    retard: Optional[bool] = None

@app.post("/itineraire", response_model=Itineraire, tags=["itineraire"])
async def creer_itineraire(data: ItineraireCreate):
    itineraire = Itineraire(**data.dict())
    await itineraire.create()
    return itineraire

@app.post("/itineraire/{itineraire_id}/gps", response_model=Itineraire, tags=["itineraire"])
async def ajouter_point_gps(itineraire_id: str, point: GPSPoint):
    itin = await Itineraire.get(itineraire_id)
    if not itin:
        raise HTTPException(status_code=404, detail="Itinéraire non trouvé")
    itin.points_gps.append(point)
    await itin.save()
    return itin

from pydantic import BaseModel

class DateArriveeBody(BaseModel):
    date_arrivee: datetime

@app.put("/itineraire/{itineraire_id}/terminer", response_model=Itineraire, tags=["itineraire"])
async def terminer_itineraire(itineraire_id: str, body: DateArriveeBody):
    itin = await Itineraire.get(itineraire_id)
    if not itin:
        raise HTTPException(status_code=404, detail="Itinéraire non trouvé")
    itin.date_arrivee = body.date_arrivee
    itin.statut = "terminé"
    # Détection de retard
    if itin.date_prevue and itin.date_arrivee and itin.date_arrivee > itin.date_prevue:
        itin.retard = True
    else:
        itin.retard = False
    await itin.save()
    return itin

@app.get("/itineraire/historique/{camion_id}", response_model=List[Itineraire], tags=["itineraire"])
async def historique_itineraires(camion_id: str):
    itins = await Itineraire.find(Itineraire.camion_id == camion_id).to_list()
    res = []
    for itin in itins:
        itin_dict = itin.dict()
        itin_dict["id"] = str(itin_dict.pop("_id")) if "_id" in itin_dict else None
        res.append(itin_dict)
    return res

# --- Microservice Ajout Entretien/Réparation Maintenance ---
from maintenance_model import Maintenance, Entretien, Reparation
from fastapi import HTTPException

@app.post("/maintenance/{maintenance_id}/entretien", response_model=Maintenance, tags=["maintenance"])
async def ajouter_entretien(maintenance_id: str, entretien: Entretien):
    fiche = await Maintenance.get(maintenance_id)
    if not fiche:
        raise HTTPException(status_code=404, detail="Fiche maintenance non trouvée")
    fiche.entretiens.append(entretien)
    await fiche.save()
    return fiche

@app.post("/maintenance/{maintenance_id}/reparation", response_model=Maintenance, tags=["maintenance"])
async def ajouter_reparation(maintenance_id: str, reparation: Reparation):
    fiche = await Maintenance.get(maintenance_id)
    if not fiche:
        raise HTTPException(status_code=404, detail="Fiche maintenance non trouvée")
    fiche.reparations.append(reparation)
    await fiche.save()
    return fiche

# --- Microservice Gestion des Camions ---
from fastapi import HTTPException
from typing import List

@app.post("/camions", response_model=Camion, tags=["camions"])
async def ajouter_camion(camion: Camion):
    await camion.create()
    return camion

from chauffeur_model import Chauffeur
from typing import Any

@app.get("/camions", tags=["camions"])
async def lister_camions():
    camions = await Camion.find_all().to_list()
    result = []
    for camion in camions:
        camion_dict = camion.dict()
        # Ajoute un champ 'id' pour le frontend
        camion_dict["id"] = str(camion_dict.get("_id", ""))
        chauffeur_info = None
        if camion.chauffeur_id:
            if is_valid_objectid(camion.chauffeur_id):
                chauffeur = await Chauffeur.get(PydanticObjectId(camion.chauffeur_id))
            else:
                # Try to match by name if chauffeur_id is not an ObjectId
                parts = str(camion.chauffeur_id).split()
                chauffeur = None
                if len(parts) >= 2:
                    prenom = parts[0]
                    nom = " ".join(parts[1:])
                    from beanie.operators import Eq, Or, And
                    chauffeur = await Chauffeur.find(
                        Or(
                            And(Eq(Chauffeur.prenom, prenom), Eq(Chauffeur.nom, nom)),
                            And(Eq(Chauffeur.prenom, nom), Eq(Chauffeur.nom, prenom))
                        )
                    ).first_or_none()
                # Debug print
                print(f"DEBUG: camion_id={camion.id if hasattr(camion, 'id') else camion._id}, chauffeur_id={camion.chauffeur_id}, matched_chauffeur={chauffeur.nom if chauffeur else None} {chauffeur.prenom if chauffeur else None}")
            if chauffeur:
                chauffeur_info = {
                    "nom": chauffeur.nom,
                    "prenom": chauffeur.prenom
                }
        camion_dict["chauffeur"] = chauffeur_info
        result.append(camion_dict)
    return result

@app.get("/camions/{camion_id}", response_model=Camion, tags=["camions"])
async def recuperer_camion(camion_id: str):
    if not is_valid_objectid(camion_id):
        raise HTTPException(status_code=400, detail="Identifiant de camion invalide")
    camion = await Camion.get(PydanticObjectId(camion_id))
    if not camion:
        raise HTTPException(status_code=404, detail="Camion non trouvé")
    return camion

from beanie import PydanticObjectId

@app.put("/camions/{camion_id}", response_model=Camion, tags=["camions"])
async def modifier_camion(camion_id: str, data: Camion):
    try:
        obj_id = PydanticObjectId(camion_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Identifiant de camion invalide")
    camion = await Camion.get(obj_id)
    if not camion:
        raise HTTPException(status_code=404, detail="Camion non trouvé")
    for field, value in data.dict(exclude_unset=True).items():
        setattr(camion, field, value)
    await camion.save()
    return camion

@app.delete("/camions/{camion_id}", tags=["camions"])
async def supprimer_camion(camion_id: str):
    try:
        obj_id = PydanticObjectId(camion_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Identifiant de camion invalide")
    camion = await Camion.get(obj_id)
    if not camion:
        raise HTTPException(status_code=404, detail="Camion non trouvé")
    await camion.delete()
    return {"message": "Camion supprimé avec succès"}

# --- Route de modification de chauffeur ---
from fastapi import Body

from beanie import PydanticObjectId
import re

def is_valid_objectid(oid):
    return isinstance(oid, str) and re.fullmatch(r"[0-9a-fA-F]{24}", oid)

from pydantic import BaseModel

from typing import List, Optional
from datetime import datetime

class ChauffeurUpdate(BaseModel):
    nom: Optional[str] = None
    prenom: Optional[str] = None
    email: Optional[str] = None
    telephone: Optional[str] = None
    permis: Optional[List[dict]] = None
    certifications: Optional[List[dict]] = None
    disponibilites: Optional[List[dict]] = None

@app.put("/chauffeurs/{chauffeur_id}")
async def modifier_chauffeur(chauffeur_id: str, data: ChauffeurUpdate):
    if not is_valid_objectid(chauffeur_id):
        raise HTTPException(status_code=400, detail="Identifiant de chauffeur invalide")
    chauffeur = await Chauffeur.get(PydanticObjectId(chauffeur_id))
    if not chauffeur:
        raise HTTPException(status_code=404, detail="Chauffeur non trouvé")
    update_data = data.dict(exclude_unset=True)
    for field, value in update_data.items():
        # Ignore '_id' and any field not present on the model
        if field == '_id' or not hasattr(chauffeur, field):
            continue
        setattr(chauffeur, field, value)
    await chauffeur.save()
    return chauffeur

# Gestion des erreurs personnalisées en français
def custom_error_handler(exc_class, message_fr, status_code=status.HTTP_400_BAD_REQUEST):
    async def handler(request: Request, exc):
        return JSONResponse(status_code=status_code, content={"detail": message_fr})
    return handler

app.add_exception_handler(UserAlreadyExists, custom_error_handler(UserAlreadyExists, "Un utilisateur avec cet e-mail existe déjà."))
app.add_exception_handler(InvalidPasswordException, custom_error_handler(InvalidPasswordException, "Le mot de passe est invalide (au moins 8 caractères)."))
app.add_exception_handler(UserNotExists, custom_error_handler(UserNotExists, "Aucun utilisateur trouvé avec cet e-mail."))

# Auth routes
app.include_router(
    fastapi_users.get_auth_router(auth_backend),
    prefix="/auth/jwt",
    tags=["auth"]
)
app.include_router(
    fastapi_users.get_register_router(UserRead, UserCreate),
    prefix="/auth/jwt",
    tags=["auth"]
)
app.include_router(
    fastapi_users.get_users_router(UserRead, UserUpdate),
    prefix="/auth/users",
    tags=["users"]
)

# Route de test pour profil utilisateur
from fastapi import Depends
from fastapi_users import FastAPIUsers
from fastapi_users.authentication import Authenticator

# --- Endpoint pour lister tous les itinéraires ---
from itineraire_model import Itineraire
from beanie import PydanticObjectId
from fastapi import HTTPException

@app.get("/itineraires", tags=["itineraire"])
async def lister_itineraires():
    return await Itineraire.find_all().to_list()

@app.put("/itineraire/{itineraire_id}", tags=["itineraire"])
async def modifier_itineraire(itineraire_id: str, data: dict):
    try:
        obj_id = PydanticObjectId(itineraire_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Identifiant d'itinéraire invalide")
    itineraire = await Itineraire.get(obj_id)
    if not itineraire:
        raise HTTPException(status_code=404, detail="Itinéraire non trouvé")
    for field, value in data.items():
        if field == "_id" or not hasattr(itineraire, field):
            continue
        setattr(itineraire, field, value)
    await itineraire.save()
    return itineraire

@app.delete("/itineraire/{itineraire_id}", tags=["itineraire"])
async def supprimer_itineraire(itineraire_id: str):
    try:
        obj_id = PydanticObjectId(itineraire_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Identifiant d'itinéraire invalide")
    itineraire = await Itineraire.get(obj_id)
    if not itineraire:
        raise HTTPException(status_code=404, detail="Itinéraire non trouvé")
    await itineraire.delete()
    return {"message": "Itinéraire supprimé avec succès"}

@app.get("/profil", response_model=UserRead, tags=["users"])
def read_profile(user: User = Depends(fastapi_users.current_user())):
    import logging
    logging.warning(f"user: {user}")
    user_dict = user.dict()
    logging.warning(f"user.dict(): {user_dict}")
    user_dict["id"] = str(user.id)
    return UserRead(**user_dict)
