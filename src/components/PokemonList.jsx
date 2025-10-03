import { useEffect, useMemo, useState } from "react";
import { usePokemon } from "../PokemonContext";

function PokemonList() {
  const [pokemons, setPokemons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  const { addFavorite, addToTeam, teams } = usePokemon();
  const teamKeys = useMemo(() => Object.keys(teams), [teams]);

  useEffect(() => {
    const fetchPokemons = async () => {
      try {
        const res = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1008");
        const data = await res.json();

        const enriched = data.results.map((p) => {
          const id = p.url.split("/")[6];
          return {
            name: p.name,
            id,
            sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
          };
        });

        setPokemons(enriched);
      } catch (error) {
        console.error("Fout bij ophalen Pokémon:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPokemons();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return pokemons.filter((p) => p.name.toLowerCase().includes(q));
  }, [pokemons, query]);

  if (loading) return <p>Pokémon worden geladen...</p>;

  const label = (k) => k.toUpperCase();

  return (
    <div>
      <h2>Pokémon Lijst</h2>

      <input
        type="search"
        className="form-control mb-3"
        placeholder="Zoek Pokémon..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {query.trim() === "" ? (
        <p className="text-secondary">Begin met typen om Pokémon te zoeken.</p>
      ) : filtered.length === 0 ? (
        <p className="text-secondary">Geen resultaten voor “{query}”.</p>
      ) : (
        <div className="pokemon-grid">
          {filtered.map((p) => (
            <div className="pokemon-card" key={p.name}>
              <img src={p.sprite} alt={p.name} />
              <h3 className="text-capitalize">{p.name}</h3>

              <button className="btn btn-sm btn-outline-warning mb-2" onClick={() => addFavorite(p.name)}>
                ⭐ Favoriet
              </button>

              <div className="d-flex flex-wrap gap-2">
                {teamKeys.length === 0 ? (
                  <small className="text-secondary">Geen teams beschikbaar.</small>
                ) : (
                  teamKeys.map((team) => (
                    <button
                      key={team}
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => addToTeam(team, p.name)}
                      title={`Voeg toe aan ${label(team)}`}
                    >
                      + {label(team)}
                    </button>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PokemonList;
