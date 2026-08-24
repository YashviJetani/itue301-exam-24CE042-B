import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import TrainerCard from '../components/TrainerCard';
import { Search, Calendar, Clock, BookOpen, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

const ClassesPage = () => {
  const { token, getAuthHeader } = useAuth();

  // API States
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form States
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [className, setClassName] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');

  // Search Filter State
  const [specializationQuery, setSpecializationQuery] = useState('');

  // Submission States
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  // 1. Fetch Trainers on Mount
  useEffect(() => {
    const fetchTrainers = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost:5000/api/v1/trainers');
        if (!response.ok) {
          throw new Error('Failed to retrieve trainers.');
        }
        const data = await response.json();
        setTrainers(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTrainers();
  }, []);

  // 2. Client-side filtering by specialization (derived state)
  const filteredTrainers = trainers.filter(trainer =>
    trainer.specialization.toLowerCase().includes(specializationQuery.toLowerCase())
  );

  // Find the selected trainer name for dynamic display
  const selectedTrainerObj = trainers.find(t => t._id === selectedTrainerId);

  // Form Submission
  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTrainerId || !className || !bookingDate || !timeSlot) {
      setSubmitError('Please complete all form fields.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const response = await fetch('http://localhost:5000/api/v1/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({
          trainerId: selectedTrainerId,
          className,
          date: bookingDate,
          timeSlot
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || (data.errors ? data.errors.join(', ') : 'Booking submission failed.'));
      }

      setSubmitSuccess('Your class booking has been secured! Check My Bookings.');
      
      // Reset form fields
      setSelectedTrainerId('');
      setClassName('');
      setBookingDate('');
      setTimeSlot('');
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="classes-grid">
        
        {/* Left Column: Trainer Selection & Cards */}
        <div className="trainers-section">
          <div className="section-header">
            <h2>Our Elite Trainers</h2>
            <p>Filter by specialization to find the perfect coach</p>
          </div>

          {/* Specialization Search Bar */}
          <div className="search-bar">
            <Search className="search-icon" size={20} />
            <input
              type="text"
              placeholder="Search by specialization (e.g. Yoga, Strength, Pilates)..."
              value={specializationQuery}
              onChange={(e) => setSpecializationQuery(e.target.value)}
            />
          </div>

          {/* Trainers Listing States */}
          {loading && (
            <div className="loading-container">
              <Loader2 className="animate-spin text-primary" size={40} />
              <p>Fetching gym rosters...</p>
            </div>
          )}

          {error && (
            <div className="error-card">
              <AlertCircle size={28} />
              <div>
                <h4>Could not load trainers</h4>
                <p>{error}</p>
              </div>
            </div>
          )}

          {!loading && !error && (
            <div className="trainer-cards-grid">
              {filteredTrainers.length > 0 ? (
                filteredTrainers.map(trainer => (
                  <TrainerCard
                    key={trainer._id}
                    name={trainer.name}
                    specialization={trainer.specialization}
                    available={trainer.available}
                    showBookButton={true}
                    onSelect={() => {
                      setSelectedTrainerId(trainer._id);
                      setSubmitSuccess(null);
                    }}
                  />
                ))
              ) : (
                <div className="empty-state">No trainers match your search criteria.</div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Booking Form */}
        <div className="booking-form-section">
          <div className="booking-form-card">
            <div className="card-header">
              <BookOpen size={24} className="text-secondary" />
              <h3>Book a Class</h3>
            </div>

            {submitSuccess && (
              <div className="success-banner-inline">
                <CheckCircle size={18} />
                <span>{submitSuccess}</span>
              </div>
            )}

            {submitError && (
              <div className="error-banner-inline">
                <AlertCircle size={18} />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="booking-form">
              {/* Form Input: Trainer Select */}
              <div className="form-group">
                <label>Select Trainer</label>
                <select
                  value={selectedTrainerId}
                  onChange={(e) => {
                    setSelectedTrainerId(e.target.value);
                    setSubmitSuccess(null);
                  }}
                  required
                >
                  <option value="">-- Choose an Available Trainer --</option>
                  {trainers
                    .filter(t => t.available)
                    .map(t => (
                      <option key={t._id} value={t._id}>
                        {t.name} ({t.specialization})
                      </option>
                    ))}
                </select>
              </div>

              {/* Form Input: Class Name */}
              <div className="form-group">
                <label>Class Name</label>
                <input
                  type="text"
                  placeholder="e.g. Morning Yoga, Power Lifting"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  required
                />
              </div>

              <div className="form-row">
                {/* Form Input: Date */}
                <div className="form-group half-width">
                  <label>Date</label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    required
                  />
                </div>

                {/* Form Input: Time Slot */}
                <div className="form-group half-width">
                  <label>Time Slot</label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    required
                  >
                    <option value="">-- Select Time --</option>
                    <option value="06:00 AM - 07:00 AM">06:00 AM - 07:00 AM</option>
                    <option value="08:00 AM - 09:00 AM">08:00 AM - 09:00 AM</option>
                    <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                    <option value="05:00 PM - 06:00 PM">05:00 PM - 06:00 PM</option>
                    <option value="07:00 PM - 08:00 PM">07:00 PM - 08:00 PM</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-secondary btn-full mt-4"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    <span>Booking...</span>
                  </>
                ) : (
                  <span>Confirm Reservation</span>
                )}
              </button>
            </form>

            {/* Dynamic Status Output (Satisfies requirement of displaying state-based changes) */}
            <div className="live-preview-box">
              <h5>Reservation Preview</h5>
              <div className="preview-item">
                <span>Trainer:</span> 
                <strong>{selectedTrainerObj ? selectedTrainerObj.name : 'Not Selected'}</strong>
              </div>
              <div className="preview-item">
                <span>Class:</span> 
                <strong>{className || 'Not Specified'}</strong>
              </div>
              <div className="preview-item">
                <span>Time Slot:</span> 
                <strong>{timeSlot || 'Not Selected'}</strong>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default ClassesPage;
