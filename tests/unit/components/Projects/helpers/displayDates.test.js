import formatProjectDate from "components/Projects/helpers/displayDates";
import initI18next from "i18n/initI18next";
import i18next from "i18next";

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "formatProjectDate", ( ) => {
  // Projects read from Realm have no rule_preferences
  it.each( [null, "", "assessment"] )(
    "gives no date for a traditional project of type %p without rule preferences",
    projectType => {
      expect(
        formatProjectDate( { project_type: projectType }, i18next.t, i18next ),
      ).toEqual( { projectDate: null, shouldDisplayDateRange: false } );
    },
  );

  it( "gives a date range for a collection project", ( ) => {
    const project = {
      project_type: "collection",
      rule_preferences: [
        { field: "d1", value: "2024-03-07 07:42 -06:00" },
        { field: "d2", value: "2024-03-14 08:41 -07:00" },
      ],
    };

    expect( formatProjectDate( project, i18next.t, i18next ) ).toEqual( {
      projectDate: "Mar 7, 2024 - Mar 14, 2024",
      shouldDisplayDateRange: true,
    } );
  } );
} );
