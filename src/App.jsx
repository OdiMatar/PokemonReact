import { useEffect } from "react";
import { Routes, Route, Link } from "react-router-dom";
import { PokemonProvider } from "./PokemonContext";
import Home from "./pages/Home";
import Favorites from "./pages/Favorites";
import Teams from "./pages/Teams";

function App() {
  // viewport meta-tag via React
  useEffect(() => {
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "viewport";
      document.head.appendChild(meta);
    }
    meta.content = "width=device-width, initial-scale=1";
  }, []);

  return (
    <PokemonProvider>
      {/* Navbar */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
        <div className="container">
          <Link className="navbar-brand fw-bold" to="/">Pokémon Teams</Link>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav ms-auto mb-2 mb-lg-0">
              <li className="nav-item"><Link className="nav-link" to="/">Home</Link></li>
              <li className="nav-item"><Link className="nav-link" to="/favorites">Favorieten</Link></li>
              <li className="nav-item"><Link className="nav-link" to="/teams">Teams</Link></li>
            </ul>
          </div>
        </div>
      </nav>

      {/* Routes */}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/teams" element={<Teams />} />
      </Routes>
    </PokemonProvider>
  );
}

export default App;
