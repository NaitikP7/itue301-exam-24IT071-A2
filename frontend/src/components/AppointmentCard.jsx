const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#64748b',
};

// Format ISO/Date using UTC parts to prevent local timezone day shifts
const formatDateDDMMYYYY = (rawDate) => {
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
};

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeColor = STATUS_COLORS[status] || '#64748b';

  return (
    <article className="ms-card">
      <div className="ms-card-top">
        <div>
          <strong>{appointmentNo}</strong> — {doctorName}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {visitType === 'video' && <span className="ms-video-tag">VIDEO</span>}
          <span className="ms-pill" style={{ backgroundColor: badgeColor }}>
            {status}
          </span>
        </div>
      </div>

      <div className="ms-card-meta">
        <span>Date: {formatDateDDMMYYYY(date)}</span>
        <span>Slot: {timeSlot}</span>
        <span>Visit: {visitType}</span>
        <span>Fee: ₹{fee}</span>
      </div>

      {status === 'booked' && (
        <div>
          <button
            type="button"
            className="ms-btn ms-btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
