import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar, Clock, User, XCircle, AlertCircle, Loader2 } from 'lucide-react';

const MyBookingsPage = () => {
  const { getAuthHeader } = useAuth();

  // Booking states
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Action states
  const [updatingId, setUpdatingId] = useState(null);

  const fetchMyBookings = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/v1/bookings/my', {
        headers: getAuthHeader()
      });
      if (!response.ok) {
        throw new Error('Failed to retrieve bookings.');
      }
      const data = await response.json();
      setBookings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyBookings();
  }, []);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    setUpdatingId(bookingId);

    try {
      const response = await fetch(`http://localhost:5000/api/v1/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ status: 'cancelled' })
      });

      if (!response.ok) {
        throw new Error('Could not update booking status.');
      }

      // Refresh list
      await fetchMyBookings();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'booked': return 'status-badge status-available';
      case 'attended': return 'status-badge status-attended';
      case 'cancelled': return 'status-badge status-booked';
      default: return 'status-badge';
    }
  };

  return (
    <div className="page-container">
      <div className="section-header">
        <h2>My Class Reservations</h2>
        <p>Review and manage your booked fitness sessions</p>
      </div>

      {loading && bookings.length === 0 ? (
        <div className="loading-container">
          <Loader2 className="animate-spin text-primary" size={40} />
          <p>Retrieving your schedule...</p>
        </div>
      ) : error ? (
        <div className="error-card">
          <AlertCircle size={28} />
          <div>
            <h4>Error Loading Reservations</h4>
            <p>{error}</p>
          </div>
        </div>
      ) : bookings.length === 0 ? (
        <div className="empty-bookings-card">
          <Calendar size={48} className="text-muted" />
          <h3>No Class Bookings Yet</h3>
          <p>You haven't scheduled any personal training classes yet. Head to the Classes page to get started!</p>
        </div>
      ) : (
        <div className="bookings-grid">
          {bookings.map(booking => {
            const bookingDate = new Date(booking.date).toLocaleDateString('en-US', {
              weekday: 'short',
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            });

            return (
              <div key={booking._id} className="booking-card">
                <div className="booking-card-header">
                  <span className="booking-class-name">{booking.className}</span>
                  <span className={getStatusClass(booking.status)}>
                    {booking.status.toUpperCase()}
                  </span>
                </div>

                <div className="booking-card-details">
                  <div className="detail-row">
                    <User size={16} />
                    <span>Trainer: <strong>{booking.trainerId ? booking.trainerId.name : 'Unknown Trainer'}</strong></span>
                  </div>
                  <div className="detail-row">
                    <Calendar size={16} />
                    <span>Date: <strong>{bookingDate}</strong></span>
                  </div>
                  <div className="detail-row">
                    <Clock size={16} />
                    <span>Time: <strong>{booking.timeSlot}</strong></span>
                  </div>
                </div>

                {booking.status === 'booked' && (
                  <button
                    onClick={() => handleCancelBooking(booking._id)}
                    className="btn btn-outline-danger btn-full"
                    disabled={updatingId === booking._id}
                  >
                    {updatingId === booking._id ? (
                      <>
                        <Loader2 className="animate-spin" size={14} />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <XCircle size={14} />
                        <span>Cancel Booking</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyBookingsPage;
