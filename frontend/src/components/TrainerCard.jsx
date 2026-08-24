import React from 'react';

const TrainerCard = ({ name, specialization, available, onSelect, showBookButton }) => {
  // Object map to clean up conditional text and styling
  const statusMap = {
    true: { text: 'Available', className: 'status-available' },
    false: { text: 'Fully Booked', className: 'status-booked' }
  };

  const currentStatus = statusMap[available.toString()] || { text: 'Unknown', className: 'status-unknown' };

  return (
    <div className={`trainer-card ${!available ? 'card-disabled' : ''}`}>
      <div className="trainer-avatar-container">
        {/* Generates a nice initials badge or icon */}
        <div className="trainer-avatar">
          {name.split(' ').map(n => n[0]).join('')}
        </div>
        <span className={`status-badge ${currentStatus.className}`}>
          {currentStatus.text}
        </span>
      </div>
      
      <div className="trainer-info">
        <h3 className="trainer-name">{name}</h3>
        <p className="trainer-specialization">{specialization}</p>
      </div>

      {showBookButton && available && (
        <button 
          onClick={onSelect} 
          className="btn btn-secondary card-action-btn"
        >
          Select Trainer
        </button>
      )}
    </div>
  );
};

export default TrainerCard;
