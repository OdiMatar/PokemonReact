import { useEffect, useMemo, useRef, useState } from "react";
import { usePokemon } from "../PokemonContext";

function Favorites() {
  const { favorites, removeFavorite } = usePokemon();

  // Kleine “flash” melding wanneer de lijst verandert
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

  const count = favorites.length;

  // Capitalize helper
  const proper = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // Sprite op naam + fallback (werkt ook voor de meeste varianten)
  const spriteFor = (name) =>
    `https://img.pokemondb.net/sprites/home/normal/${name}.png`;

  return (
    <section className="bg-body-tertiary">
      <div className="container py-5">
        <div className="d-flex align-items-center gap-3 mb-4">
          <h1 className="display-6 fw-bold text-primary mb-0">Favoriete Pokémon</h1>
          <span
            className={
              "badge " +
              (justUpdated
                ? "bg-success-subtle text-success-emphasis"
                : "bg-primary-subtle text-primary-emphasis")
            }
          >
            {count} favoriet{count === 1 ? "" : "en"}
          </span>
        </div>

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
              <p className="text-secondary mb-0">
                Voeg Pokémon toe aan je favorieten via de lijsten.
              </p>
            </div>
          </div>
        ) : (
          <div className="row g-3">
            {favorites.map((name) => (
              <div key={name} className="col-6 col-sm-4 col-md-3 col-lg-2">
                <div className="card h-100 shadow-sm border-0 text-center">
                  <div className="p-3">
                    <img
                      src={spriteFor(name)}
                      alt={name}
                      className="img-fluid"
                      style={{ maxHeight: 96, objectFit: "contain" }}
                      onError={(e) => {
                        // Fallback naar pokéball als een sprite ontbreekt
                        e.currentTarget.src =
                          "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png";
                      }}
                    />
                  </div>
                  <div className="card-body pt-0">
                    <h3 className="h6 fw-bold text-capitalize mb-3">
                      {proper(name)}
                    </h3>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => removeFavorite(name)}
                    >
                      Verwijderen
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Favorites;
