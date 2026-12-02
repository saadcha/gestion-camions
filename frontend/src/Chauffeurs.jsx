import React, { useState, useEffect } from "react";
import axios from "axios";
import { EditIconBtn, DeleteIconBtn } from "./TableActionIcons";
import ChauffeurStatusBadge from "./ChauffeurStatusBadge";
import PermisAlerteBadge from "./PermisAlerteBadge";
import HistoriqueMissions from "./HistoriqueMissions";

const API = "http://localhost:8000";

export default function Chauffeurs() {
  const [chauffeurs, setChauffeurs] = useState([]);
  const [form, setForm] = useState({
    nom: "",
    prenom: "",
    email: "",
    telephone: "",
    statut: "actif",
    permis: [{ type: "", date_expiration: "" }],
    certifications: [{ nom: "", date_obtention: "", date_expiration: "" }],
    disponibilites: [{ debut: "", fin: "" }],
  });
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [dispos, setDispos] = useState([]);
  const [permis, setPermis] = useState([]);
  const [certifs, setCertifs] = useState([]);

  useEffect(() => {
    fetchChauffeurs();
  }, []);

  async function fetchChauffeurs() {
    const res = await axios.get(`${API}/chauffeurs`);
    setChauffeurs(res.data);
  }

  async function handleCreate(e) {
    e.preventDefault();
    const { statut, permis, certifications, disponibilites, ...formToSend } = form;

    // Nettoyage des listes : on ne garde que les objets valides
    const payload = {
      ...formToSend,
      statut,
    };

    // Permis
    if (permis && Array.isArray(permis)) {
      const permisClean = permis
        .filter(p => p.type && p.type.trim() !== "")
        .map(p => ({
          type: p.type,
          date_expiration: p.date_expiration ? new Date(p.date_expiration).toISOString() : null
        }));
      if (permisClean.length) payload.permis = permisClean;
    }

    // Certifications
    if (certifications && Array.isArray(certifications)) {
      const certifsClean = certifications
        .filter(c => c.nom && c.nom.trim() !== "")
        .map(c => ({
          nom: c.nom,
          date_obtention: c.date_obtention ? new Date(c.date_obtention).toISOString() : null,
          date_expiration: c.date_expiration ? new Date(c.date_expiration).toISOString() : null
        }));
      if (certifsClean.length) payload.certifications = certifsClean;
    }

    // Disponibilités
    if (disponibilites && Array.isArray(disponibilites)) {
      const disposClean = disponibilites
        .filter(d => d.debut && d.fin)
        .map(d => ({
          debut: new Date(d.debut).toISOString(),
          fin: new Date(d.fin).toISOString()
        }));
      if (disposClean.length) payload.disponibilites = disposClean;
    }

    await axios.post(`${API}/chauffeurs`, payload);
    setForm({ nom: "", prenom: "", email: "", telephone: "" });
    fetchChauffeurs();
    setMessage("Chauffeur créé !");
  }

  async function handleDispos(id) {
    await axios.put(`${API}/chauffeur/${id}/disponibilites`, dispos);
    setDispos([]);
    setMessage("Disponibilités mises à jour !");
    fetchChauffeurs();
  }

  async function handlePermis(id) {
    await axios.put(`${API}/chauffeur/${id}/permis`, permis);
    setPermis([]);
    setMessage("Permis mis à jour !");
    fetchChauffeurs();
  }

  async function handleCertifs(id) {
    await axios.put(`${API}/chauffeur/${id}/certifications`, certifs);
    setCertifs([]);
    setMessage("Certifications mises à jour !");
    fetchChauffeurs();
  }

  return (
    <div>
      <h2>Gestion des Chauffeurs</h2>
      {message && <div className="text-green-500">{message}</div>}
      <form onSubmit={handleCreate} className="flex flex-col gap-2 mb-4 bg-white p-4 rounded shadow">
        <div className="flex flex-col md:flex-row gap-2">
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Nom" value={form.nom} onChange={e=>setForm({...form, nom: e.target.value})} required />
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Prénom" value={form.prenom} onChange={e=>setForm({...form, prenom: e.target.value})} required />
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Email" value={form.email} onChange={e=>setForm({...form, email: e.target.value})} required />
          <input className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-full md:w-1/5" placeholder="Téléphone" value={form.telephone} onChange={e=>setForm({...form, telephone: e.target.value})} />
          <select className="border rounded px-3 py-2 w-full md:w-1/6" value={form.statut} onChange={e=>setForm({...form, statut: e.target.value})}>
            <option value="actif">Actif</option>
            <option value="inactif">Inactif</option>
            <option value="suspendu">Suspendu</option>
          </select>
        </div>
        <div className="mt-2">
          <label className="font-bold">Permis :</label>
          {form.permis.map((p, idx) => (
            <div key={idx} className="flex gap-2 mb-1">
              <input className="border rounded px-2 py-1" placeholder="Type" value={p.type} onChange={e=>{
                const permis = [...form.permis]; permis[idx].type = e.target.value; setForm({...form, permis});
              }} required />
              <input className="border rounded px-2 py-1" type="date" placeholder="Date expiration" value={p.date_expiration} onChange={e=>{
                const permis = [...form.permis]; permis[idx].date_expiration = e.target.value; setForm({...form, permis});
              }} required />
              <button type="button" className="text-red-500 font-bold" onClick={()=>{
                const permis = form.permis.filter((_,i)=>i!==idx); setForm({...form, permis: permis.length?permis:[{type:"",date_expiration:""}]});
              }}>Supprimer</button>
            </div>
          ))}
          <button type="button" className="text-blue-600 hover:underline text-sm" onClick={()=>setForm({...form, permis:[...form.permis,{type:"",date_expiration:""}]})}>+ Ajouter un permis</button>
        </div>
        <div className="mt-2">
          <label className="font-bold">Certifications :</label>
          {form.certifications.map((c, idx) => (
            <div key={idx} className="flex gap-2 mb-1">
              <input className="border rounded px-2 py-1" placeholder="Nom" value={c.nom} onChange={e=>{
                const certifications = [...form.certifications]; certifications[idx].nom = e.target.value; setForm({...form, certifications});
              }} />
              <input className="border rounded px-2 py-1" type="date" placeholder="Obtention" value={c.date_obtention} onChange={e=>{
                const certifications = [...form.certifications]; certifications[idx].date_obtention = e.target.value; setForm({...form, certifications});
              }} />
              <input className="border rounded px-2 py-1" type="date" placeholder="Expiration" value={c.date_expiration} onChange={e=>{
                const certifications = [...form.certifications]; certifications[idx].date_expiration = e.target.value; setForm({...form, certifications});
              }} />
              <button type="button" className="text-red-500 font-bold" onClick={()=>{
                const certifications = form.certifications.filter((_,i)=>i!==idx); setForm({...form, certifications: certifications.length?certifications:[{nom:"",date_obtention:"",date_expiration:""}]});
              }}>Supprimer</button>
            </div>
          ))}
          <button type="button" className="text-blue-600 hover:underline text-sm" onClick={()=>setForm({...form, certifications:[...form.certifications,{nom:"",date_obtention:"",date_expiration:""}]})}>+ Ajouter une certification</button>
        </div>
        <div className="mt-2">
          <label className="font-bold">Disponibilités :</label>
          {form.disponibilites.map((d, idx) => (
            <div key={idx} className="flex gap-2 mb-1">
              <input className="border rounded px-2 py-1" type="datetime-local" placeholder="Début" value={d.debut} onChange={e=>{
                const disponibilites = [...form.disponibilites]; disponibilites[idx].debut = e.target.value; setForm({...form, disponibilites});
              }} />
              <input className="border rounded px-2 py-1" type="datetime-local" placeholder="Fin" value={d.fin} onChange={e=>{
                const disponibilites = [...form.disponibilites]; disponibilites[idx].fin = e.target.value; setForm({...form, disponibilites});
              }} />
              <button type="button" className="text-red-500 font-bold" onClick={()=>{
                const disponibilites = form.disponibilites.filter((_,i)=>i!==idx); setForm({...form, disponibilites: disponibilites.length?disponibilites:[{debut:"",fin:""}]});
              }}>Supprimer</button>
            </div>
          ))}
          <button type="button" className="text-blue-600 hover:underline text-sm" onClick={()=>setForm({...form, disponibilites:[...form.disponibilites,{debut:"",fin:""}]})}>+ Ajouter une disponibilité</button>
        </div>
        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center gap-1 font-semibold mt-3">
          <span className="text-xl">+</span> Créer
        </button>
      </form>
      <table className="w-full text-sm mt-6 bg-white rounded shadow">
        <thead>
          <tr className="bg-blue-100">
            <th className="p-2">Nom</th>
            <th>Prénom</th>
            <th>Statut</th>
            <th>Téléphone</th>
            <th>Permis</th>
            <th>Certifications</th>
            <th>Disponibilités</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {chauffeurs.map((c) => (
            <tr key={c._id} className="border-t">
              <td>{c.nom}</td>
              <td>{c.prenom}</td>
              <td><ChauffeurStatusBadge statut={c.statut} /></td>
              <td>{c.telephone}</td>
              <td>
                {c.permis && c.permis.length > 0
                  ? c.permis.map((p, i) => (
                      <div key={i}>
                        {p.type}
                        {p.date_expiration && (
                          <span className="text-xs text-gray-500"> (exp: {new Date(p.date_expiration).toLocaleDateString()})</span>
                        )}
                      </div>
                    ))
                  : <span className="text-gray-400">-</span>
                }
              </td>
              <td>
                {c.certifications && c.certifications.length > 0
                  ? c.certifications.map((cert, i) => (
                      <div key={i}>
                        {cert.nom}
                        {cert.date_expiration && (
                          <span className="text-xs text-gray-500"> (exp: {new Date(cert.date_expiration).toLocaleDateString()})</span>
                        )}
                      </div>
                    ))
                  : <span className="text-gray-400">-</span>
                }
              </td>
              <td>
                {c.disponibilites && c.disponibilites.length > 0
                  ? c.disponibilites.map((d, i) => (
                      <div key={i}>
                        {new Date(d.debut).toLocaleDateString()} → {new Date(d.fin).toLocaleDateString()}
                      </div>
                    ))
                  : <span className="text-gray-400">-</span>
                }
              </td>
              <td>
                <button
                  className="text-blue-600 hover:underline mr-2"
                  onClick={() => setSelected(c._id)}
                >
                  Gérer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Modal/Section de modification chauffeur */}
      {selected && (
        <div className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-lg w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-red-600 font-bold text-xl"
              onClick={() => setSelected(null)}
            >
              ×
            </button>
            <h3 className="text-lg font-bold mb-2">Modifier le chauffeur</h3>
            <ChauffeurEditForm chauffeur={chauffeurs.find(ch => ch._id === selected)} onClose={() => { setSelected(null); fetchChauffeurs(); }} />
          </div>
        </div>
      )}
      {chauffeurs.length === 0 && (
        <div className="flex flex-col items-center mt-8 text-gray-500">
          <span className="text-5xl mb-2">🧑‍✈️</span>
          <span>Aucun chauffeur enregistré.<br/>Cliquez sur <b>Créer</b> pour en ajouter un.</span>
        </div>
      )}
    </div>
  );
}

// Ajouter le composant d'édition de chauffeur
function ChauffeurEditForm({ chauffeur, onClose }) {
  const [editForm, setEditForm] = React.useState({ ...chauffeur });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleChange = (e) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    // Prépare une copie à envoyer avec les dates au bon format
    const formToSend = { ...editForm };
    // Permis
    if (formToSend.permis) {
      formToSend.permis = formToSend.permis.map(p => ({
        ...p,
        date_expiration: p.date_expiration ? new Date(p.date_expiration).toISOString() : null
      }));
    }
    // Certifications
    if (formToSend.certifications) {
      formToSend.certifications = formToSend.certifications.map(c => ({
        ...c,
        date_obtention: c.date_obtention ? new Date(c.date_obtention).toISOString() : null,
        date_expiration: c.date_expiration ? new Date(c.date_expiration).toISOString() : null
      }));
    }
    // Disponibilités
    if (formToSend.disponibilites) {
      formToSend.disponibilites = formToSend.disponibilites.map(d => ({
        ...d,
        debut: d.debut ? new Date(d.debut).toISOString() : null,
        fin: d.fin ? new Date(d.fin).toISOString() : null
      }));
    }
    try {
      await axios.put(`${API}/chauffeurs/${chauffeur._id}`, formToSend);
      onClose();
    } catch (err) {
      setError("Erreur lors de la mise à jour");
    } finally {
      setSaving(false);
    }
  };

  if (!chauffeur) return null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input
        className="border rounded px-3 py-2"
        name="nom"
        value={editForm.nom}
        onChange={handleChange}
        placeholder="Nom"
        required
      />
      <input
        className="border rounded px-3 py-2"
        name="prenom"
        value={editForm.prenom}
        onChange={handleChange}
        placeholder="Prénom"
        required
      />
      <input
        className="border rounded px-3 py-2"
        name="email"
        value={editForm.email}
        onChange={handleChange}
        placeholder="Email"
      />
      <input
        className="border rounded px-3 py-2"
        name="telephone"
        value={editForm.telephone}
        onChange={handleChange}
        placeholder="Téléphone"
      />
      <select
        className="border rounded px-3 py-2"
        name="statut"
        value={editForm.statut}
        onChange={handleChange}
      >
        <option value="actif">Actif</option>
        <option value="inactif">Inactif</option>
        <option value="suspendu">Suspendu</option>
      </select>

      {/* Permis */}
      <label className="font-bold mt-2">Permis :</label>
      {(editForm.permis || []).map((p, idx) => (
        <div key={idx} className="flex gap-2 mb-1">
          <input
            className="border rounded px-2 py-1"
            placeholder="Type"
            value={p.type || ""}
            onChange={e => {
              const permis = [...(editForm.permis || [])]; permis[idx].type = e.target.value; setEditForm({ ...editForm, permis });
            }}
          />
          <input
            className="border rounded px-2 py-1"
            type="date"
            value={p.date_expiration ? p.date_expiration.slice(0, 10) : ""}
            onChange={e => {
              const permis = [...(editForm.permis || [])]; permis[idx].date_expiration = e.target.value; setEditForm({ ...editForm, permis });
            }}
          />
          <button type="button" className="text-red-500" onClick={() => {
            const permis = [...(editForm.permis || [])]; permis.splice(idx, 1); setEditForm({ ...editForm, permis });
          }}>Supprimer</button>
        </div>
      ))}
      <button type="button" className="text-blue-500 text-sm mb-2" onClick={() => setEditForm({ ...editForm, permis: [...(editForm.permis || []), { type: "", date_expiration: "" }] })}>
        + Ajouter un permis
      </button>

      {/* Certifications */}
      <label className="font-bold">Certifications :</label>
      {(editForm.certifications || []).map((c, idx) => (
        <div key={idx} className="flex gap-2 mb-1">
          <input
            className="border rounded px-2 py-1"
            placeholder="Nom"
            value={c.nom || ""}
            onChange={e => {
              const certifications = [...(editForm.certifications || [])]; certifications[idx].nom = e.target.value; setEditForm({ ...editForm, certifications });
            }}
          />
          <input
            className="border rounded px-2 py-1"
            type="date"
            value={c.date_obtention ? c.date_obtention.slice(0, 10) : ""}
            onChange={e => {
              const certifications = [...(editForm.certifications || [])]; certifications[idx].date_obtention = e.target.value; setEditForm({ ...editForm, certifications });
            }}
          />
          <input
            className="border rounded px-2 py-1"
            type="date"
            value={c.date_expiration ? c.date_expiration.slice(0, 10) : ""}
            onChange={e => {
              const certifications = [...(editForm.certifications || [])]; certifications[idx].date_expiration = e.target.value; setEditForm({ ...editForm, certifications });
            }}
          />
          <button type="button" className="text-red-500" onClick={() => {
            const certifications = [...(editForm.certifications || [])]; certifications.splice(idx, 1); setEditForm({ ...editForm, certifications });
          }}>Supprimer</button>
        </div>
      ))}
      <button type="button" className="text-blue-500 text-sm mb-2" onClick={() => setEditForm({ ...editForm, certifications: [...(editForm.certifications || []), { nom: "", date_obtention: "", date_expiration: "" }] })}>
        + Ajouter une certification
      </button>

      {/* Disponibilités */}
      <label className="font-bold">Disponibilités :</label>
      {(editForm.disponibilites || []).map((d, idx) => (
        <div key={idx} className="flex gap-2 mb-1">
          <input
            className="border rounded px-2 py-1"
            type="datetime-local"
            value={d.debut ? d.debut.slice(0, 16) : ""}
            onChange={e => {
              const disponibilites = [...(editForm.disponibilites || [])]; disponibilites[idx].debut = e.target.value; setEditForm({ ...editForm, disponibilites });
            }}
          />
          <input
            className="border rounded px-2 py-1"
            type="datetime-local"
            value={d.fin ? d.fin.slice(0, 16) : ""}
            onChange={e => {
              const disponibilites = [...(editForm.disponibilites || [])]; disponibilites[idx].fin = e.target.value; setEditForm({ ...editForm, disponibilites });
            }}
          />
          <button type="button" className="text-red-500" onClick={() => {
            const disponibilites = [...(editForm.disponibilites || [])]; disponibilites.splice(idx, 1); setEditForm({ ...editForm, disponibilites });
          }}>Supprimer</button>
        </div>
      ))}
      <button type="button" className="text-blue-500 text-sm mb-2" onClick={() => setEditForm({ ...editForm, disponibilites: [...(editForm.disponibilites || []), { debut: "", fin: "" }] })}>
        + Ajouter une disponibilité
      </button>

      {error && <div className="text-red-500">{error}</div>}
      <button
        type="submit"
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 font-semibold mt-2"
        disabled={saving}
      >
        {saving ? "Enregistrement..." : "Enregistrer"}
      </button>
    </form>
  );
}
