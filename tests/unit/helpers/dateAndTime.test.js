import {
  parseISO,
  subDays,
  subHours,
  subMinutes,
} from "date-fns";
import factory from "factoria";
import initI18next from "i18n/initI18next";
import i18next from "i18next";
import {
  formatApiDatetime,
  formatDifferenceForHumans,
  formatISONoSeconds,
  formatMonthName,
  formatObservationDate,
  formatObsFieldDate,
  formatObsFieldDatetime,
  formatObsFieldTime,
  formatProjectsApiDatetimeLong,
  getNowISO,
} from "sharedHelpers/dateAndTime";

const remoteObservation = factory( "RemoteObservation", {
  created_at: "2015-02-12T20:41:10-08:00",
} );
const remoteIdentification = factory( "RemoteIdentification", {
  created_at: "2015-02-13T05:12:05+00:00",
} );
const remoteComment = factory( "RemoteComment", {
  created_at: "2015-02-13T05:15:38+00:00",
  updated_at: "2015-02-12T20:41:10-08:00",
} );

describe( "formatApiDatetime", ( ) => {
  describe( "in default locale", ( ) => {
    beforeAll( async ( ) => {
      await initI18next( { lng: "en" } );
    } );
    it( "should return missing date string if no date is present", async ( ) => {
      expect( formatApiDatetime( null, i18next ) ).toEqual( "Missing Date" );
    } );

    it( "should return missing date string if date is empty", ( ) => {
      const date = "";
      expect( formatApiDatetime( date, i18next ) ).toEqual( "Missing Date" );
    } );

    it( "should return a localized date when a date string is passed in", ( ) => {
      const date = "2022-11-02";
      expect( formatApiDatetime( date, i18next ) ).toEqual( "11/2/22" );
    } );

    it( "should return a localized datetime when a datetime string is passed in", ( ) => {
      const date = "2022-11-02T18:43:00+00:00";
      expect( formatApiDatetime( date, i18next ) ).toEqual( "11/2/22 6:43 PM UTC" );
    } );

    it( "should return a localized datetime for a remote observation created_at date", ( ) => {
      expect(
        formatApiDatetime( remoteObservation.created_at, i18next, { inViewerTimeZone: true } ),
      ).toEqual( "2/13/15 4:41 AM UTC" );
    } );

    it( "should return a localized datetime for a remote identification created_at date", ( ) => {
      expect(
        formatApiDatetime( remoteIdentification.created_at, i18next ),
      ).toEqual( "2/13/15 5:12 AM UTC" );
    } );

    it( "should return a localized datetime for a remote comment created_at date", ( ) => {
      expect(
        formatApiDatetime( remoteComment.created_at, i18next ),
      ).toEqual( "2/13/15 5:15 AM UTC" );
    } );

    it( "should return the date in the local time zone by default", () => {
      expect( process.env.TZ ).toEqual( "UTC" );
      expect(
        formatApiDatetime( "2023-01-02T08:00:00+01:00", i18next ),
      ).toEqual( "1/2/23 7:00 AM UTC" );
    } );

    it( "should return the date in a requested time zone", () => {
      expect( process.env.TZ ).toEqual( "UTC" );
      expect(
        formatApiDatetime( "2023-01-02T08:00:00+01:00", i18next, { timeZone: "Asia/Tokyo" } ),
      ).toEqual( "1/2/23 4:00 PM GMT+9" );
    } );

    it.todo(
      "should return a localized datetime for a local observation created_at date",
    );
    it.todo( "should optionally show the date in the original time zone" );

    describe( "when Intl mis-resolves the zone abbreviation (Hermes bug)", () => {
      let formatToPartsSpy;

      beforeAll( () => {
        const original = Intl.DateTimeFormat.prototype.formatToParts;
        // Simulates https://github.com/facebook/hermes/issues/1601: Hermes
        // resolves timeZoneName to the literal string "GMT" for *some*
        // zones (here, only the one under test) instead of the real
        // abbreviation, while other zones keep resolving correctly
        formatToPartsSpy = jest.spyOn(
          Intl.DateTimeFormat.prototype,
          "formatToParts",
        ).mockImplementation( function mockFormatToParts( date ) {
          const parts = original.call( this, date );
          const resolvedOptions = this.resolvedOptions( );
          if ( !resolvedOptions.timeZoneName || resolvedOptions.timeZone !== "Australia/Sydney" ) {
            return parts;
          }
          return parts.map( part => (
            part.type === "timeZoneName"
              ? { ...part, value: "GMT" }
              : part
          ) );
        } );
      } );

      afterAll( () => {
        formatToPartsSpy.mockRestore( );
      } );

      it( "falls back to a numeric offset instead of the unreliable abbreviation", () => {
        expect(
          formatApiDatetime(
            "2023-01-02T08:00:00+01:00",
            i18next,
            { timeZone: "Australia/Sydney" },
          ),
        ).toEqual( "1/2/23 6:00 PM GMT+11" );
      } );

      it( "still shows a real GMT/UTC abbreviation for an actually-zero offset", () => {
        expect(
          formatApiDatetime( "2023-01-02T08:00:00+01:00", i18next, { timeZone: "UTC" } ),
        ).toEqual( "1/2/23 7:00 AM UTC" );
      } );
    } );
  } );

  describe( "in es-MX", ( ) => {
    beforeAll( async ( ) => {
      await initI18next( { lng: "es-MX" } );
    } );

    it( "should return a localized date when a date string is passed in", ( ) => {
      const date = "2022-11-02";
      expect( formatApiDatetime( date, i18next ) ).toEqual( "2/11/22" );
    } );
  } );
} );

