import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="bg-indigo-700 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-xl font-bold">
          TicketHub
        </Link>

        <div className="flex items-center gap-4">
          <Link to="/" className="hover:underline">
            Events
          </Link>

          {user ? (
            <>
            <Link to="/my-tickets" className="hover:underline">
                My Tickets
              </Link>
            {user.role === "organizer" && (
                <Link to="/dashboard" className="hover:underline">
                  Dashboard
                </Link>
              )}
            {(user.role === "organizer" || user.role === "scanner") && (
                <Link to="/scan" className="hover:underline">
                  Scan tickets
                </Link>
              )}
              <span className="hidden text-sm sm:inline">Hi, {user.name}</span>
              <button
                onClick={handleLogout}
                className="rounded bg-white px-3 py-1 font-medium text-indigo-700 hover:bg-indigo-100"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:underline">
                Login
              </Link>
              <Link
                to="/register"
                className="rounded bg-white px-3 py-1 font-medium text-indigo-700 hover:bg-indigo-100"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;