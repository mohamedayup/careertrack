// Authentication middleware — the enforcement point for every
// personal-data route.
//
// The JWT is read ONLY from the HttpOnly `careertrack_token` cookie — never
// from Authorization headers, query strings, or request bodies — then
// verified (HS256) and the user loaded. On success `req.user` is the safe
// DTO from toUserDTO (the Mongoose document is never attached, so
// passwordHash can never leak downstream). EVERY failure — missing token,
// malformed/forged/expired token, malformed ObjectId subject, unknown user
// — returns the identical generic 401, so the response never reveals which
// check failed. Malformed ObjectIds are rejected before querying, and any
// CastError from the lookup is converted locally to the same 401 (the
// centralized handler would otherwise map it to a leaking 400).

const mongoose = require('mongoose');
const User = require('../models/User');
const createHttpError = require('../utils/httpError');
const { AUTH_COOKIE_NAME } = require('../utils/authCookie');
const { verifyAuthToken } = require('../utils/authToken');
const { toUserDTO } = require('../services/authService');

function authenticationRequired() {
  return createHttpError(401, 'UNAUTHORIZED', 'Authentication required');
}

async function authenticate(req, res, next) {
  try {
    const token = req.cookies ? req.cookies[AUTH_COOKIE_NAME] : undefined;
    if (!token) {
      return next(authenticationRequired());
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch {
      return next(authenticationRequired());
    }

    const subject = decoded ? decoded.sub : undefined;
    if (typeof subject !== 'string' || !mongoose.Types.ObjectId.isValid(subject)) {
      return next(authenticationRequired());
    }

    let user;
    try {
      user = await User.findOne({ _id: subject });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return next(authenticationRequired());
      }
      return next(err);
    }

    if (!user) {
      return next(authenticationRequired());
    }

    req.user = toUserDTO(user);
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authenticate;
