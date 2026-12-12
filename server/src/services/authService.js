// Authentication business logic: registration and login.
//
// Passwords are hashed with bcrypt and only the hash is stored
// (User.passwordHash). The safe user DTO returned here never contains the
// password or its hash. Login always runs a bcrypt compare — against a
// fixed dummy hash when the email is unknown — so unknown-email and
// wrong-password failures take the same path and return one generic 401.

const bcrypt = require('bcrypt');
const User = require('../models/User');
const createHttpError = require('../utils/httpError');
const { issueAuthToken } = require('../utils/authToken');

const SALT_ROUNDS = 12;

// Valid bcrypt hash (of a random throwaway value) used solely so unknown-email
// logins still pay a compare. It is never issued as a credential.
const DUMMY_PASSWORD_HASH = '$2b$12$ewEjeY.Gq1fb/D2.QhO0..5vyF4FRXjE2E5N0Fi5mGIud3.o8f7Ui';

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : email;
}

function toUserDTO(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function duplicateEmailError() {
  return createHttpError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists');
}

function invalidCredentialsError() {
  return createHttpError(401, 'UNAUTHORIZED', 'Invalid email or password');
}

async function registerUser({ name, email, password }) {
  const normalizedName = typeof name === 'string' ? name.trim() : name;
  const normalizedEmail = normalizeEmail(email);

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw duplicateEmailError();
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = new User({
    name: normalizedName,
    email: normalizedEmail,
    passwordHash,
  });

  try {
    await user.save();
  } catch (err) {
    // A concurrent registration won the race to the unique email index.
    if (err && err.code === 11000) throw duplicateEmailError();
    throw err;
  }

  return { user: toUserDTO(user), token: issueAuthToken(user) };
}

async function loginUser({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const user = await User.findOne({ email: normalizedEmail });

  const passwordHash = user ? user.passwordHash : DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(password, passwordHash);

  if (!user || !passwordMatches) {
    throw invalidCredentialsError();
  }

  return { user: toUserDTO(user), token: issueAuthToken(user) };
}

module.exports = { registerUser, loginUser, toUserDTO };
