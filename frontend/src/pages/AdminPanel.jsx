import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Users, Calendar, CheckCircle2, XCircle, Clock, ShieldAlert, Loader2 } from 'lucide-react';

const AdminPanel = () => {
  const { getAuthHeader } = useAuth();

  // Admin stats/roster states
  const [bookings, setBookings] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [updatingId, setUpdatingId] = useState(null);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch both bookings and members in parallel
      const [bookingsRes, membersRes] = await Promise.all([
        fetch('http://localhost:5000/api/v1/bookings', { headers: getAuthHeader() }),
        fetch('http://localhost:5000/api/v1/members', { headers: getAuthHeader() })
      ]);

      if (!bookingsRes.ok || !membersRes.ok) {
        throw new Error('Unauthorized or failed to retrieve admin data.');
      }

      const bookingsData = await bookingsRes.json();
      const membersData = await membersRes.json();

      setBookings(bookingsData);
      setMembers(membersData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleUpdateStatus = async (bookingId, newStatus) => {
    setUpdatingId(bookingId);
    try {
      const response = await fetch(`http://localhost:5000/api/v1/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) {
        throw new Error('Failed to update status.');
      }

      // Local state update for responsiveness
      setBookings(prevBookings =>
        prevBookings.map(b => b._id === bookingId ? { ...b, status: newStatus } : b)
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // Derive Statistics
  const totalBookings = bookings.length;
  const totalMembers = members.length;
  const attendedCount = bookings.filter(b => b.status === 'attended').length;
  const cancelledCount = bookings.filter(b => b.status === 'cancelled').length;
  const activeBookings = bookings.filter(b => b.status === 'booked').length;

  if (loading) {
    return (
      <div className="admin-loading-container">
        <Loader2 className="animate-spin text-primary" size={48} />
        <p>Loading Admin Dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="error-card">
          <ShieldAlert size={36} />
          <div>
            <h4>Admin Authorization Error</h4>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container admin-dashboard">
      <div className="section-header">
        <h2>Admin Management Panel</h2>
        <p>FitZone gym operations, class scheduling, and member roster controls</p>
      </div>

      {/* Stats Summary Cards */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-icon bg-blue-tint">
            <Users size={24} className="text-blue" />
          </div>
          <div className="stat-details">
            <h3>{totalMembers}</h3>
            <p>Total Members</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-yellow-tint">
            <Calendar size={24} className="text-yellow" />
          </div>
          <div className="stat-details">
            <h3>{totalBookings}</h3>
            <p>Total Bookings</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-green-tint">
            <CheckCircle2 size={24} className="text-green" />
          </div>
          <div className="stat-details">
            <h3>{attendedCount}</h3>
            <p>Sessions Attended</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon bg-red-tint">
            <XCircle size={24} className="text-red" />
          </div>
          <div className="stat-details">
            <h3>{cancelledCount}</h3>
            <p>Sessions Cancelled</p>
          </div>
        </div>
      </div>

      <div className="admin-content-grid">
        {/* Bookings Management Table */}
        <div className="admin-table-section">
          <h3>Class Booking Log</h3>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Class</th>
                  <th>Trainer</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                  <th>Action Controls</th>
                </tr>
              </thead>
              <tbody>
                {bookings.length > 0 ? (
                  bookings.map(booking => {
                    const bookingDate = new Date(booking.date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric'
                    });

                    return (
                      <tr key={booking._id}>
                        <td>
                          <div className="table-member-name">{booking.memberId ? booking.memberId.name : 'Deleted Member'}</div>
                          <div className="table-member-email">{booking.memberId ? booking.memberId.email : ''}</div>
                        </td>
                        <td className="table-class-name">{booking.className}</td>
                        <td>
                          <div className="table-trainer-name">{booking.trainerId ? booking.trainerId.name : 'Unknown Trainer'}</div>
                          <div className="table-trainer-spec">{booking.trainerId ? booking.trainerId.specialization : ''}</div>
                        </td>
                        <td>
                          <div>{bookingDate}</div>
                          <div className="table-time-slot">{booking.timeSlot}</div>
                        </td>
                        <td>
                          <span className={`status-badge-table ${booking.status}`}>
                            {booking.status}
                          </span>
                        </td>
                        <td>
                          <div className="action-button-group">
                            {booking.status === 'booked' && (
                              <>
                                <button
                                  onClick={() => handleUpdateStatus(booking._id, 'attended')}
                                  className="btn-action btn-action-success"
                                  disabled={updatingId === booking._id}
                                  title="Accept Reservation"
                                >
                                  Accept / Attended
                                </button>
                                <button
                                  onClick={() => handleUpdateStatus(booking._id, 'cancelled')}
                                  className="btn-action btn-action-danger"
                                  disabled={updatingId === booking._id}
                                  title="Mark Cancelled"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {booking.status !== 'booked' && (
                              <button
                                onClick={() => handleUpdateStatus(booking._id, 'booked')}
                                className="btn-action btn-action-neutral"
                                disabled={updatingId === booking._id}
                                title="Re-open booking"
                              >
                                Re-open
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-4 text-muted">No reservations recorded yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Members List */}
        <div className="admin-members-list-section">
          <h3>Registered Members</h3>
          <div className="members-sidebar-list">
            {members.map(m => (
              <div key={m._id} className="member-sidebar-card">
                <div className="member-sidebar-avatar">
                  {m.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="member-sidebar-info">
                  <h4>{m.name}</h4>
                  <p>{m.email}</p>
                  <div className="member-sidebar-badges">
                    <span className={`role-badge ${m.role}`}>{m.role.toUpperCase()}</span>
                    <span className={`membership-badge ${m.membershipType}`}>{m.membershipType.toUpperCase()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
