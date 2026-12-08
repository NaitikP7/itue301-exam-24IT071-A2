import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { ALLOWED_SLOTS, VISIT_TYPES, calculateFee } from '../utils/constants';

const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_SLOTS[0]);
  const [visitType, setVisitType] = useState(VISIT_TYPES[0]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    let active = true;
    setLoadingDoctors(true);

    apiRequest('/doctors')
      .then((res) => {
        if (!active) return;
        const list = res.data || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load doctors.');
      })
      .finally(() => {
        if (active) setLoadingDoctors(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render instead of storing duplicate state
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? calculateFee(selectedDoctor.consultationFee, visitType)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmation(null);
    setSubmitting(true);

    try {
      const res = await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: { doctorId, date, timeSlot, visitType },
      });
      setConfirmation(res.data);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Could not book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="ms-panel">
      <h1>Book Appointment</h1>

      {loadingDoctors && <p>Loading doctors...</p>}
      {error && <div className="ms-alert-error">{error}</div>}
      {confirmation && (
        <div className="ms-alert-success">
          Appointment booked! Reference: <strong>{confirmation.appointmentNo}</strong>{' '}
          (Fee: ₹{confirmation.fee})
        </div>
      )}

      {!loadingDoctors && (
        <form className="ms-form" onSubmit={handleSubmit}>
          <div className="ms-field">
            <label htmlFor="doctor">Doctor</label>
            <select
              id="doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
            >
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                  {doc.isAvailable ? '' : ' (unavailable)'}
                </option>
              ))}
            </select>
          </div>

          <div className="ms-field">
            <label htmlFor="date">Date</label>
            <input
              id="date"
              type="date"
              min={getTodayISO()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="ms-field">
            <label htmlFor="timeSlot">Time Slot</label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
            >
              {ALLOWED_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="ms-field">
            <label htmlFor="visitType">Visit Type</label>
            <select
              id="visitType"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
            >
              {VISIT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="ms-fee-box">Payable fee: ₹{payableFee}</div>

          <button className="ms-btn" type="submit" disabled={submitting || !doctorId}>
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </form>
      )}
    </section>
  );
}