describe( "formatObservationDate", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( { lng: "en" } );
  } );

  it( "shows a date with no time as a date", ( ) => {
    expect( formatObservationDate( "2024-08-09", i18next ) ).toEqual( "Aug 9, 2024" );
  } );

  it( "shows the time as written when there's no time zone", ( ) => {
    expect( formatObservationDate( "2024-08-09T12:21", i18next ) )
      .toEqual( "08/09/2024, 12:21 PM" );
  } );

  it( "shows the time in the time zone when there is one", ( ) => {
    expect( formatObservationDate( "2024-06-15T17:26:00-00:00", i18next, "America/New_York" ) )
      .toEqual( "06/15/2024, 1:26 PM (EDT)" );
  } );

  it( "returns null when there's no date", ( ) => {
    expect( formatObservationDate( null, i18next ) ).toBeNull( );
  } );
} );

describe( "formatProjectsApiDatetimeLong", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( { lng: "en" } );
  } );

  it( "returns null for malformed timezone project dates when missing is null", ( ) => {
    expect(
      formatProjectsApiDatetimeLong( "2023-06-080 0 +04:00", i18next, { missing: null } ),
    ).toBeNull( );
  } );

  it( "returns Missing Date for malformed timezone project dates by default", ( ) => {
    expect(
      formatProjectsApiDatetimeLong( "2023-06-080 0 +04:00", i18next ),
    ).toEqual( "Missing Date" );
  } );
} );

describe( "getNowISO", ( ) => {
  it( "should return a valid ISO8601 string", ( ) => {
    const dateString = getNowISO( );
    expect( parseISO( dateString ) ).not.toBeNull( );
  } );
  it( "should not have a time zone", ( ) => {
    const dateString = getNowISO( );
    expect( parseISO( dateString ) ).not.toContain( "Z" );
  } );
} );

describe( "formatISONoSeconds", ( ) => {
  it( "should not include seconds", ( ) => {
    const dateString = formatISONoSeconds( new Date( ) );
    expect( dateString.split( ":" ).length ).toEqual( 2 );
  } );
} );

