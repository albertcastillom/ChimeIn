import { NavLink } from "react-router-dom";
import "./Header.css";

export default function Header() {
  return (
    <div className="header-container">
      <div className="header-content">
        <h1 className="header-title">ChimeIn</h1>
        <nav className="header-nav">
          <NavLink to="/" end className="header-btn">Home</NavLink>
          <NavLink to="/upload" className="header-btn">Upload</NavLink>
          <NavLink to="/playlists" className="header-btn">Playlists</NavLink>
          <button className="header-btn">My Account</button>
        </nav>
      </div>
    </div>
  );
}
