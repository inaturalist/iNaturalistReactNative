const NEW_ACCOUNT_MAX_AGE_MS = 5 * 60 * 1000;

// Whether Apple/Google sign-in just created the account: it has not agreed to
// the terms yet, and is young judged by its age against the server's clock
// (the Date header of the same response), never the device's. Missing or
// unreadable times count as not new.
const isNewAccount = (
  createdAt?: string,
  serverDate?: string,
  piConsentAt?: string | null,
): boolean => {
  if ( piConsentAt ) return false;
  if ( !createdAt || !serverDate ) return false;
  const createdAtMs = Date.parse( createdAt );
  const serverNowMs = Date.parse( serverDate );
  if ( Number.isNaN( createdAtMs ) || Number.isNaN( serverNowMs ) ) return false;
  return serverNowMs - createdAtMs < NEW_ACCOUNT_MAX_AGE_MS;
};

export default isNewAccount;
