import React, { useState, useEffect } from "react";
import axios from "axios";
import { EditIconBtn, DeleteIconBtn } from "./TableActionIcons";
import LivraisonStatusBadge from "./LivraisonStatusBadge";

const API = "http://localhost:8000";

export default function Livraisons() {
  const [camions, setCamions] = useState([]);
  const [chauffeurs, setChauffeurs] = useState([]);
  const [livraisons, setLivraisons] = useState([]);
  const [form, setForm] = useState({
    client: "",
    adresse: "",
    date_livraison: "",
    ordre_transport: "",
    statut: "en attente",
    camion_id: "",
    chauffeur_id: "",
  });
  const [selected, setSelected] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [message, setMessage] = useState("");
  const [assignTarget, setAssignTarget] = useState(null); // id livraison à assigner
  const [assignForm, setAssignForm] = useState({ camion_id: "", chauffeur_id: "" });
  const [statutTarget, setStatutTarget] = useState(null); // id livraison à changer statut
  const [statutForm, setStatutForm] = useState({ statut: "en attente" });
  const [search, setSearch] = useState("");
  const [statutFilter, setStatutFilter] = useState("");

  useEffect(() => {
    fetchLivraisons();
    // Charger camions et chauffeurs pour mapping nom
    axios.get(`${API}/camions`).then(res => setCamions(res.data)).catch(()=>{});
    axios.get(`${API}/chauffeurs`).then(res => setChauffeurs(res.data)).catch(()=>{});
  }, []);

  async function fetchLivraisons() {
    const res = await axios.get(`${API}/livraisons`);
    setLivraisons(res.data);
  }

  async function handleCreate(e) {
    e.preventDefault();
    await axios.post(`${API}/livraisons`, form);
    setForm({ client: "", adresse: "", date_livraison: "", ordre_transport: "" });
    fetchLivraisons();
  }

  async function handleAssign(id) {
    await axios.put(`${API}/livraison/${id}/assigner_camion`, assignForm);
    setAssignForm({ camion_id: "", chauffeur_id: "" });
    setMessage("Camion/Chauffeur assigné !");
    fetchLivraisons();
  }

  async function handleStatut(id) {
    // Récupère la livraison complète
    const livraison = livraisons.find(l => l._id === id || l.id === id);
    if (!livraison) throw new Error("Livraison introuvable");
    // Prépare le nouvel objet avec le statut modifié, sans _id ni date_creation
    const body = {
      client: livraison.client,
      adresse: livraison.adresse,
      date_livraison: livraison.date_livraison,
      statut: statutForm.statut,
      camion_id: livraison.camion_id,
      chauffeur_id: livraison.chauffeur_id,
      ordre_transport: livraison.ordre_transport,
      date_creation: livraison.date_creation // Ajout du champ obligatoire
    };
    console.log("Body envoyé pour changement de statut :", body);
    await axios.put(`${API}/livraison/${id}/statut`, body);
    setStatutForm({statut: "en attente"});
    setMessage("Statut modifié !");
    fetchLivraisons();
  }

  // Filtrage des livraisons selon recherche et statut
  const livraisonsFiltrees = livraisons.filter(liv => {
    const searchLower = search.toLowerCase();
    const searchMatch =
      liv.client.toLowerCase().includes(searchLower) ||
      liv.adresse.toLowerCase().includes(searchLower) ||
      (liv.camion_id && liv.camion_id.toLowerCase().includes(searchLower)) ||
      (liv.chauffeur_id && liv.chauffeur_id.toLowerCase().includes(searchLower));
    const statutMatch = statutFilter ? liv.statut === statutFilter : true;
    return searchMatch && statutMatch;
  });

  return (
    <div>
      <h2>Gestion des Livraisons</h2>
      {message && <div className="text-green-600">{message}</div>}
      <div className="flex gap-4 mb-4">
        <input
          type="text"
          className="border rounded px-3 py-2 w-full md:w-1/3 focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Rechercher (client, adresse, camion, chauffeur)"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="border rounded px-3 py-2 w-full md:w-1/4 focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={statutFilter}
          onChange={e => setStatutFilter(e.target.value)}
        >
          <option value="">Tous les statuts</option>
          <option value="en attente">En attente</option>
          <option value="en cours">En cours</option>
          <option value="livrée">Livrée</option>
          <option value="annulée">Annulée</option>
        </select>
      </div>
      <form onSubmit={handleCreate} className="flex flex-col md:flex-row gap-2 mb-4 items-center">
        <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Client" value={form.client} onChange={e=>setForm({...form, client: e.target.value})} required />
        <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Adresse" value={form.adresse} onChange={e=>setForm({...form, adresse: e.target.value})} required />
        <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" type="datetime-local" placeholder="Date livraison" value={form.date_livraison} onChange={e=>setForm({...form, date_livraison: e.target.value})} required />
        <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Ordre de transport" value={form.ordre_transport} onChange={e=>setForm({...form, ordre_transport: e.target.value})} />
        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center gap-1 font-semibold">
          <span className="text-xl">+</span> Créer
        </button>
      </form>
      <table className="min-w-full divide-y divide-gray-200 mt-4 bg-white rounded shadow-lg">
        <thead>
          <tr>
            <th>Client</th>
            <th>Adresse</th>
            <th>Date livraison</th>
            <th>Statut</th>
            <th>Camion</th>
            <th>Chauffeur</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {livraisonsFiltrees.map(liv => {
  // Trouver le camion et le chauffeur correspondant
  const camion = camions.find(c => (c._id === liv.camion_id || c.id === liv.camion_id));
  const chauffeur = chauffeurs.find(ch => (ch._id === liv.chauffeur_id || ch.id === liv.chauffeur_id));
  return (
    <tr key={liv._id}>
      <td>{liv.client}</td>
      <td>{liv.adresse}</td>
      <td>{new Date(liv.date_livraison).toLocaleString()}</td>
      <td><LivraisonStatusBadge statut={liv.statut} /></td>
      <td>{camion ? `${camion.marque} ${camion.modele} (${camion.immatriculation})` : (liv.camion_id || "-")}</td>
      <td>{chauffeur ? `${chauffeur.nom} ${chauffeur.prenom}` : (liv.chauffeur_id || "-")}</td>
      <td>
        <button
          className="bg-blue-600 text-white px-3 py-1 rounded mr-2 hover:bg-blue-700 transition"
          onClick={()=>{setAssignTarget(liv._id);setAssignForm({camion_id:liv.camion_id||"",chauffeur_id:liv.chauffeur_id||""});}}
        >
          Assigner
        </button>
        <button
          className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 transition"
          onClick={()=>{setStatutTarget(liv._id);setStatutForm({statut:liv.statut||"en attente"});}}
        >
          Changer statut
        </button>
      </td>
    </tr>
  );
})}
        </tbody>
      </table>
{livraisonsFiltrees.length === 0 && (
  <div className="flex flex-col items-center mt-8 text-gray-500">
    <span className="text-5xl mb-2">📦</span>
    <span>Aucune livraison enregistrée.<br/>Cliquez sur <b>Créer</b> pour en ajouter une.</span>
  </div>
) }
      {/* Formulaire d’assignation camion/chauffeur */}
      {assignTarget && (
        <div className="mt-6 border rounded p-4 bg-white shadow max-w-md">
          <h4 className="font-semibold mb-2">Assigner un camion et un chauffeur</h4>
          <form onSubmit={async e => {
            e.preventDefault();
            await handleAssign(assignTarget);
            setAssignTarget(null);
          }} className="flex flex-col gap-2">
            <select className="border rounded px-3 py-2" value={assignForm.camion_id} onChange={e=>setAssignForm(f=>({...f,camion_id:e.target.value}))} required>
              <option value="">Sélectionner un camion</option>
              {camions.map(c=>(<option key={c._id||c.id} value={c._id||c.id}>{c.marque} {c.modele} ({c.immatriculation})</option>))}
            </select>
            <select className="border rounded px-3 py-2" value={assignForm.chauffeur_id} onChange={e=>setAssignForm(f=>({...f,chauffeur_id:e.target.value}))} required>
              <option value="">Sélectionner un chauffeur</option>
              {chauffeurs.map(ch=>(<option key={ch._id||ch.id} value={ch._id||ch.id}>{ch.nom} {ch.prenom}</option>))}
            </select>
            <div className="flex gap-2 mt-2">
              <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 font-semibold">Assigner</button>
              <button type="button" className="bg-gray-300 px-4 py-2 rounded" onClick={()=>setAssignTarget(null)}>Annuler</button>
            </div>
          </form>
        </div>
      )}
      {/* Formulaire de changement de statut */}
      {statutTarget && (
        <div className="mt-6 border rounded p-4 bg-white shadow max-w-md">
          <h4 className="font-semibold mb-2">Changer le statut de la livraison</h4>
          <form onSubmit={async e => {
            e.preventDefault();
            try {
              await handleStatut(statutTarget);
              setStatutTarget(null);
            } catch (err) {
              alert("Erreur lors du changement de statut : " + (err?.message || ""));
            }
          }} className="flex flex-col gap-2">
            <select className="border rounded px-3 py-2" value={statutForm.statut} onChange={e=>setStatutForm({statut:e.target.value})} required>
              <option value="en attente">En attente</option>
              <option value="en cours">En cours</option>
              <option value="livrée">Livrée</option>
              <option value="annulée">Annulée</option>
            </select>
            <div className="flex gap-2 mt-2">
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 font-semibold">Enregistrer</button>
              <button type="button" className="bg-gray-300 px-4 py-2 rounded" onClick={()=>setStatutTarget(null)}>Annuler</button>
            </div>
          </form>
        </div>
      )}
      {selected && (() => {
  const livraison = livraisons.find(l => l._id === selected);
  React.useEffect(() => {
    if (livraison) {
      setEditForm({
        client: livraison.client || "",
        adresse: livraison.adresse || "",
        date_livraison: livraison.date_livraison ? livraison.date_livraison.slice(0,16) : "",
        ordre_transport: livraison.ordre_transport || "",
        statut: livraison.statut || "en attente",
        camion_id: livraison.camion_id || "",
        chauffeur_id: livraison.chauffeur_id || "",
      });
    }
  }, [selected]);

  async function handleUpdate(e) {
    e.preventDefault();
    await axios.put(`${API}/livraisons/${livraison._id}`, editForm);
    setMessage("Livraison modifiée !");
    setSelected(null);
    fetchLivraisons();
  }

  if (!editForm) return null;
  return (
    <div className="mt-6 border rounded p-4 bg-white shadow">
      <div className="flex justify-between items-center mb-2">
        <h4 className="font-semibold">Modifier la livraison</h4>
        <button className="text-sm text-blue-600 hover:underline" onClick={()=>setSelected(null)}>Annuler</button>
      </div>
      <form onSubmit={handleUpdate} className="flex flex-col gap-2">
        <input className="border rounded px-3 py-2" placeholder="Client" value={editForm.client} onChange={e=>setEditForm({...editForm, client: e.target.value})} required />
        <input className="border rounded px-3 py-2" placeholder="Adresse" value={editForm.adresse} onChange={e=>setEditForm({...editForm, adresse: e.target.value})} required />
        <input className="border rounded px-3 py-2" type="datetime-local" placeholder="Date livraison" value={editForm.date_livraison} onChange={e=>setEditForm({...editForm, date_livraison: e.target.value})} required />
        <input className="border rounded px-3 py-2" placeholder="Ordre de transport" value={editForm.ordre_transport} onChange={e=>setEditForm({...editForm, ordre_transport: e.target.value})} />
        <select className="border rounded px-3 py-2" value={editForm.statut} onChange={e=>setEditForm({...editForm, statut: e.target.value})}>
          <option value="en attente">En attente</option>
          <option value="en cours">En cours</option>
          <option value="livrée">Livrée</option>
          <option value="annulée">Annulée</option>
        </select>
        <input className="border rounded px-3 py-2" placeholder="ID Camion" value={editForm.camion_id} onChange={e=>setEditForm({...editForm, camion_id: e.target.value})} />
        <input className="border rounded px-3 py-2" placeholder="ID Chauffeur" value={editForm.chauffeur_id} onChange={e=>setEditForm({...editForm, chauffeur_id: e.target.value})} />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 font-semibold mt-3">Enregistrer</button>
      </form>
    </div>
  );
})()}

    </div>
  );
}
