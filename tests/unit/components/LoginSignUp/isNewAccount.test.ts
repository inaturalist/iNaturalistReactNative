import isNewAccount from "components/LoginSignUp/isNewAccount";

const CREATED_AT = "2026-12-07T14:00:00.000-08:00";

describe( "isNewAccount", ( ) => {
  it( "is true for an account created less than 5 minutes before the server's time", ( ) => {
    expect( isNewAccount( CREATED_AT, "Mon, 07 Dec 2026 22:04:59 GMT" ) ).toBe( true );
  } );

  it( "is true when the server's whole-second time is just before the creation time", ( ) => {
    expect( isNewAccount( "2026-12-07T22:00:00.400Z", "Mon, 07 Dec 2026 22:00:00 GMT" ) )
      .toBe( true );
  } );

  it( "is false for an account 5 minutes old or older", ( ) => {
    expect( isNewAccount( CREATED_AT, "Mon, 07 Dec 2026 22:05:00 GMT" ) ).toBe( false );
    expect( isNewAccount( "2023-01-12T12:32:54.759-08:00", "Mon, 07 Dec 2026 22:44:44 GMT" ) )
      .toBe( false );
  } );

  it( "is false for a young account that has already agreed to the terms", ( ) => {
    expect( isNewAccount( CREATED_AT, "Mon, 07 Dec 2026 22:01:00 GMT", CREATED_AT ) )
      .toBe( false );
  } );

  it( "is true for a young account that has not agreed to the terms", ( ) => {
    expect( isNewAccount( CREATED_AT, "Mon, 07 Dec 2026 22:01:00 GMT", null ) ).toBe( true );
  } );

  it.each( [
    ["the Date header is missing", CREATED_AT, undefined],
    ["the Date header can't be read", CREATED_AT, "not a date"],
    ["created_at is missing", undefined, "Mon, 07 Dec 2026 22:01:00 GMT"],
  ] )( "is false when %s", ( _why, createdAt, serverDate ) => {
    expect( isNewAccount( createdAt, serverDate ) ).toBe( false );
  } );
} );
