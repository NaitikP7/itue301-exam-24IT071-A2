import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="ms-nav">
      <Link className="ms-brand" to={token ? '/my-appointments' : '/'}>
        MediSlot Clinic
      </Link>

      <div className="ms-nav-links">
        {!token && <Link to="/">Login</Link>}

        {token && role !== 'doctor' && (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}

        {token && role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}

        {token && (
          <>
            <span className="ms-user-tag">
              {user?.name} ({role})
            </span>
            <button
              type="button"
              className="ms-btn ms-btn-outline"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
