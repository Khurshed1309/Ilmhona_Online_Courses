const publicJwtValues = new Set([
  'cpp_platform_fallback_secret_key_314159',
  'ilmhona_cpp_education_platform_secret_key_2026',
  'ilmhona_secret_key_change_me_in_prod',
]);

function sessionSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  return secret && !publicJwtValues.has(secret) ? secret : undefined;
}

module.exports = { sessionSecret };
