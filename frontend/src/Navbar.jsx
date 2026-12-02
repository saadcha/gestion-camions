import React from "react";

export default function Navbar({ page, setPage, profil }) {
  return (
    <nav className="w-full bg-blue-900 shadow flex items-center px-6 py-3 fixed top-0 left-0 z-50" style={{height:60}}>
      <div className="flex items-center text-white font-bold text-lg">
        <span style={{fontWeight:'bold',letterSpacing:1}}>🚚 Gestion Camions</span>
      </div>
      <div className="flex-1 flex gap-2 justify-center">
        <button className={`px-4 py-2 rounded-full transition font-medium ${page==="camions"?"bg-blue-700 text-white":"bg-white text-blue-900 hover:bg-blue-100"}`} onClick={()=>setPage("camions")}>Camions</button>
        <button className={`px-4 py-2 rounded-full transition font-medium ${page==="livraisons"?"bg-blue-700 text-white":"bg-white text-blue-900 hover:bg-blue-100"}`} onClick={()=>setPage("livraisons")}>Livraisons</button>
        <button className={`px-4 py-2 rounded-full transition font-medium ${page==="chauffeurs"?"bg-blue-700 text-white":"bg-white text-blue-900 hover:bg-blue-100"}`} onClick={()=>setPage("chauffeurs")}>Chauffeurs</button>
        <button className={`px-4 py-2 rounded-full transition font-medium ${page==="maintenance"?"bg-blue-700 text-white":"bg-white text-blue-900 hover:bg-blue-100"}`} onClick={()=>setPage("maintenance")}>Maintenance</button>
      </div>
      <div className="flex items-center gap-3">
        {profil && (
          <span className="inline text-white font-semibold mr-2">
            {profil.nom && profil.prenom ? `${profil.nom} ${profil.prenom}` : profil.nom ? profil.nom : profil.prenom ? profil.prenom : "Utilisateur"}
          </span>
        )}
        <button className={`px-4 py-2 rounded-full font-medium transition ${page==="profil"?"bg-blue-700 text-white":"bg-white text-blue-900 hover:bg-blue-100"}`} onClick={()=>setPage("profil")}>Profil</button>
      </div>
    </nav>
  );
}
