import areObservationFieldValuesEqual from "sharedHelpers/areObservationFieldValuesEqual";
import factory from "tests/factory";

const ofv = overrides => factory( "LocalObservationFieldValue", overrides );

describe( "areObservationFieldValuesEqual", ( ) => {
  it( "returns true when both are missing or empty", ( ) => {
    expect( areObservationFieldValuesEqual( undefined, [] ) ).toBe( true );
  } );

  it( "returns true for the same values in a different order", ( ) => {
    expect( areObservationFieldValuesEqual(
      [ofv( { obsFieldId: 1, value: "a" } ), ofv( { obsFieldId: 2, value: "b" } )],
      [ofv( { obsFieldId: 2, value: "b" } ), ofv( { obsFieldId: 1, value: "a" } )],
    ) ).toBe( true );
  } );

  it( "ignores bookkeeping like updated timestamps", ( ) => {
    const original = ofv( { obsFieldId: 1, value: "a" } );
    expect( areObservationFieldValuesEqual(
      [original],
      [{ ...original, _updated_at: new Date( ) }],
    ) ).toBe( true );
  } );

  it( "returns false when a value changes", ( ) => {
    expect( areObservationFieldValuesEqual(
      [ofv( { obsFieldId: 1, value: "a" } )],
      [ofv( { obsFieldId: 1, value: "b" } )],
    ) ).toBe( false );
  } );

  it( "returns false when a value is added", ( ) => {
    expect( areObservationFieldValuesEqual(
      [],
      [ofv( { obsFieldId: 1, value: "a" } )],
    ) ).toBe( false );
  } );

  it( "returns false when a synced value is marked for removal", ( ) => {
    const original = ofv( { obsFieldId: 1, value: "a", _synced_at: new Date( ) } );
    expect( areObservationFieldValuesEqual(
      [original],
      [{ ...original, _pendingRemoval: true }],
    ) ).toBe( false );
  } );

  it( "returns true when a value is changed back to the original", ( ) => {
    const original = ofv( { obsFieldId: 1, value: "a" } );
    expect( areObservationFieldValuesEqual(
      [original],
      [{ ...original, value: "a", _updated_at: new Date( ) }],
    ) ).toBe( true );
  } );
} );
