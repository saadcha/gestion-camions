import React, { useEffect, useState } from "react";
import axios from "axios";
import LivraisonStatusBadge from "./LivraisonStatusBadge";

export default function HistoriqueMissions({ chauffeurId }) {
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!chauffeurId) return;
    setLoading(true);
    axios.get(`http://localhost:8000/chauffeurs/${chauffeurId}/livraisons`).then(res => {
      setMissions(res.data);
      setLoading(false);
    });
  }, [chauffeurId]);

  if (!chauffeurId) return null;
  if (loading) return <div className="mt-4">Chargement de l'historique...</div>;
  if (missions.length === 0) return <div className="mt-4 text-gray-500">Aucune mission trouvée.</div>;
  return (
    <div className="mt-6">
      <h4 className="font-semibold mb-2">Historique des missions</h4>
      <table className="min-w-full divide-y divide-gray-200 bg-white rounded shadow-lg">
        <thead>
          <tr>
            <th>Client</th>
            <th>Adresse</th>
            <th>Date</th>
            <th>Statut</th>
            <th>Camion</th>
          </tr>
        </thead>
        <tbody>
          {missions.map(m => (
            <tr key={m._id}>
              <td>{m.client}</td>
              <td>{m.adresse}</td>
              <td>{new Date(m.date_livraison).toLocaleString()}</td>
              <td><LivraisonStatusBadge statut={m.statut} /></td>
              <td>{m.camion_id || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
