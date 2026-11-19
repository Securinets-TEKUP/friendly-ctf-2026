const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function requireFlagAccess(req, res, next) {

  const header = req.headers.authorization || '';

  const token = header.startsWith('Bearer ')
    ? header.slice(7)
    : null;


  if (!token) {
    return res.status(401).json({
      error: 'Flag access requires authentication.'
    });
  }


  try {

    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET
    );


    const user = await User.findById(payload.id);


    if (!user) {
      return res.status(401).json({
        error: 'Invalid user.'
      });
    }


    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Only admin can access the flag.'
      });
    }


    req.user = user;

    next();


  } catch (err) {

    return res.status(401).json({
      error: 'Invalid or expired token.'
    });

  }
}


module.exports = requireFlagAccess;
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ')
    ? header.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({
      error: 'You need to log in first.'
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(payload.id).select('-passwordHash');

    if (!user) {
      return res.status(401).json({
        error: 'User no longer exists.'
      });
    }

    req.user = user;

    next();
  } catch (err) {
    return res.status(401).json({
      error: 'Your session has expired. Please log in again.'
    });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required.'
    });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Admins only.'
    });
  }

  next();
}

module.exports = {
  requireAuth,
  requireAdmin,
  requireFlagAccess
};
