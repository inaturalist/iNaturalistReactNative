import getModuleOrder from "components/Match/V2/modules";

const orderFor = ( kind, startedWithMissingData = false ) => getModuleOrder( {
  kind,
  startedWithMissingData,
} );

describe( "getModuleOrder", ( ) => {
  describe( "when data was missing at the start", ( ) => {
    it.each( [
      ["species", "otherMatches"],
      ["higherRank", "chooseOwnId"],
      ["noId", "addMoreMedia"],
      ["userSelected", "otherMatches"],
    ] )( "moves Your observation up right after %s's last ID control", ( kind, lastIdControl ) => {
      const order = orderFor( kind, true );
      const afterIdControl = order.indexOf( lastIdControl ) + 1;
      expect( order.slice( afterIdControl, afterIdControl + 2 ) )
        .toEqual( ["yourObservation", "offlineBanner"] );
    } );

    it( "keeps every other module in the same order", ( ) => {
      const withoutYourObservation = order => order.filter( key => key !== "yourObservation" );
      ["species", "higherRank", "noId", "userSelected"].forEach( kind => {
        expect( withoutYourObservation( orderFor( kind, true ) ) )
          .toEqual( withoutYourObservation( orderFor( kind ) ) );
      } );
    } );
  } );
} );
