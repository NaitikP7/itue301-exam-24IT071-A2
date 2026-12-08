import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (token) {
    return (
      <Navigate
        to={role === 'doctor' ? '/doctor' : '/my-appointments'}
        replace
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      if (isRegister) {
        await apiRequest('/auth/register', {
          method: 'POST',
          body: { name, email, phone: phone || undefined, password },
        });
        setNotice('Registration successful. Please sign in with your account.');
        setIsRegister(false);
        setPassword('');
      } else {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        const { token: jwtToken, user } = res.data;
        login(jwtToken, user);
        navigate(user.role === 'doctor' ? '/doctor' : '/my-appointments');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ms-panel">
      <h1>{isRegister ? 'Create Patient Account' : 'MediSlot Sign In'}</h1>

      {error && <div className="ms-alert-error">{error}</div>}
      {notice && <div className="ms-alert-success">{notice}</div>}

      <form className="ms-form" onSubmit={handleSubmit}>
        {isRegister && (
          <>
            <div className="ms-field">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="ms-field">
              <label htmlFor="phone">Phone (10 digits)</label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>
          </>
        )}

        <div className="ms-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="ms-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>

        <button className="ms-btn" type="submit" disabled={loading}>
          {loading
            ? 'Please wait...'
            : isRegister
            ? 'Register'
            : 'Sign In'}
        </button>
      </form>

      <p style={{ marginTop: '1rem' }}>
        <button
          type="button"
          className="ms-btn ms-btn-link"
          onClick={() => {
            setIsRegister((prev) => !prev);
            setError('');
            setNotice('');
          }}
        >
          {isRegister
            ? 'Already have an account? Sign in'
            : 'New patient? Register here'}
        </button>
      </p>
    </section>
  );
}
