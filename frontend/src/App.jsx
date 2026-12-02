import React, { useState, useEffect } from "react";
import Login from "./Login";
import Register from "./Register";
import Camions from "./Camions";
import Livraisons from "./Livraisons";
import Chauffeurs from "./Chauffeurs";
import Maintenance from "./Maintenance";
import Navbar from "./Navbar";

import { FloatingInput, PasswordStrengthBar } from "./ProfilFormElements";
import { UserIcon, EnvelopeIcon, PhoneIcon, KeyIcon } from "@heroicons/react/24/outline";

function Profil({ token, onLogout, onGoToCamions }) {
  const [profilLocal, setProfilLocal] = useState(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ email: "", telephone: "", password: "" });
  const [avatar, setAvatar] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function fetchProfil() {
      try {
        const response = await fetch("http://localhost:8000/auth/users/me", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });
        if (!response.ok) {
          throw new Error("Impossible de récupérer le profil");
        }
        const data = await response.json();
        setProfilLocal(data);
        setForm({ email: data.email || "", telephone: data.telephone || "", password: "" });
        
      } catch (err) {
        setError(err.message);
      }
    }
    fetchProfil();
  }, [token]);

  if (error) {
    return (
      <div className="p-8 text-center text-red-600">
        {error}
        <br />
        <button
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded"
          onClick={() => {
            localStorage.removeItem("token");
            window.location.reload();
          }}
        >
          Retour à la connexion
        </button>
      </div>
    );
  }
  if (!profilLocal) return <div className="p-8 text-center">Chargement du profil...</div>;

  return (
    <div className="max-w-lg mx-auto bg-white shadow p-8 rounded mt-12">
      <h2 className="text-xl font-bold mb-4">Profil</h2>
      {error && <div className="text-red-600">{error}</div>}
      {success && <div className="text-green-600">{success}</div>}
      <div className="flex flex-col items-center mb-6">
        <div className="relative mb-2">
          <img src={avatarUrl || "https://ui-avatars.com/api/?name="+encodeURIComponent(profilLocal.email)} alt="avatar" className="w-24 h-24 rounded-full border-4 border-blue-200 shadow" />
          <label className="absolute bottom-0 right-0 bg-blue-600 text-white rounded-full p-1 cursor-pointer hover:bg-blue-700 transition">
            <input type="file" accept="image/*" className="hidden" onChange={e=>{
              if (e.target.files && e.target.files[0]) {
                setAvatar(e.target.files[0]);
                setAvatarUrl(URL.createObjectURL(e.target.files[0]));
              }
            }} />
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </label>
        </div>
        <div className="flex flex-col items-center gap-2 mb-2">
          <div className="text-lg font-semibold text-gray-800">
            {profilLocal.nom && profilLocal.prenom ? `${profilLocal.nom} ${profilLocal.prenom}` : profilLocal.nom ? profilLocal.nom : profilLocal.prenom ? profilLocal.prenom : "Utilisateur"}
          </div>
          <div className="text-sm text-gray-500">
            Rôle : {profilLocal.is_superuser ? "Admin" : profilLocal.role ? profilLocal.role : "Utilisateur"}
          </div>
          <div className="flex gap-2 mt-1">
            <span className={`px-2 py-1 rounded text-xs font-bold ${profilLocal.is_active ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}`}>{profilLocal.is_active ? "Actif" : "Inactif"}</span>
            <span className={`px-2 py-1 rounded text-xs font-bold ${profilLocal.is_verified ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>{profilLocal.is_verified ? "Vérifié" : "Non vérifié"}</span>
          </div>
        </div>
      </div>
      {!edit ? (
        <div className="mb-4 space-y-2">
          <div className="flex items-center gap-2"><EnvelopeIcon className="h-5 w-5 text-gray-400" /> <span>{profilLocal.email}</span></div>
          <div className="flex items-center gap-2"><PhoneIcon className="h-5 w-5 text-gray-400" /> <span>{profilLocal.telephone || <span className="italic">Non renseigné</span>}</span></div>
          <button className="mt-4 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition font-semibold" onClick={()=>setEdit(true)}>Modifier mes informations</button>
          <button className="mt-2 w-full bg-red-600 text-white py-2 rounded hover:bg-red-700 transition font-semibold" onClick={onLogout}>Se déconnecter</button>
          <button className="mt-2 w-full bg-gray-200 text-gray-700 py-2 rounded hover:bg-gray-300 transition font-semibold border border-gray-300" onClick={()=>setShowDelete(true)}>Supprimer mon compte</button>
          {showDelete && (
            <div className="mt-4 bg-red-50 border border-red-200 p-4 rounded text-center">
              <p className="mb-2 text-red-700">Confirmer la suppression de votre compte ?</p>
              <button className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 mr-2" onClick={async()=>{/* TODO: appel API suppression */ alert('Suppression à implémenter'); setShowDelete(false);}}>Oui, supprimer</button>
              <button className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500" onClick={()=>setShowDelete(false)}>Annuler</button>
            </div>
          )}
        </div>
      ) : (
        <form className="mb-4" onSubmit={async e => {
          e.preventDefault();
          setError(""); setSuccess("");
          try {
            // PATCH /profil (à adapter côté backend si besoin)
            const res = await fetch("http://localhost:8000/auth/users/me", {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify({ email: form.email, telephone: form.telephone, password: form.password })
            });
            if (!res.ok) throw new Error("Erreur lors de la mise à jour");
            setSuccess("Profil mis à jour !");
            setEdit(false);
            setForm(f => ({ ...f, password: "" }));
            // Recharger le profil
            const data = await res.json();
            setProfilLocal(data);
            
          } catch (err) {
            setError(err.message || "Erreur inconnue");
          }
        }}>
          <div className="flex flex-col gap-2 w-full">
            <div>
              <label className="font-semibold">Nom :</label>
              <input className="w-full border rounded p-2 mb-2" value={form.nom || ''} onChange={e=>setForm({...form, nom:e.target.value})} />
            </div>
            <div>
              <label className="font-semibold">Prénom :</label>
              <input className="w-full border rounded p-2 mb-2" value={form.prenom || ''} onChange={e=>setForm({...form, prenom:e.target.value})} />
            </div>
            <div>
              <label className="font-semibold">Rôle :</label>
              <input className="w-full border rounded p-2 mb-2" value={form.role || ''} onChange={e=>setForm({...form, role:e.target.value})} />
            </div>
            <div>
              <label className="font-semibold">Email :</label>
              <input className="w-full border rounded p-2 mb-2" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} required />
            </div>
            <div>
              <label className="font-semibold">Téléphone :</label>
              <input className="w-full border rounded p-2 mb-2" value={form.telephone} onChange={e=>setForm({...form, telephone:e.target.value})} />
            </div>
            <div>
              <label className="font-semibold">Nouveau mot de passe :</label>
              <input className="w-full border rounded p-2 mb-2" type="password" value={form.password} onChange={e=>setForm({...form, password:e.target.value})} />
            </div>
            <div className="flex gap-2">
              <button className="mt-2 bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition" type="submit">Enregistrer</button>
              <button className="mt-2 bg-gray-400 text-white py-2 px-4 rounded hover:bg-gray-500 transition" type="button" onClick={()=>{setEdit(false);setForm({email:profilLocal.email,telephone:profilLocal.telephone||"",password:"", nom: profilLocal.nom||'', prenom: profilLocal.prenom||'', role: profilLocal.role||''});}}>Annuler</button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [showRegister, setShowRegister] = useState(false);
  const [page, setPage] = useState(() => (localStorage.getItem("token") ? "camions" : "profil"));
  const [connectedUser, setConnectedUser] = useState(null);

  useEffect(() => {
    async function fetchUser() {
      if (!token) return;
      try {
        const response = await fetch("http://localhost:8000/auth/users/me", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });
        if (response.ok) {
          const data = await response.json();
          setConnectedUser(data);
        } else {
          setConnectedUser(null);
        }
      } catch {
        setConnectedUser(null);
      }
    }
    fetchUser();
  }, [token]);

  function handleLogin(newToken) {
    setToken(newToken);
    localStorage.setItem("token", newToken);
    setPage("camions"); // Redirige vers la gestion des camions après connexion
  }

  function handleLogout() {
    setToken("");
    localStorage.removeItem("token");
    setPage("profil");
  }

  function handleSwitchToRegister() {
    setShowRegister(true);
  }
  function handleSwitchToLogin() {
    setShowRegister(false);
  }
  function handleRegister() {
    setShowRegister(false);
  }

  function handleGoToCamions() {
    setPage("camions");
  }
  function handleGoToProfil() {
    setPage("profil");
  }

  if (!token) {
    if (showRegister) {
      return <Register onRegister={handleRegister} onSwitchToLogin={handleSwitchToLogin} />;
    }
    return <Login onLogin={handleLogin} onSwitchToRegister={handleSwitchToRegister} />;
  }

  // Layout moderne avec navbar
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar page={page} setPage={setPage} profil={connectedUser} />
      <div style={{paddingTop:70, minHeight:'100vh'}} className="flex flex-col items-center">
        <div className="w-full max-w-4xl p-4">
          {page === "camions" && <Camions token={token} />}
          {page === "livraisons" && <Livraisons />}
          {page === "chauffeurs" && <Chauffeurs />}
          {page === "maintenance" && <Maintenance />}
          {page === "profil" && <Profil token={token} onLogout={handleLogout} onGoToCamions={handleGoToCamions} />}
        </div>
      </div>
    </div>
  );
}
