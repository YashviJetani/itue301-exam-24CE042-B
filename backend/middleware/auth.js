const jwt = require('jsonwebtoken');
const Member = require('../models/Member');

const authGuard = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'Access denied. Invalid token format.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fitzone_jwt_secret');
    
    // Find the member in DB to verify they still exist
    const member = await Member.findById(decoded.id);
    if (!member) {
      return res.status(401).json({ message: 'Access denied. User not found.' });
    }

    // Attach member info to request object
    req.member = member;
    next();
  } catch (error) {
    console.error('Auth Guard Error:', error.message);
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

module.exports = authGuard;