describe( "formatDifferenceForHumans", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( { lng: "en" } );
  } );
  it( "should show difference in minutes", ( ) => {
    expect( formatDifferenceForHumans( subMinutes( new Date(), 3 ), i18next ) ).toMatch( /3m/ );
  } );
  it( "should show difference in hours", ( ) => {
    expect( formatDifferenceForHumans( subHours( new Date(), 3 ), i18next ) ).toMatch( /3h/ );
  } );
  it( "should show difference in days", ( ) => {
    expect( formatDifferenceForHumans( subDays( new Date(), 3 ), i18next ) ).toMatch( /3d/ );
  } );
  it( "should show not show fractional days", ( ) => {
    expect( formatDifferenceForHumans( subHours( new Date(), 26 ), i18next ) ).toMatch( /1d/ );
  } );
  it( "should show difference in weeks", ( ) => {
    expect( formatDifferenceForHumans( subDays( new Date(), 14 ), i18next ) ).toMatch( /2w/ );
  } );
  it( "should show not show fractional weeks", ( ) => {
    expect( formatDifferenceForHumans( subDays( new Date(), 16 ), i18next ) ).toMatch( /2w/ );
  } );
  it( "should show day and month if over 30 days ago but still this year", ( ) => {
    const now = new Date();
    // This test will only work after the first 40 days of the year have
    // passed
    if ( now.getUTCMonth() <= 1 ) return;
    if ( now.getUTCMonth() <= 2 && now.getDay() < 10 ) return;

    const date = subDays( now, 40 );
    const dateString = formatDifferenceForHumans( date, i18next );
    const pattern = new RegExp( `\\w+ ${date.getDate()}` );
    expect( dateString ).toMatch( pattern );
  } );
  it( "should show full date for prior years", ( ) => {
    const date = subDays( new Date(), 400 );
    const dateString = formatDifferenceForHumans( date, i18next );
    const pattern = new RegExp( [
      date.getMonth() + 1,
      date.getDate(),
      date.getFullYear() % 1000,
    ].join( "/" ) );
    expect( dateString ).toMatch( pattern );
  } );
} );

describe( "formatObsFieldDate/Time/Datetime", ( ) => {
  // UTC is already Jan 1, 2026 while New York is still Dec 31, 2025
  const picked = new Date( "2026-01-01T03:30:00Z" );

  describe( "in America/New_York", ( ) => {
    let resolvedOptionsSpy;

    beforeAll( () => {
      resolvedOptionsSpy = jest.spyOn(
        Intl.DateTimeFormat.prototype,
        "resolvedOptions",
      ).mockReturnValue( {
        calendar: "gregory",
        locale: "en-US",
        numberingSystem: "latn",
        timeZone: "America/New_York",
      } );
    } );

    afterAll( () => {
      resolvedOptionsSpy.mockRestore( );
    } );

    it( "stores date as local calendar date, not UTC date", ( ) => {
      expect( formatObsFieldDate( picked ) ).toEqual( "2025-12-31" );
    } );

    it( "stores time as local wall clock, not UTC time", ( ) => {
      expect( formatObsFieldTime( picked ) ).toEqual( "22:30" );
    } );

    it( "stores datetime as local date and time", ( ) => {
      expect( formatObsFieldDatetime( picked ) ).toEqual( "2025-12-31 22:30" );
    } );
  } );

  describe( "in UTC", ( ) => {
    it( "stores date as UTC calendar date", ( ) => {
      expect( formatObsFieldDate( picked ) ).toEqual( "2026-01-01" );
    } );

    it( "stores time as UTC wall clock", ( ) => {
      expect( formatObsFieldTime( picked ) ).toEqual( "03:30" );
    } );

    it( "stores datetime as UTC date and time", ( ) => {
      expect( formatObsFieldDatetime( picked ) ).toEqual( "2026-01-01 03:30" );
    } );
  } );
} );

describe( "formatMonthName", ( ) => {
  beforeAll( async ( ) => {
    await initI18next( );
  } );

  it.each( [
    ["en", "January", "Jan"],
    ["es", "enero", "ene"],
    // Standalone form, not the genitive used inside a date ("stycznia")
    ["pl", "styczeń", "sty"],
  ] )( "names a month on its own in %s", ( language, long, short ) => {
    const i18n = { language };
    expect( formatMonthName( 0, i18n ) ).toEqual( long );
    expect( formatMonthName( 0, i18n, "short" ) ).toEqual( short );
  } );
} );
