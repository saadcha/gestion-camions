import React, { useEffect, useState } from "react";

import CamionForm from "./CamionForm";
import EtatBadge from "./EtatBadge";
import { EditIconBtn, DeleteIconBtn } from "./TableActionIcons";
import ItinerairesCamion from "./ItinerairesCamion";

export default function Camions({ token }) {
  const [camions, setCamions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [camionToEdit, setCamionToEdit] = useState(null);

  async function fetchCamions() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("http://localhost:8000/camions", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      if (!response.ok) throw new Error("Erreur lors du chargement des camions");
      const data = await response.json();
      setCamions(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCamions();
    // eslint-disable-next-line
  }, [token]);

  function isValidObjectId(id) {
    return typeof id === "string" && id.length === 24 && /^[a-fA-F0-9]+$/.test(id);
  }

  async function handleDelete(id) {
    if (!isValidObjectId(id)) {
      alert("Identifiant de camion invalide !");
      return;
    }
    if (!window.confirm("Supprimer ce camion ?")) return;
    try {
      const res = await fetch(`http://localhost:8000/camions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Erreur lors de la suppression");
      fetchCamions();
    } catch (err) {
      alert(err.message);
    }
  }

  function handleEdit(camion) {
    setCamionToEdit(camion);
    setShowForm(true);
  }

  function handleAdd() {
    setCamionToEdit(null);
    setShowForm(true);
  }

  function handleFormSuccess() {
    setShowForm(false);
    setCamionToEdit(null);
    fetchCamions();
  }

  // Ajout des états pour le filtre et la recherche
  const [search, setSearch] = useState("");
  const [etatFilter, setEtatFilter] = useState("");

  // Liste filtrée
  const camionsFiltres = camions.filter((c) => {
    const searchLower = search.toLowerCase();
    const searchMatch =
      c.marque.toLowerCase().includes(searchLower) ||
      c.modele.toLowerCase().includes(searchLower) ||
      c.immatriculation.toLowerCase().includes(searchLower) ||
      (c.annee && c.annee.toString().includes(searchLower)) ||
      (c.capacite && c.capacite.toString().includes(searchLower)) ||
      (c.chauffeur_id && c.chauffeur_id.toLowerCase().includes(searchLower));
    const etatMatch = etatFilter ? c.etat === etatFilter : true;
    return searchMatch && etatMatch;
  });

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Liste des camions</h1>
      <div className="flex flex-col md:flex-row gap-4 mb-4 items-center">
        <input
          type="text"
          className="border rounded px-3 py-2 w-full md:w-1/3 focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Rechercher (marque, modèle, immatriculation)"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="border rounded px-3 py-2 w-full md:w-1/4 focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={etatFilter}
          onChange={e => setEtatFilter(e.target.value)}
        >
          <option value="">Tous les états</option>
          <option value="en service">En service</option>
          <option value="en réparation">En réparation</option>
          <option value="hors service">Hors service</option>
        </select>
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 shadow"
          onClick={handleAdd}
        >
          <span className="font-semibold text-lg">+ Ajouter un camion</span>
        </button>
      </div>
      {showForm && (
        <div className="mb-8 flex justify-center">
          <div className="w-full max-w-2xl">
            <div className="bg-white rounded-lg shadow-xl p-6 border border-blue-100">
              <CamionForm
                token={token}
                onSuccess={handleFormSuccess}
                camion={camionToEdit}
              />
            </div>
          </div>
        </div>
      )}
      {loading && <div>Chargement...</div>}
      {error && <div className="text-red-600">{error}</div>}
      <div style={{ width: '100%' }}>
        <table className="min-w-full border mt-4 bg-white rounded shadow-lg" style={{ tableLayout: 'auto', width: '100%' }}>
          <thead className="sticky top-0 z-10">
            <tr className="bg-blue-50 text-blue-900 text-base">
              <th className="border px-4 py-3">Marque</th>
              <th className="border px-4 py-3">Modèle</th>
              <th className="border px-4 py-3">Capacité</th>
              <th className="border px-4 py-3">État</th>
              <th className="border px-4 py-3">Immatriculation</th>
              <th className="border px-4 py-3">Année</th>
              <th className="border px-4 py-3">Chauffeur</th>
              <th className="border px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {camionsFiltres.map((c) => (
              <tr
                key={c.id || c._id}
                className={`even:bg-blue-50 hover:bg-blue-200 transition cursor-pointer ${camionToEdit && (camionToEdit.id === c.id || camionToEdit._id === c._id) ? "ring-2 ring-blue-400" : ""}`}
              >
                <td className="border px-4 py-2 font-semibold text-gray-900">{c.marque}</td>
                <td className="border px-4 py-2">{c.modele}</td>
                <td className="border px-4 py-2">{c.capacite} T</td>
                <td className="border px-4 py-2"><EtatBadge etat={c.etat} /></td>
                <td className="border px-4 py-2">{c.immatriculation}</td>
                <td className="border px-4 py-2">{c.annee}</td>
                <td className="border px-4 py-2">{c.chauffeur ? `${c.chauffeur.prenom} ${c.chauffeur.nom}` : <span className="text-gray-400">Aucun</span>}</td>
                <td className="border px-2 py-2 flex gap-2 justify-center">
                  <EditIconBtn onClick={() => handleEdit(c)} />
                  <DeleteIconBtn onClick={() => handleDelete(c.id || c._id)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {camions.length === 0 && !loading && !error && (
        <div className="mt-4 text-gray-600">Aucun camion enregistré.</div>
      )}
      {/* Affichage de l'historique des itinéraires et carte pour le camion sélectionné */}
      {camionToEdit && (
        <div className="mt-8">
          <ItinerairesCamion camionId={camionToEdit.id || camionToEdit._id} />
        </div>
      )}
    </div>
  );
}
