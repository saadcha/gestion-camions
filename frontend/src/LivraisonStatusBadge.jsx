import React from "react";

export default function LivraisonStatusBadge({ statut }) {
  let color = "bg-gray-200 text-gray-700";
  let label = statut;
  if (!statut) label = "Inconnu";
  else if (statut.toLowerCase().includes("livr")) color = "bg-green-100 text-green-700";
  else if (statut.toLowerCase().includes("attente")) color = "bg-yellow-100 text-yellow-700";
  else if (statut.toLowerCase().includes("annul")) color = "bg-red-100 text-red-700";
  else if (statut.toLowerCase().includes("cours")) color = "bg-blue-100 text-blue-700";
  return (
    <span className={`px-2 py-1 rounded text-xs font-bold ${color}`}>{label || "-"}</span>
  );
}
