# Security lens

Deliberately thin. `ggshield` scans for secrets at pre-commit, and `/security-review` covers
the generic classes. What follows is the iNaturalist-specific part neither of those knows:
credentials, and the fact that an observation's location is often not public data.

Look hardest at `src/api/`, `src/components/LoginSignUp/AuthenticationService.ts`,
`src/sharedHelpers/logger.ts`, `src/sharedHelpers/tracking.ts`, and anything writing to Realm
or MMKV.

## Credentials

- The JWT and `api_token` live in `react-native-sensitive-info` — Keychain on iOS, Keystore on
  Android — via `AuthenticationService.ts`. Moving a credential to MMKV, AsyncStorage or Realm
  is a real downgrade; flag it.
- Never log, report, or attach a JWT, an `api_token`, a password, or a user email address.
  Not at `debug` either: see the logging note below.
- A token in a query string ends up in server logs and in the URL a crash report captures.
  Credentials belong in headers or a POST body.

## Logging leaves the device

`log` from `sharedHelpers/logger` carries an `iNatLogstashTransport` — those lines go to
iNaturalist's servers. `logWithoutRemote` is console and file only, but the log **file** is
retrievable and users attach it to bug reports, so "local" is not private either. There is no
severity that makes a secret safe to log.

## Location is user data

- An observation's coordinates may be obscured or private. `Observation.js` carries
  `geoprivacy`, `taxon_geoprivacy`, `obscured` and `private_location` (`mapTo:
  "privateLocation"`) for exactly this reason.
- Never widen how those fields are handled: do not fall back to `private_location` when the
  public coordinate is missing, do not display or copy a private coordinate into a field that
  syncs publicly, and do not treat a null coordinate as "no geoprivacy".
- Never log raw coordinates, and never pass them — or a user id, or a taxon id for an obscured
  observation — as a parameter to `logFirebaseEvent` in `sharedHelpers/tracking.ts`. Firebase
  Analytics is a third party.
- Requesting a field is a disclosure decision. Adding `private_location` to a `fields` filter
  for a view that did not need it is a finding even though nothing renders it yet.

---

*Verified against 909ec2089.*
