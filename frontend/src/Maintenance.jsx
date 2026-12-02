import React, { useState, useEffect } from "react";
import axios from "axios";
import { EditIconBtn, DeleteIconBtn } from "./TableActionIcons";
import MaintenanceStatusBadge from "./MaintenanceStatusBadge";

const API = "http://localhost:8000";

export default function Maintenance() {
  const [camionId, setCamionId] = useState("");
  const [dossier, setDossier] = useState(null);
  const [entretien, setEntretien] = useState({ type: "", date_prevue: "", commentaire: "" });
  const [reparation, setReparation] = useState({ description: "", date: "", cout: "", commentaire: "" });
  const [message, setMessage] = useState("");
  const [alertes, setAlertes] = useState([]);

  async function fetchDossier() {
    if (!camionId) return;
    try {
      const res = await axios.get(`${API}/maintenance/${camionId}`);
      setDossier(res.data);
      setMessage("");
    } catch (e) {
      setDossier(null);
      setMessage("Aucun dossier trouvé pour ce camion");
    }
  }

  async function handleCreateDossier() {
    await axios.post(`${API}/maintenance`, { camion_id: camionId });
    fetchDossier();
    setMessage("Dossier créé !");
  }

  async function handleAddEntretien() {
    await axios.put(`${API}/maintenance/${camionId}/entretien`, entretien);
    setEntretien({ type: "", date_prevue: "", commentaire: "" });
    fetchDossier();
    setMessage("Entretien ajouté/mis à jour !");
  }

  async function handleAddReparation() {
    await axios.put(`${API}/maintenance/${camionId}/reparation`, reparation);
    setReparation({ description: "", date: "", cout: "", commentaire: "" });
    fetchDossier();
    setMessage("Réparation ajoutée !");
  }

  async function fetchAlertes() {
    const res = await axios.get(`${API}/maintenance/notifications/prochaines`);
    setAlertes(res.data);
  }

  return (
    <div>
      <h2>Maintenance & Réparations</h2>
      {message && <div className="text-green-500">{message}</div>}
      <div className="mb-4">
        <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full" placeholder="ID Camion" value={camionId} onChange={e=>setCamionId(e.target.value)} />
        <button className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700 ml-2" onClick={fetchDossier}>Charger dossier</button>
        <button className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700 ml-2" onClick={handleCreateDossier}>Créer dossier</button>
      </div>
      {dossier && (
        <div className="mb-4">
          <h4 className="mb-2">Entretiens planifiés</h4>
          <table className="min-w-full divide-y divide-gray-200 bg-white rounded shadow-lg">
            <thead>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date prévue</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {dossier.entretiens.map((e, idx) => (
                <tr key={idx} className="bg-white">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{e.type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{new Date(e.date_prevue).toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <MaintenanceStatusBadge statut={e.realise ? "réalisé" : "à faire"} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <button className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-700" onClick={async()=>{
                      await axios.delete(`${API}/maintenance/${camionId}/entretien`, { params: { type: e.type, date_prevue: e.date_prevue } });
                      fetchDossier();
                      setMessage("Entretien supprimé !");
                    }}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {dossier.entretiens.length === 0 && (
            <div className="flex flex-col items-center mt-8 text-gray-500">
              <span className="text-5xl mb-2">🛠️</span>
              <span>Aucun entretien planifié.<br/>Cliquez sur <b>Ajouter/MàJ</b> pour en ajouter un.</span>
            </div>
          )}
        </div>
      )}
      {dossier && (
        <div className="mb-4">
          <h4 className="mb-2">Historique des réparations</h4>
          <table className="min-w-full divide-y divide-gray-200 bg-white rounded shadow-lg">
            <thead>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Coût</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {dossier.reparations.map((r, idx) => (
                <tr key={idx} className="bg-white">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{r.description}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{new Date(r.date).toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{r.cout}€</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <button className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-700" onClick={async()=>{
                      await axios.delete(`${API}/maintenance/${camionId}/reparation`, { params: { description: r.description, date: r.date } });
                      fetchDossier();
                      setMessage("Réparation supprimée !");
                    }}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {dossier.reparations.length === 0 && (
            <div className="flex flex-col items-center mt-8 text-gray-500">
              <span className="text-5xl mb-2">🛠️</span>
              <span>Aucune réparation enregistrée.<br/>Cliquez sur <b>Ajouter</b> pour en ajouter une.</span>
            </div>
          )}
        </div>
      )}
      <div className="mb-4 border rounded p-4">
        <h4 className="mb-2">Ajouter/Mettre à jour un entretien</h4>
        <form onSubmit={handleAddEntretien} className="flex flex-col md:flex-row gap-2 mb-4 items-center">
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Type" value={entretien.type} onChange={e=>setEntretien({...entretien, type: e.target.value})} required />
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" type="datetime-local" placeholder="Date prévue" value={entretien.date_prevue} onChange={e=>setEntretien({...entretien, date_prevue: e.target.value})} required />
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Commentaire" value={entretien.commentaire} onChange={e=>setEntretien({...entretien, commentaire: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center gap-1 font-semibold">
            <span className="text-xl">+</span> Ajouter/MàJ
          </button>
        </form>
      </div>
      <div className="mb-4 border rounded p-4">
        <h4 className="mb-2">Ajouter une réparation</h4>
        <form onSubmit={handleAddReparation} className="flex flex-col md:flex-row gap-2 mb-4 items-center">
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Description" value={reparation.description} onChange={e=>setReparation({...reparation, description: e.target.value})} required />
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" type="datetime-local" placeholder="Date" value={reparation.date} onChange={e=>setReparation({...reparation, date: e.target.value})} required />
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Coût" value={reparation.cout} onChange={e=>setReparation({...reparation, cout: e.target.value})} />
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Commentaire" value={reparation.commentaire} onChange={e=>setReparation({...reparation, commentaire: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center gap-1 font-semibold">
            <span className="text-xl">+</span> Ajouter
          </button>
        </form>
      </div>
      <div className="mb-4">
        <button className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700" onClick={fetchAlertes}>Voir entretiens à venir (15j)</button>
        {alertes.length > 0 && (
          <ul className="text-red-500">
            {alertes.map((a, idx) => (
              <li key={idx}>
                Camion {a.camion_id} — {a.type} prévu le {new Date(a.date_prevue).toLocaleString()}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
