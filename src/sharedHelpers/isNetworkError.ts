// No response came back because the connection was missing or dropped. A server
// that answered with an error status is not a network error, and neither is
// fetch's own timeout ("Network request timed out")
const isNetworkError = ( error: unknown ): boolean => error instanceof TypeError
  && /Network request failed/.test( error.message );

export default isNetworkError;
