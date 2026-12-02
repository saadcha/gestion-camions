import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Polyline, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import axios from "axios";

const mapContainerStyle = {
  width: "100%",
  height: "400px",
};

const centerDefault = [48.8566, 2.3522]; // Paris par défaut
// Correction pour Leaflet : points au format [lat, lng]
function toLatLngArray(points) {
  if (!Array.isArray(points)) return [];
  // Filtrer et logger les points invalides
  const valid = points.filter(pt => typeof pt.latitude === 'number' && typeof pt.longitude === 'number');
  if (valid.length !== points.length) {
    // Log points invalides pour debug
    console.warn('Certains points GPS sont invalides ou incomplets:', points);
  }
  return valid.map(pt => [pt.latitude, pt.longitude]);
}

export default function ItinerairesCamion({ camionId }) {
  const [itineraires, setItineraires] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    depart: "",
    arrivee: "",
    date_depart: "",
    date_arrivee: "",
    points_gps: "", // à remplir si besoin
  });
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchItineraires();
    // eslint-disable-next-line
  }, [camionId]);

  function fetchItineraires() {
    setLoading(true);
    axios.get("http://localhost:8000/itineraires")
      .then((res) => {
        // Filtrage fiable par ID camion (toujours string)
        const allItineraires = res.data;
        // Filtrage dynamique selon la saisie manuelle ou la prop
        const camionIdStr = typeof camionId === 'object'
          ? (camionId.id || camionId._id || '')
          : (camionId || '');
        const idToFilter = form.camion_id || camionIdStr;
        // DEBUG : Affiche les valeurs utilisées pour filtrer
        console.log('DEBUG filtration:', {
          form_camion_id: form.camion_id,
          prop_camionId: camionId,
          idToFilter,
          allItineraires,
          filtered: allItineraires.filter(itin => String(itin.camion_id) === idToFilter)
        });
        const filtered = idToFilter
          ? allItineraires.filter(itin => String(itin.camion_id) === idToFilter)
          : allItineraires;
        setItineraires(filtered);
        setLoading(false);
      })
      .catch(() => {
        setError("Erreur lors du chargement des itinéraires");
        setLoading(false);
      });
  }

  function openAddForm() {
    setForm({ depart: "", arrivee: "", date_depart: "", date_arrivee: "", points_gps: "" });
    setEditId(null);
    setShowForm(true);
  }
  function openEditForm(itin) {
    setForm({
      depart: itin.depart,
      arrivee: itin.arrivee,
      date_depart: itin.date_depart ? itin.date_depart.slice(0, 16) : "",
      date_arrivee: itin.date_arrivee ? itin.date_arrivee.slice(0, 16) : "",
      points_gps: itin.points_gps || "",
    });
    setEditId(itin._id);
    setShowForm(true);
  }
  function closeForm() {
    setShowForm(false);
    setEditId(null);
  }
  async function handleFormSubmit(e) {
    e.preventDefault();
    let missing = [];
    if (!form.depart) missing.push('Départ');
    if (!form.arrivee) missing.push('Arrivée');
    if (!form.date_depart) missing.push('Date de départ');
    if (missing.length > 0) {
      setError('Veuillez remplir : ' + missing.join(', '));
      return;
    }
    let data = { ...form, camion_id: camionId };
    try {
      // Gestion robuste du champ points_gps
      let gpsRaw = form.points_gps;
      if (typeof gpsRaw === "string") {
        gpsRaw = gpsRaw.trim();
        if (gpsRaw) {
          data.points_gps = JSON.parse(gpsRaw);
          if (!Array.isArray(data.points_gps)) throw new Error('Le JSON doit être un tableau.');
        } else {
          data.points_gps = [];
        }
      } else if (Array.isArray(gpsRaw)) {
        data.points_gps = gpsRaw;
      } else {
        data.points_gps = [];
      }
    } catch (err) {
      setError('Erreur de format pour les points GPS : ' + (err.message || 'Format JSON invalide.'));
      return;
    }
    setError("");
    // Toujours forcer la valeur de camion_id à une string non vide
    const idCamion = typeof camionId === 'object' ? (camionId.id || camionId._id || '') : (camionId || '');
    if (!idCamion) {
      setError("Aucun ID de camion détecté. Veuillez sélectionner un camion.");
      return;
    }
    try {
      if (editId) {
        await axios.put(`http://localhost:8000/itineraire/${editId}`, { ...data, camion_id: idCamion });
      } else {
        await axios.post(`http://localhost:8000/itineraire`, { ...data, camion_id: idCamion });
      }
      closeForm();
      fetchItineraires();
    } catch (err) {
      if (err.response && err.response.data && err.response.data.detail) {
        setError('Erreur API : ' + JSON.stringify(err.response.data.detail));
      } else {
        setError('Erreur inconnue lors de l\'ajout : ' + (err.message || ''));
      }
    }
  }
  async function handleDelete(id) {
    if (!window.confirm("Supprimer cet itinéraire ?")) return;
    await axios.delete(`http://localhost:8000/itineraire/${id}`);
    fetchItineraires();
  }

  const points = selected ? toLatLngArray(selected.points_gps) : [];
  const center = points.length > 0 ? points[0] : centerDefault;

  // Animation temps réel
  const [animationIndex, setAnimationIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  useEffect(() => {
    if (!isAnimating || points.length === 0) return;
    if (animationIndex >= points.length - 1) return;
    const timer = setTimeout(() => setAnimationIndex(animationIndex + 1), 600);
    return () => clearTimeout(timer);
  }, [isAnimating, animationIndex, points.length]);
  // Reset animation si nouvelle sélection
  useEffect(() => { setAnimationIndex(0); setIsAnimating(false); }, [selected]);

  return (
    <div className="my-8">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Historique des itinéraires</h2>
        <button className="bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700" onClick={openAddForm}>
          + Ajouter un itinéraire
        </button>
      </div>
      {showForm && (
        <div className="mb-6 bg-white p-4 rounded shadow border max-w-xl">
          <h3 className="font-semibold mb-2">{editId ? "Modifier" : "Ajouter"} un itinéraire</h3>
          <form onSubmit={handleFormSubmit} className="flex flex-col gap-2">
            <input
              type="text"
              className="border rounded px-3 py-2"
              placeholder="ID Camion"
              value={form.camion_id || camionId?.id || camionId?._id || camionId || ''}
              onChange={e => setForm({ ...form, camion_id: e.target.value })}
              required
            />
            <input className="border rounded px-3 py-2" placeholder="Départ" value={form.depart} onChange={e=>setForm({...form, depart: e.target.value})} required />
            <input className="border rounded px-3 py-2" placeholder="Arrivée" value={form.arrivee} onChange={e=>setForm({...form, arrivee: e.target.value})} required />
            <input className="border rounded px-3 py-2" type="datetime-local" placeholder="Date départ" value={form.date_depart} onChange={e=>setForm({...form, date_depart: e.target.value})} required />
            <input className="border rounded px-3 py-2" type="datetime-local" placeholder="Date arrivée (optionnel)" value={form.date_arrivee} onChange={e=>setForm({...form, date_arrivee: e.target.value})} />
            <label className="font-semibold mt-2">Points GPS (JSON) <span className="text-gray-500">(optionnel)</span></label>
            <textarea
              className="border rounded px-3 py-2"
              placeholder='Exemple: [{"latitude":48.8566,"longitude":2.3522},{"latitude":45.764,"longitude":4.8357}]'
              value={typeof form.points_gps === "string"
                ? form.points_gps
                : (form.points_gps && form.points_gps.length > 0
                    ? JSON.stringify(form.points_gps, null, 2)
                    : "")}
              onChange={e => setForm({ ...form, points_gps: e.target.value })}
              rows={3}
            />
            <div className="flex gap-2 mt-2">
              <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 font-semibold">{editId ? "Enregistrer" : "Ajouter"}</button>
              <button type="button" className="bg-gray-300 px-4 py-2 rounded" onClick={closeForm}>Annuler</button>
            </div>
          </form>
        </div>
      )}
      {selected && selected.retard && (
        <div className="mb-2 p-2 bg-red-100 text-red-700 rounded font-semibold text-center">
          ⚠️ Cet itinéraire est en retard !
        </div>
      )}
      {selected && points.length > 1 && (
        <button
          className={`mb-4 px-4 py-2 rounded ${isAnimating ? 'bg-gray-400' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
          onClick={() => setIsAnimating(!isAnimating)}
          disabled={isAnimating}
        >
          {isAnimating ? 'Simulation en cours...' : 'Simuler suivi temps réel'}
        </button>
      )}
      {loading && <div>Chargement...</div>}
      {error && <div className="text-red-600">{error}</div>}
      <div className="flex flex-col md:flex-row gap-8">
        {/* Tableau des itinéraires */}
        {selected && (!selected.points_gps || selected.points_gps.length === 0) && (
          <div className="text-red-600">Aucun point GPS pour cet itinéraire.</div>
        )}
        <div className="w-full md:w-1/2">
          <table className="min-w-full border bg-white rounded shadow">
            <thead>
              <tr className="bg-blue-50">
                <th className="border px-2 py-2">Départ</th>
                <th className="border px-2 py-2">Arrivée</th>
                <th className="border px-2 py-2">Date départ</th>
                <th className="border px-2 py-2">Date arrivée</th>
                <th className="border px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {itineraires.map((itin, idx) => (
                <tr key={itin.id || itin._id || idx} className={selected && (selected.id === (itin.id || itin._id)) ? "bg-blue-100" : "hover:bg-blue-50"}>
                  <td className="border px-2 py-1">{itin.depart}</td>
                  <td className="border px-2 py-1">{itin.arrivee}</td>
                  <td className="border px-2 py-1">{new Date(itin.date_depart).toLocaleString()}</td>
                  <td className="border px-2 py-1">{itin.date_arrivee ? new Date(itin.date_arrivee).toLocaleString() : <span className="text-gray-400">En cours</span>}</td>
                  <td className="border px-2 py-1 flex flex-col gap-1 min-w-[110px]">
                    <button className="text-blue-600 underline" onClick={() => setSelected(itin)}>
                      Voir sur carte
                    </button>
                    <button className="text-yellow-700 underline" onClick={() => openEditForm(itin)}>
                      Modifier
                    </button>
                    <button className="text-red-600 underline" onClick={() => handleDelete(itin.id || itin._id)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
              {itineraires.length === 0 && !loading && (
                <tr><td colSpan={5} className="text-center text-gray-500">Aucun itinéraire trouvé.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {/* Carte Google Maps */}
        <div className="w-full md:w-1/2">
          <MapContainer center={center} zoom={7} style={mapContainerStyle} scrollWheelZoom={true}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {points.length > 0 && (
              <>
                <Polyline positions={points} pathOptions={{ color: "#2563eb", weight: 4 }} />
                {/* Marqueur animé */}
                {isAnimating && points.length > 1 ? (
                  <Marker position={points[animationIndex]} icon={L.icon({iconUrl: "https://cdn.jsdelivr.net/npm/leaflet@1.7.1/dist/images/marker-icon.png", iconSize: [25,41], iconAnchor: [12,41]})}>
                    <Popup>Camion</Popup>
                  </Marker>
                ) : (
                  <>
                    <Marker position={points[0]} icon={L.icon({iconUrl: "https://cdn.jsdelivr.net/npm/leaflet@1.7.1/dist/images/marker-icon-2x-green.png", iconSize: [25,41], iconAnchor: [12,41]})}>
                      <Popup>Départ</Popup>
                    </Marker>
                    <Marker position={points[points.length - 1]} icon={L.icon({iconUrl: "https://cdn.jsdelivr.net/npm/leaflet@1.7.1/dist/images/marker-icon-2x-red.png", iconSize: [25,41], iconAnchor: [12,41]})}>
                      <Popup>Arrivée</Popup>
                    </Marker>
                  </>
                )}
              </>
            )}
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
