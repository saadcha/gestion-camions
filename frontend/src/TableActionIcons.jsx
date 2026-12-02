import React from "react";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/outline";

export function EditIconBtn({ onClick }) {
  return (
    <button
      className="flex items-center justify-center w-8 h-8 bg-yellow-100 text-yellow-900 rounded hover:bg-yellow-200 transition border border-yellow-200"
      title="Modifier"
      onClick={onClick}
    >
      <PencilIcon className="h-5 w-5" />
    </button>
  );
}

export function DeleteIconBtn({ onClick }) {
  return (
    <button
      className="flex items-center justify-center w-8 h-8 bg-red-100 text-red-900 rounded hover:bg-red-200 transition border border-red-200"
      title="Supprimer"
      onClick={onClick}
    >
      <TrashIcon className="h-5 w-5" />
    </button>
  );
}
