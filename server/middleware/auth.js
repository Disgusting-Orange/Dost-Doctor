const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dost_doctor_super_secret_jwt_key_2024');
        const user = await User.findById(decoded.userId).select('-password');
        if (!user) return res.status(401).json({ error: 'User not found.' });

        // Track login for mental health agent
        user.loginHistory.push({ timestamp: new Date(), action: 'api_access' });
        if (user.loginHistory.length > 100) user.loginHistory = user.loginHistory.slice(-100);
        await user.save();

        req.user = user;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token.' });
    }
};

const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ error: 'Not authenticated.' });
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Access denied. Insufficient role.' });
        }
        next();
    };
};

module.exports = { auth, requireRole };
