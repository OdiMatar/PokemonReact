// src/components/Favorites.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { usePokemon } from "../PokemonContext";

function Favorites() {
  const {
    favorites = [],
    removeFavorite = () => {},
    teams = {},                 // { [teamName]: string[] }
    addToTeam = () => false,    // (teamName, pokemonName) => boolean
    //removeFromTeam = () => {},  // (teamName, pokemonName) => void
  } = usePokemon();

  // ---- UI flash bij wijziging favorieten ----
  const prevCount = useRef(favorites.length);
  const [justUpdated, setJustUpdated] = useState(false);
  useEffect(() => {
    if (prevCount.current !== favorites.length) {
      setJustUpdated(true);
      const t = setTimeout(() => setJustUpdated(false), 1200);
      prevCount.current = favorites.length;
      return () => clearTimeout(t);
    }
  }, [favorites.length]);

  // ---- Helpers ----
  const proper = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const spriteFor = (name) =>
    `https://img.pokemondb.net/sprites/home/normal/${name}.png`;
  const chip = (t, cls = "bg-primary-subtle text-primary-emphasis") => (
    <span key={t} className={`badge ${cls} me-1 text-uppercase`}>{t}</span>
  );
  const genderText = (rate) => {
    if (rate === -1) return "Genderless";
    const female = Math.round((rate / 8) * 100);
    const male = 100 - female;
    return `♂ ${male}% • ♀ ${female}%`;
  };

  // ---- Teams integratie (zoals jouw Teams.jsx) ----
  const teamKeys = useMemo(() => Object.keys(teams), [teams]);
  const [selectedTeam, setSelectedTeam] = useState(teamKeys[0] || "");
  useEffect(() => {
    if (!selectedTeam || !teams[selectedTeam]) {
      setSelectedTeam(teamKeys[0] || "");
    }
  }, [teamKeys.join("|")]); // eslint-disable-line
  const teamHas = (teamName, mon) => (teams[teamName] || []).includes(mon);

  // visuele feedback bij “toegevoegd”
  const [justAdded, setJustAdded] = useState({}); // { [`${team}:${name}`]: true }
  const flash = (key) => {
    setJustAdded((s) => ({ ...s, [key]: true }));
    setTimeout(() => {
      setJustAdded((s) => {
        const { [key]: _, ...rest } = s;
        return rest;
      });
    }, 900);
  };

  // ---- Detail-state per Pokémon ----
  const [open, setOpen] = useState({});        // { [name]: boolean }
  const [loading, setLoading] = useState({});   // { [name]: boolean }
  const [error, setError] = useState({});       // { [name]: string|null }
  const [details, setDetails] = useState({});   // { [name]: DetailedInfo }
  const [activeTab, setActiveTab] = useState({}); // { [name]: 'overview'|'damage'|'evo'|'moves'|'enc' }

  const toggleDetails = async (name) => {
    const willOpen = !open[name];
    setOpen((s) => ({ ...s, [name]: willOpen }));
    setError((e) => ({ ...e, [name]: null }));
    if (!willOpen) return;

    setActiveTab((t) => ({ ...t, [name]: t[name] || "overview" }));
    if (details[name]) return; // al geladen

    try {
      setLoading((l) => ({ ...l, [name]: true }));

      // 1) Basis
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name.toLowerCase()}`);
      if (!res.ok) throw new Error(`Kon gegevens voor ${name} niet ophalen (${res.status})`);
      const data = await res.json();
      const base = {
        id: data.id,
        height_m: (data.height ?? 0) / 10,
        weight_kg: (data.weight ?? 0) / 10,
        base_experience: data.base_experience ?? null,
        types: (data.types || []).map((t) => t.type.name),
        abilities: (data.abilities || []).map((a) => ({
          name: a.ability.name,
          hidden: a.is_hidden,
        })),
        stats: (data.stats || []).map((s) => ({
          name: s.stat.name,
          base: s.base_stat,
        })),
        sprite:
          data.sprites?.other?.["official-artwork"]?.front_default ||
          data.sprites?.front_default ||
          spriteFor(name),
        moves: data.moves || [],
      };

      // 2) Species
      const spRes = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${base.id}`);
      if (!spRes.ok) throw new Error(`Kon species-gegevens niet ophalen (${spRes.status})`);
      const sp = await spRes.json();

      const chooseText = (entries, pref = "nl") => {
        const byLang = (lang) =>
          entries?.find((e) => e.language?.name === lang)?.flavor_text?.replace(/\s+/g, " ");
        return byLang(pref) || byLang("en") || "";
      };

      const species = {
        flavor: chooseText(sp.flavor_text_entries || []),
        growth_rate: sp.growth_rate?.name || null,
        capture_rate: sp.capture_rate ?? null,
        gender_rate: sp.gender_rate,
        egg_groups: (sp.egg_groups || []).map((g) => g.name),
        habitat: sp.habitat?.name || null,
        generation: sp.generation?.name || null,
        evo_chain_url: sp.evolution_chain?.url || null,
      };

      // 3) Evolutieketen
      let evolution = [];
      if (species.evo_chain_url) {
        const evoRes = await fetch(species.evo_chain_url);
        if (evoRes.ok) {
          const evo = await evoRes.json();
          const walk = (node, arr = [], stage = 1) => {
            if (!node) return arr;
            arr.push({ name: node.species.name, stage });
            (node.evolves_to || []).forEach((child) => walk(child, arr, stage + 1));
            return arr;
          };
          evolution = walk(evo.chain, []);
        }
      }

      // 4) Type-effectiveness
      const typeJsons = await Promise.all(
        base.types.map((t) =>
          fetch(`https://pokeapi.co/api/v2/type/${t}`).then((r) => r.json())
        )
      );
      const mult = {};
      const apply = (list = [], factor) => {
        list.forEach((t) => (mult[t.name] = (mult[t.name] ?? 1) * factor));
      };
      typeJsons.forEach((tj) => {
        const dr = tj.damage_relations;
        apply(dr.double_damage_from, 2);
        apply(dr.half_damage_from, 0.5);
        apply(dr.no_damage_from, 0);
      });
      const effectiveness = {
        immune: Object.entries(mult).filter(([, v]) => v === 0).map(([k]) => k),
        resist: Object.entries(mult).filter(([, v]) => v > 0 && v < 1).map(([k]) => k),
        weak: Object.entries(mult).filter(([, v]) => v > 1).map(([k]) => k),
        neutral: Object.entries(mult).filter(([, v]) => v === 1).map(([k]) => k),
      };

      // 5) Encounters
      let encounters = [];
      try {
        const encRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${base.id}/encounters`);
        if (encRes.ok) {
          const enc = await encRes.json();
          encounters = enc.map((e) => ({
            area: e.location_area?.name,
            versions: e.version_details?.map((v) => v.version?.name),
          }));
        }
      } catch { /* zwijgend */ }

      // 6) Moves – top 8 level-up (hoogste levels eerst)
      const levelUpMoves = (base.moves || [])
        .flatMap((m) =>
          (m.version_group_details || [])
            .filter((d) => d.move_learn_method?.name === "level-up")
            .map((d) => ({ name: m.move.name, level: d.level_learned_at || 0 }))
        )
        .filter((m) => m.level > 0)
        .sort((a, b) => b.level - a.level);
      const topMoves = [];
      const seen = new Set();
      for (const m of levelUpMoves) {
        if (!seen.has(m.name)) {
          topMoves.push(m);
          seen.add(m.name);
        }
        if (topMoves.length >= 8) break;
      }

      setDetails((d) => ({
        ...d,
        [name]: { ...base, species, evolution, effectiveness, encounters, topMoves },
      }));
    } catch (err) {
      setError((e) => ({ ...e, [name]: err.message || "Onbekende fout" }));
    } finally {
      setLoading((l) => ({ ...l, [name]: false }));
    }
  };

  // ---- UI ----
  const count = favorites.length;

  return (
    <section className="bg-body-tertiary">
      <div className="container py-5">
        {/* Header */}
        <div className="d-flex align-items-center gap-3 mb-3">
          <h1 className="display-6 fw-bold text-primary mb-0">Favoriete Pokémon</h1>
          <span className={"badge " + (justUpdated
            ? "bg-success-subtle text-success-emphasis"
            : "bg-primary-subtle text-primary-emphasis")}>
            {count} favoriet{count === 1 ? "" : "en"}
          </span>
        </div>

        {/* Team selecteren */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body d-flex align-items-center gap-3 flex-wrap">
            <div className="input-group" style={{ maxWidth: 420 }}>
              <label className="input-group-text" htmlFor="favTeamSelect">Team</label>
              <select
                id="favTeamSelect"
                className="form-select"
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                disabled={teamKeys.length === 0}
              >
                {teamKeys.length === 0 ? (
                  <option>Geen teams (maak er één op de Teams-pagina)</option>
                ) : (
                  teamKeys.map((t) => (
                    <option key={t} value={t}>
                      {t.toUpperCase()} ({teams[t]?.length || 0})
                    </option>
                  ))
                )}
              </select>
            </div>
            {selectedTeam && (
              <div className="text-secondary">
                Actief: <strong>{selectedTeam.toUpperCase()}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Favorieten */}
        {count === 0 ? (
          <div className="card shadow-sm border-0">
            <div className="card-body text-center py-5">
              <img
                src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png"
                alt="Pokéball"
                width="64"
                height="64"
                className="mb-3 opacity-75"
              />
              <h2 className="h5 fw-semibold mb-2">Nog geen favorieten</h2>
              <p className="text-secondary mb-0">Voeg Pokémon toe aan je favorieten via de lijsten.</p>
            </div>
          </div>
        ) : (
          <div className="row g-3">
            {favorites.map((name) => {
              const inSelected = selectedTeam ? teamHas(selectedTeam, name) : false;
              const info = details[name];
              const isOpen = !!open[name];
              const isLoading = !!loading[name];
              const err = error[name];

              return (
                <div key={name} className="col-12 col-sm-6 col-md-4 col-lg-3">
                  <div className={`card h-100 shadow-sm border-0 text-center ${
                    justAdded[`${selectedTeam}:${name}`] ? "border border-success" : ""
                  }`}>
                    <div className="p-3">
                      <img
                        src={spriteFor(name)}
                        alt={name}
                        className="img-fluid"
                        style={{ maxHeight: 96, objectFit: "contain" }}
                        onError={(e) => {
                          e.currentTarget.src =
                            "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png";
                        }}
                      />
                    </div>

                    <div className="card-body pt-0 d-flex flex-column">
                      <h3 className="h6 fw-bold text-capitalize mb-2">{proper(name)}</h3>

                      {/* Snelle team-knop */}
                      <button
                        className={`btn btn-sm ${inSelected ? "btn-success" : "btn-outline-success"}`}
                        disabled={!selectedTeam || inSelected}
                        onClick={() => {
                          if (!selectedTeam) return;
                          const ok = addToTeam(selectedTeam, name);
                          if (ok) flash(`${selectedTeam}:${name}`);
                        }}
                        title={
                          !selectedTeam
                            ? "Geen team geselecteerd"
                            : inSelected
                            ? "Deze Pokémon zit al in het geselecteerde team"
                            : `Voeg toe aan ${selectedTeam.toUpperCase()}`
                        }
                      >
                        {!selectedTeam ? "Selecteer team"
                          : inSelected ? "In team ✓"
                          : `Naar ${selectedTeam.toUpperCase()}`}
                      </button>

                      {/* Ander team via dropdown */}
                      <div className="dropup mt-2">
                        <button
                          className="btn btn-sm btn-outline-primary dropdown-toggle w-100"
                          data-bs-toggle="dropdown"
                          aria-expanded="false"
                          disabled={teamKeys.length === 0}
                        >
                          Aan ander team toevoegen
                        </button>
                        <ul className="dropdown-menu dropdown-menu-end w-100">
                          {teamKeys.length === 0 ? (
                            <li className="dropdown-item text-secondary">Geen teams beschikbaar</li>
                          ) : (
                            teamKeys.map((t) => {
                              const inThis = teamHas(t, name);
                              return (
                                <li key={t}>
                                  <button
                                    className="dropdown-item d-flex justify-content-between align-items-center"
                                    disabled={inThis}
                                    onClick={() => {
                                      const ok = addToTeam(t, name);
                                      if (ok) flash(`${t}:${name}`);
                                    }}
                                  >
                                    <span>
                                      {t.toUpperCase()}{" "}
                                      <span className="text-secondary">({teams[t]?.length || 0})</span>
                                    </span>
                                    {inThis && <span className="badge text-bg-success">al in team</span>}
                                  </button>
                                </li>
                              );
                            })
                          )}
                        </ul>
                      </div>

                      {/* Details toggle + Verwijderen */}
                      <div className="d-flex gap-2 justify-content-center mt-2">
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => toggleDetails(name)}
                          aria-expanded={isOpen}
                          aria-controls={`details-${name}`}
                        >
                          {isOpen ? "Verberg details" : "Details"}
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => removeFavorite(name)}
                        >
                          Verwijderen
                        </button>
                      </div>

                      {/* DETAILS PANEEL */}
                      {isOpen && (
                        <div id={`details-${name}`} className="text-start mt-3 border-top pt-3 small">
                          {isLoading && <p className="mb-0 text-secondary">Bezig met laden…</p>}
                          {err && <div className="alert alert-danger py-2 mb-0">{err}</div>}
                          {!isLoading && !err && info && (
                            <>
                              {/* Tabs */}
                              <ul className="nav nav-pills mb-3">
                                {[
                                  ["overview", "Overzicht"],
                                  ["damage", "Effectiveness"],
                                  ["evo", "Evoluties"],
                                  ["moves", "Moves"],
                                  ["enc", "Encounters"],
                                ].map(([key, label]) => (
                                  <li className="nav-item" key={key}>
                                    <button
                                      className={`nav-link ${activeTab[name] === key ? "active" : ""}`}
                                      onClick={() => setActiveTab((t) => ({ ...t, [name]: key }))}
                                    >
                                      {label}
                                    </button>
                                  </li>
                                ))}
                              </ul>

                              {/* Panels */}
                              {activeTab[name] === "overview" && (
                                <>
                                  <div className="d-flex align-items-center gap-2 mb-2">
                                    <img
                                      src={info.sprite}
                                      alt={`${name} artwork`}
                                      width="56"
                                      height="56"
                                      style={{ objectFit: "contain" }}
                                      onError={(e) => {
                                        e.currentTarget.src =
                                          "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png";
                                      }}
                                    />
                                    <div>
                                      <div className="text-secondary">
                                        #{info.id} • {info.height_m} m • {info.weight_kg} kg • {info.base_experience ?? "—"} XP
                                      </div>
                                      <div>{info.types.map((t) => chip(t))}</div>
                                    </div>
                                  </div>

                                  {info.species.flavor && <p className="mb-2">{info.species.flavor}</p>}

                                  <div className="row g-2">
                                    <div className="col-6">
                                      <div className="fw-semibold">Growth</div>
                                      <div className="text-capitalize">{info.species.growth_rate || "—"}</div>
                                    </div>
                                    <div className="col-6">
                                      <div className="fw-semibold">Capture rate</div>
                                      <div>{info.species.capture_rate ?? "—"}</div>
                                    </div>
                                    <div className="col-6">
                                      <div className="fw-semibold">Gender</div>
                                      <div>{genderText(info.species.gender_rate)}</div>
                                    </div>
                                    <div className="col-6">
                                      <div className="fw-semibold">Generation</div>
                                      <div className="text-capitalize">{info.species.generation || "—"}</div>
                                    </div>
                                    <div className="col-12">
                                      <div className="fw-semibold">Egg groups</div>
                                      <div className="text-capitalize">
                                        {info.species.egg_groups.length ? info.species.egg_groups.join(", ") : "—"}
                                      </div>
                                    </div>
                                    {info.species.habitat && (
                                      <div className="col-12">
                                        <div className="fw-semibold">Habitat</div>
                                        <div className="text-capitalize">{info.species.habitat}</div>
                                      </div>
                                    )}
                                  </div>

                                  <div className="mt-3">
                                    <div className="fw-semibold mb-1">Abilities</div>
                                    <div className="d-flex flex-wrap gap-1">
                                      {info.abilities.map((a) => (
                                        <span
                                          key={a.name}
                                          className={`badge ${a.hidden ? "bg-warning-subtle text-warning-emphasis" : "bg-body-secondary"} text-uppercase`}
                                          title={a.hidden ? "Hidden Ability" : "Ability"}
                                        >
                                          {a.name}{a.hidden ? " (hidden)" : ""}
                                        </span>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="mt-3">
                                    <div className="fw-semibold mb-1">Stats</div>
                                    <div className="d-grid gap-1">
                                      {info.stats.map((s) => (
                                        <div key={s.name}>
                                          <div className="d-flex justify-content-between">
                                            <span className="text-capitalize">{s.name}</span>
                                            <span className="fw-semibold">{s.base}</span>
                                          </div>
                                          <div className="progress" style={{ height: 6 }}>
                                            <div
                                              className="progress-bar"
                                              role="progressbar"
                                              style={{ width: `${Math.min(100, (s.base / 160) * 100)}%` }}
                                              aria-valuenow={s.base}
                                              aria-valuemin={0}
                                              aria-valuemax={160}
                                            />
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </>
                              )}

                              {activeTab[name] === "damage" && (
                                <div className="row g-2">
                                  <div className="col-6">
                                    <div className="fw-semibold mb-1">Zwak tegen (x2+)</div>
                                    <div>{info.effectiveness.weak.length ? info.effectiveness.weak.map((t) => chip(t, "bg-danger-subtle text-danger-emphasis")) : "—"}</div>
                                  </div>
                                  <div className="col-6">
                                    <div className="fw-semibold mb-1">Resist (x0.5-)</div>
                                    <div>{info.effectiveness.resist.length ? info.effectiveness.resist.map((t) => chip(t, "bg-success-subtle text-success-emphasis")) : "—"}</div>
                                  </div>
                                  <div className="col-6">
                                    <div className="fw-semibold mb-1">Immuun (x0)</div>
                                    <div>{info.effectiveness.immune.length ? info.effectiveness.immune.map((t) => chip(t, "bg-secondary-subtle text-secondary-emphasis")) : "—"}</div>
                                  </div>
                                  <div className="col-6">
                                    <div className="fw-semibold mb-1">Neutraal (x1)</div>
                                    <div>{info.effectiveness.neutral.length ? info.effectiveness.neutral.map((t) => chip(t, "bg-body-secondary")) : "—"}</div>
                                  </div>
                                </div>
                              )}

                              {activeTab[name] === "evo" && (
                                <>
                                  {info.evolution.length === 0 ? (
                                    <div className="text-secondary">Geen evolutiedata.</div>
                                  ) : (
                                    <div className="d-flex flex-wrap align-items-center gap-3">
                                      {info.evolution.map((ev, idx) => (
                                        <div key={`${ev.name}-${idx}`} className="text-center">
                                          <img
                                            src={spriteFor(ev.name)}
                                            alt={ev.name}
                                            width="64"
                                            height="64"
                                            onError={(e) => {
                                              e.currentTarget.src =
                                                "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png";
                                            }}
                                          />
                                          <div className="small text-capitalize mt-1">
                                            {ev.name} <span className="text-secondary">(stage {ev.stage})</span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </>
                              )}

                              {activeTab[name] === "moves" && (
                                <>
                                  {info.topMoves.length === 0 ? (
                                    <div className="text-secondary">Geen level-up moves gevonden.</div>
                                  ) : (
                                    <ul className="list-unstyled mb-0">
                                      {info.topMoves.map((m) => (
                                        <li key={m.name} className="d-flex justify-content-between border-bottom py-1">
                                          <span className="text-capitalize">{m.name.replaceAll("-", " ")}</span>
                                          <span className="badge bg-body-secondary">Lv. {m.level}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </>
                              )}

                              {activeTab[name] === "enc" && (
                                <>
                                  {info.encounters.length === 0 ? (
                                    <div className="text-secondary">Geen encounter-informatie beschikbaar.</div>
                                  ) : (
                                    <ul className="list-unstyled mb-0">
                                      {info.encounters.slice(0, 8).map((e, i) => (
                                        <li key={i} className="mb-1">
                                          <span className="text-capitalize">{(e.area || "").replaceAll("-", " ")}</span>
                                          {e.versions?.length ? (
                                            <span className="ms-2 text-secondary">
                                              ({e.versions.slice(0, 4).join(", ")})
                                            </span>
                                          ) : null}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default Favorites;
