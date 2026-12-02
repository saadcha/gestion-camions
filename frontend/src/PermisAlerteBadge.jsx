import React from "react";

export default function PermisAlerteBadge({ dateExpiration }) {
  if (!dateExpiration) return null;
  const exp = new Date(dateExpiration);
  const now = new Date();
  const diff = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
  if (diff < 0) return (
    <span className="bg-red-200 text-red-800 px-2 py-1 rounded text-xs font-bold ml-2">Permis expiré !</span>
  );
  if (diff <= 30) return (
    <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold ml-2">Permis à renouveler sous {diff} jours !</span>
  );
  return null;
}
