const sensitiveKeys = new Set([
  "accesstoken", "refreshtoken", "token", "password", "encryptedpassword", "authorization",
  "cookie", "setcookie", "xcredential", "credential", "clientsecret", "secret", "secretkey",
  "apikey", "privatekey", "accesskeysecret",
]);

export function scrubSecrets(value) {
  if (Array.isArray(value)) return value.map(scrubSecrets);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !sensitiveKeys.has(key.toLowerCase().replace(/[-_]/g, "")))
    .map(([key, item]) => [key, scrubSecrets(item)]));
}
