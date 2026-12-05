import { NavLink } from "react-router-dom";
import "./Header.css";

export default function Header() {
  return (
    <header className="header-container">
      <h1 className="header-title">ChimeIn</h1>
      <nav className="header-nav">
        {/* React Router marks Home active only on the root route. */}
        <NavLink to="/" end className="header-btn">Home</NavLink>
        <NavLink to="/upload" className="header-btn">Upload</NavLink>
        <NavLink to="/playlists" className="header-btn">Playlists</NavLink>
        <NavLink to="/account" className="header-btn">My Account</NavLink>
      </nav>
    </header>
  );
}
