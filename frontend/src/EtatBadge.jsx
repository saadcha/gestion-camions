import React from "react";

export default function EtatBadge({ etat }) {
  let color = "bg-gray-300 text-gray-800";
  if (etat === "en service") color = "bg-green-100 text-green-700 border-green-400";
  else if (etat === "en réparation") color = "bg-yellow-100 text-yellow-800 border-yellow-400";
  else if (etat === "hors service") color = "bg-red-100 text-red-700 border-red-400";

  return (
    <span
      className={`inline-block px-2 py-1 rounded border text-xs font-semibold ${color}`}
      style={{ minWidth: 90, textAlign: "center" }}
    >
      {etat}
    </span>
  );
}
