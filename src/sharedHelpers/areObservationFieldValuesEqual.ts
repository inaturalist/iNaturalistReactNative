import ObservationFieldValue from "realmModels/ObservationFieldValue";
import type { RealmObservationFieldValuePojo } from "realmModels/types";

function activeValuesByObsFieldId(
  observationFieldValues: RealmObservationFieldValuePojo[] | undefined,
): Map<number, string | undefined> {
  const valuesByObsFieldId = new Map<number, string | undefined>( );
  ( observationFieldValues ?? [] ).forEach( ofv => {
    if ( ObservationFieldValue.isActive( ofv ) ) {
      valuesByObsFieldId.set( ofv.obsFieldId, ofv.value );
    }
  } );
  return valuesByObsFieldId;
}

// Compares what the user sees: the active value per observation field. Bookkeeping such as
// _updated_at or a removed-then-restored OFV does not count as a change.
export default function areObservationFieldValuesEqual(
  first: RealmObservationFieldValuePojo[] | undefined,
  second: RealmObservationFieldValuePojo[] | undefined,
): boolean {
  const firstValues = activeValuesByObsFieldId( first );
  const secondValues = activeValuesByObsFieldId( second );
  if ( firstValues.size !== secondValues.size ) {
    return false;
  }
  return [...firstValues].every( ( [obsFieldId, value] ) => (
    secondValues.has( obsFieldId ) && secondValues.get( obsFieldId ) === value
  ) );
}
