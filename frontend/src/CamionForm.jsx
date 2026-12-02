import React, { useEffect, useState } from "react";
import axios from "axios";

const ETATS = ["en service", "en réparation", "hors service"];

export default function CamionForm({ token, onSuccess, camion }) {
  const [form, setForm] = useState({
    marque: "",
    modele: "",
    capacite: "",
    etat: "en service",
    chauffeur_id: "",
    immatriculation: "",
    annee: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [chauffeurs, setChauffeurs] = useState([]);

  useEffect(() => {
    if (camion) {
      setForm({
        marque: camion.marque || "",
        modele: camion.modele || "",
        capacite: camion.capacite || "",
        etat: camion.etat || "en service",
        chauffeur_id: camion.chauffeur_id || "",
        immatriculation: camion.immatriculation || "",
        annee: camion.annee || ""
      });
    }
    // Charger les chauffeurs pour la liste déroulante
    axios.get("http://localhost:8000/chauffeurs").then(res => {
      setChauffeurs(res.data);
    });
  }, [camion]);

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }

  function isValidObjectId(id) {
    return typeof id === "string" && id.length === 24 && /^[a-fA-F0-9]+$/.test(id);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const method = camion ? "PUT" : "POST";
      let url = "http://localhost:8000/camions";
      if (camion) {
        const camionId = camion?.id || camion?._id;
        console.log("camion.id:", camion?.id, "camion._id:", camion?._id, "camionId utilisé:", camionId);
        if (!camionId || !isValidObjectId(camionId)) {
          alert("Identifiant de camion invalide !");
          setLoading(false);
          return;
        }
        url = `http://localhost:8000/camions/${camionId}`;
      }
      const body = {
        ...form,
        capacite: parseFloat(form.capacite),
        annee: form.annee ? parseInt(form.annee) : null,
        chauffeur_id: form.chauffeur_id || null
      };
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        throw new Error("Erreur lors de l'enregistrement du camion");
      }
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6 max-w-xl mx-auto">
      <h2 className="text-lg font-bold mb-4">{camion ? "Modifier le camion" : "Ajouter un camion"}</h2>
      {error && <div className="text-red-600 mb-2">{error}</div>}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm">Marque</label>
          <input name="marque" value={form.marque} onChange={handleChange} required className="w-full border px-2 py-1 rounded" />
        </div>
        <div>
          <label className="block text-sm">Modèle</label>
          <input name="modele" value={form.modele} onChange={handleChange} required className="w-full border px-2 py-1 rounded" />
        </div>
        <div>
          <label className="block text-sm">Capacité (T)</label>
          <input name="capacite" type="number" step="0.1" value={form.capacite} onChange={handleChange} required className="w-full border px-2 py-1 rounded" />
        </div>
        <div>
          <label className="block text-sm">État</label>
          <select name="etat" value={form.etat} onChange={handleChange} className="w-full border px-2 py-1 rounded">
            {ETATS.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm">Immatriculation</label>
          <input name="immatriculation" value={form.immatriculation} onChange={handleChange} required className="w-full border px-2 py-1 rounded" />
        </div>
        <div>
          <label className="block text-sm">Année</label>
          <input name="annee" type="number" value={form.annee} onChange={handleChange} className="w-full border px-2 py-1 rounded" />
        </div>
        <div className="col-span-2">
          <label className="block text-sm">Chauffeur (optionnel)</label>
          <select
            name="chauffeur_id"
            value={form.chauffeur_id}
            onChange={handleChange}
            className="w-full border px-2 py-1 rounded"
          >
            <option value="">Aucun</option>
            {chauffeurs.map(ch => (
              <option key={ch.id || ch._id} value={ch.id || ch._id}>
                {ch.prenom} {ch.nom}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button type="submit" className="mt-4 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition" disabled={loading}>
        {loading ? "Enregistrement..." : camion ? "Modifier" : "Ajouter"}
      </button>
    </form>
  );
}
