import React, { useEffect, useMemo, useState } from "react";
import { usePokemon } from "../PokemonContext";
import PokemonList from "../components/PokemonList";

/** Eenvoudige modals (geen extra libs) */
function SimpleModal({ open, title, children, onClose, onSave, saveLabel = "Opslaan", disabled = false }) {
  if (!open) return null;
  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100"
      style={{ background: "rgba(0,0,0,.35)", zIndex: 1050 }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3 shadow position-absolute start-50 top-50 translate-middle"
        style={{ width: "min(520px, 92vw)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3 border-bottom d-flex align-items-center justify-content-between">
          <h5 className="mb-0">{title}</h5>
          <button className="btn btn-sm btn-outline-secondary" onClick={onClose}>Sluiten</button>
        </div>
        <div className="p-3">{children}</div>
        <div className="p-3 pt-0 d-flex justify-content-end gap-2">
          <button className="btn btn-secondary" onClick={onClose}>Annuleren</button>
          <button className="btn btn-primary" onClick={onSave} disabled={disabled}>{saveLabel}</button>
        </div>
      </div>
    </div>
  );
}

// helper voor sprites
const spriteFor = (name) =>
  `https://img.pokemondb.net/sprites/home/normal/${name}.png`;

function Teams() {
  const { teams, removeFromTeam, addToTeam, addTeam, removeTeam, renameTeam } = usePokemon();
  const teamKeys = useMemo(() => Object.keys(teams), [teams]);

  const [selectedTeam, setSelectedTeam] = useState(teamKeys[0] || "");

  // als een team verwijderd wordt, update selectie
  useEffect(() => {
    if (!selectedTeam || !teams[selectedTeam]) {
      setSelectedTeam(teamKeys[0] || "");
    }
  }, [teamKeys.join("|")]);

  // Modal state: nieuw team
  const [showNew, setShowNew] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");

  // Modal state: hernoemen
  const [showRename, setShowRename] = useState(false);
  const [renameOld, setRenameOld] = useState("");
  const [renameValue, setRenameValue] = useState("");

  const openNewTeam = () => {
    setNewTeamName("");
    setShowNew(true);
  };
  const saveNewTeam = () => {
    const key = newTeamName.trim();
    if (!key) return;
    if (teamKeys.some((k) => k.toLowerCase() === key.toLowerCase())) {
      alert("Er bestaat al een team met deze naam.");
      return;
    }
    addTeam(key);
    setSelectedTeam(key);
    setShowNew(false);
  };

  const openRename = (team) => {
    setRenameOld(team);
    setRenameValue(team);
    setShowRename(true);
  };
  const saveRename = () => {
    const next = renameValue.trim();
    if (!next || next === renameOld) {
      setShowRename(false);
      return;
    }
    if (teamKeys.some((k) => k.toLowerCase() === next.toLowerCase())) {
      alert("Er bestaat al een team met deze naam.");
      return;
    }
    renameTeam(renameOld, next);
    setSelectedTeam(next);
    setShowRename(false);
  };

  const handleRemoveTeam = (team) => {
    if (!team) return;
    if (window.confirm(`Team "${team}" verwijderen?`)) {
      removeTeam(team);
      if (selectedTeam === team) {
        const remaining = teamKeys.filter((t) => t !== team);
        setSelectedTeam(remaining[0] || "");
      }
    }
  };

  return (
    <>
      {/* Headerbar */}
      <nav className="navbar navbar-dark bg-primary shadow-sm">
        <div className="container">
          <span className="navbar-brand fw-bold mx-auto">Pokémon Team Beheer</span>
        </div>
      </nav>

      <section className="bg-body-tertiary">
        <div className="container py-5">
          <div className="mb-4">
            <h1 className="display-6 fw-bold text-primary mb-2">Mijn Teams</h1>
            <p className="text-secondary mb-0">
              Links kies je een team en voeg je Pokémon toe. Rechts staat het overzicht. Op mobiel stapelt dit automatisch.
            </p>
          </div>

          <div className="row gy-4">
            {/* Linkerkolom */}
            <div className="col-12 col-lg-6">
              <div className="card shadow-sm border-0 mb-3">
                <div className="card-body">
                  <div className="d-flex align-items-center justify-content-between mb-3">
                    <h2 className="h5 fw-semibold mb-0">Team selecteren</h2>
                    <button className="btn btn-sm btn-primary" onClick={openNewTeam}>
                      Nieuw team
                    </button>
                  </div>

                  {teamKeys.length === 0 ? (
                    <div className="alert alert-info mb-0">Je hebt nog geen teams aangemaakt.</div>
                  ) : (
                    <div className="input-group">
                      <label className="input-group-text" htmlFor="teamSelect">Team</label>
                      <select
                        id="teamSelect"
                        className="form-select"
                        value={selectedTeam}
                        onChange={(e) => setSelectedTeam(e.target.value)}
                      >
                        {teamKeys.map((team) => (
                          <option key={team} value={team}>
                            {team.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Zoek + lijst */}
              <div className="card shadow-sm border-0">
                <div className="card-body">
                  <h2 className="h5 fw-semibold mb-3">
                    {selectedTeam ? (
                      <>
                        Zoek &amp; voeg toe aan{" "}
                        <span className="text-primary">{selectedTeam.toUpperCase()}</span>
                      </>
                    ) : (
                      "Zoek & voeg toe"
                    )}
                  </h2>

                  {selectedTeam ? (
                    <PokemonList
                      onAdd={(pokemon) => addToTeam(selectedTeam, pokemon)}
                      showSearch
                      allowAdd
                    />
                  ) : (
                    <div className="alert alert-warning mb-0">Selecteer eerst een team om Pokémon toe te voegen.</div>
                  )}
                </div>
              </div>
            </div>

            {/* Rechterkolom */}
            <div className="col-12 col-lg-6">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <h2 className="h5 fw-semibold mb-0">Overzicht</h2>
                <span className="badge bg-primary-subtle text-primary-emphasis">
                  {teamKeys.length} team{teamKeys.length === 1 ? "" : "s"}
                </span>
              </div>

              {teamKeys.length === 0 ? (
                <div className="card shadow-sm border-0">
                  <div className="card-body text-center text-secondary">Nog geen teams om te tonen.</div>
                </div>
              ) : (
                teamKeys.map((team) => {
                  const list = teams[team] || [];
                  return (
                    <div className="card shadow-sm border-0 mb-3" key={team}>
                      <div className="card-body">
                        <div className="d-flex align-items-center justify-content-between mb-3">
                          <h3 className="h6 fw-bold mb-0">Team {team.toUpperCase()}</h3>
                          <div className="d-flex gap-2 align-items-center">
                            <span className="badge text-bg-light">{list.length} Pokémon</span>
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => openRename(team)}
                            >
                              Bewerken
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleRemoveTeam(team)}
                            >
                              Verwijder team
                            </button>
                          </div>
                        </div>

                        {list.length === 0 ? (
                          <p className="text-secondary mb-0">Geen Pokémon in dit team.</p>
                        ) : (
                          <ul className="list-group list-group-flush">
                            {list.map((p) => (
                              <li
                                key={p}
                                className="list-group-item d-flex align-items-center justify-content-between px-0"
                              >
                                <div className="d-flex align-items-center gap-3">
                                  <img
                                    src={spriteFor(p)}
                                    alt={p}
                                    width="40"
                                    height="40"
                                    style={{ objectFit: "contain" }}
                                    onError={(e) => {
                                      e.currentTarget.src =
                                        "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png";
                                    }}
                                  />
                                  <span className="fw-medium text-capitalize">{p}</span>
                                </div>

                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => removeFromTeam(team, p)}
                                >
                                  Verwijderen
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Modal: Nieuw team */}
      <SimpleModal
        open={showNew}
        title="Nieuw team aanmaken"
        onClose={() => setShowNew(false)}
        onSave={saveNewTeam}
        saveLabel="Toevoegen"
        disabled={!newTeamName.trim()}
      >
        <label className="form-label">Teamnaam</label>
        <input
          type="text"
          className="form-control"
          placeholder="Bijv. Elite, Fire, Water..."
          value={newTeamName}
          onChange={(e) => setNewTeamName(e.target.value)}
          autoFocus
        />
      </SimpleModal>

      {/* Modal: Team hernoemen */}
      <SimpleModal
        open={showRename}
        title={`Team hernoemen`}
        onClose={() => setShowRename(false)}
        onSave={saveRename}
        saveLabel="Opslaan"
        disabled={!renameValue.trim() || renameValue.trim() === renameOld}
      >
        <div className="mb-2 text-secondary small">
          Huidig: <strong>{renameOld.toUpperCase()}</strong>
        </div>
        <label className="form-label">Nieuwe naam</label>
        <input
          type="text"
          className="form-control"
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          autoFocus
        />
      </SimpleModal>
    </>
  );
}

export default Teams;
