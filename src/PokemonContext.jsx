import { createContext, useContext, useEffect, useState } from "react";

const PokemonContext = createContext();

export function usePokemon() {
  return useContext(PokemonContext);
}

// Helpers voor localStorage
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) ?? fallback;
  } catch {
    return fallback;
  }
}

export function PokemonProvider({ children }) {
  // Laad beginnende data uit localStorage
  const [favorites, setFavorites] = useState(() =>
    loadFromStorage("favorites", [])
  );
  const [teams, setTeams] = useState(() =>
    loadFromStorage("teams", {
      alpha: [],
      seek: [],
      crazy: [],
    })
  );

  // Bewaar wijzigingen
  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("teams", JSON.stringify(teams));
  }, [teams]);

  // Favorites
  const addFavorite = (pokemon) => {
    setFavorites((prev) => (prev.includes(pokemon) ? prev : [...prev, pokemon]));
  };

  const removeFavorite = (pokemon) => {
    setFavorites((prev) => prev.filter((p) => p !== pokemon));
  };

  // Teams
  const addTeam = (name) => {
    const key = String(name || "").trim();
    if (!key) return;

    // voorkomen dat "Alpha" en "alpha" dubbel worden
    const exists = Object.keys(teams).some((k) => k.toLowerCase() === key.toLowerCase());
    if (exists) return;

    setTeams((prev) => ({ ...prev, [key]: [] }));
  };

  const removeTeam = (name) => {
    setTeams((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const renameTeam = (oldName, newName) => {
    const newKey = String(newName || "").trim();
    if (!newKey || oldName === newKey) return;

    setTeams((prev) => {
      if (prev[newKey]) {
        // naam bestaat al → niet overschrijven
        return prev;
      }
      const { [oldName]: oldList, ...rest } = prev;
      return { ...rest, [newKey]: oldList || [] };
    });
  };

  const addToTeam = (team, pokemon) => {
    setTeams((prev) => {
      const current = prev[team] ?? [];
      if (current.includes(pokemon) || current.length >= 6) return prev;
      return { ...prev, [team]: [...current, pokemon] };
    });
  };

  const removeFromTeam = (team, pokemon) => {
    setTeams((prev) => {
      const current = prev[team] ?? [];
      return { ...prev, [team]: current.filter((p) => p !== pokemon) };
    });
  };

  return (
    <PokemonContext.Provider
      value={{
        favorites,
        addFavorite,
        removeFavorite,
        teams,
        addTeam,
        removeTeam,
        renameTeam,
        addToTeam,
        removeFromTeam,
      }}
    >
      {children}
    </PokemonContext.Provider>
  );
}
