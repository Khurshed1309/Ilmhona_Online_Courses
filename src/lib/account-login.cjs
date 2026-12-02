// Shared by the server routes and the non-destructive account migration.
const loginPattern = /^[a-z0-9][a-z0-9_.-]{2,31}$/;
function normalizeLogin(value) {
  if (typeof value !== 'string') return null;
  const login = value.trim().toLowerCase();
  return loginPattern.test(login) ? login : null;
}
function validPassword(value, minimum = 8) {
  return typeof value === 'string' && value.length >= minimum && Buffer.byteLength(value, 'utf8') <= 72;
}
function legacyLoginBase(email) {
  const prefix = (email ?? '').split('@')[0].toLowerCase().replace(/[^a-z0-9_.-]/g, '-').replace(/^[^a-z0-9]+/, '').slice(0, 24);
  return prefix.length >= 3 ? prefix : 'student';
}
module.exports = { normalizeLogin, validPassword, legacyLoginBase };
