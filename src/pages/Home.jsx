import React from "react";
import { useNavigate } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";

function Home() {
  const navigate = useNavigate();

  return (
    <>
      {/* Navbar zonder links */}
      <nav className="navbar navbar-dark bg-primary shadow-sm">
        <div className="container">
          <span className="navbar-brand fw-bold mx-auto">
            Pokémon Team Beheer
          </span>
        </div>
      </nav>

      {/* Hero / Main */}
      <section className="bg-body-tertiary">
        <div className="container">
          <div className="row align-items-center py-5 gy-4">
            {/* Tekstblok */}
            <div className="col-12 col-lg-7">
              <h1 className="display-5 fw-bold text-primary mb-3">
                Bouw je ultieme Pokémon-teams
              </h1>
              <p className="lead text-secondary">
                Maak, beheer en personaliseer je eigen teams. Voeg je favoriete
                Pokémon toe en houd overzicht over al je teams.
              </p>

              <button
                className="btn btn-primary btn-lg"
                onClick={() => navigate("/teams")}
              >
                Ga naar Teams
              </button>
            </div>

            {/* Alleen dit kaartje blijft */}
            <div className="col-12 col-lg-5">
              <div className="card shadow-sm border-0 h-100">
                <div className="card-body p-4">
                  <h2 className="h4 fw-semibold mb-3">Snel aan de slag</h2>
                  <ul className="mb-0">
                    <li className="mb-2">Voeg Pokémon toe met één klik</li>
                    <li className="mb-2">Sleep om volgorde te wijzigen</li>
                    <li className="mb-2">Bekijk stats en type-matchups</li>
                    <li className="mb-2">Synchroniseer tussen apparaten</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* 👇 Hele info-cards rij verwijderd */}
        </div>
      </section>
    </>
  );
}

export default Home;
