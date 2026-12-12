// User route handlers (protected).
//
// `getMe` returns only the JWT-authenticated caller's own safe profile,
// already converted to the DTO by the `authenticate` middleware
// (req.user = toUserDTO(user)). There is deliberately no route to fetch
// another user's profile by id — the only profile route is the caller's
// own, derived from the verified cookie token.

function getMe(req, res) {
  return res.status(200).json({ user: req.user });
}

module.exports = { getMe };
