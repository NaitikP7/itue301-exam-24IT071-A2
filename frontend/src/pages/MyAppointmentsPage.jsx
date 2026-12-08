import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { APPOINTMENT_STATUSES, VISIT_TYPES } from '../utils/constants';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [status, setStatus] = useState('All');
  const [type, setType] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    apiRequest('/appointments/my', { token })
      .then((res) => {
        if (active) setAppointments(res.data || []);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await apiRequest(`/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        token,
      });
      // Replace only the updated appointment in state without re-fetching
      setAppointments((prev) =>
        prev.map((a) => (a._id === target._id ? res.data : a))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Unable to cancel appointment.');
    }
  };

  // Task 2: Two combined client-side filters on already-fetched appointments
  const filteredAppointments = appointments.filter(
    (a) =>
      (status === 'All' || a.status === status) &&
      (type === 'All' || a.visitType === type)
  );

  return (
    <section className="ms-panel">
      <h1>My Appointments</h1>

      {loading && <p>Loading your appointments...</p>}
      {error && <div className="ms-alert-error">{error}</div>}
      {actionError && <div className="ms-alert-error">{actionError}</div>}

      {!loading && !error && (
        <>
          <div className="ms-filters">
            <div className="ms-field">
              <label htmlFor="statusFilter">Status</label>
              <select
                id="statusFilter"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="All">All</option>
                {APPOINTMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="ms-field">
              <label htmlFor="typeFilter">Visit Type</label>
              <select
                id="typeFilter"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="All">All</option>
                {VISIT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <p>No appointments match the selected filters.</p>
          ) : (
            <div className="ms-card-grid">
              {filteredAppointments.map((appt) => (
                <AppointmentCard
                  key={appt._id}
                  appointmentNo={appt.appointmentNo}
                  doctorName={appt.doctorId?.name || 'Doctor'}
                  date={appt.date}
                  timeSlot={appt.timeSlot}
                  visitType={appt.visitType}
                  status={appt.status}
                  fee={appt.fee}
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
