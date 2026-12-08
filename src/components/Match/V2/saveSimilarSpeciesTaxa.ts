import type { ApiSimilarSpecies } from "api/types";
import type Realm from "realm";
import { UpdateMode } from "realm";
import Taxon from "realmModels/Taxon";
import { log } from "sharedHelpers/logger";
import safeRealmWrite from "sharedHelpers/safeRealmWrite";

const logger = log.extend( "saveSimilarSpeciesTaxa" );

// We already have this taxon info, so store it now instead of waiting for
// useTaxon to fetch it when a card is tapped. It's only a cache, so a failure
// here shouldn't throw away the look-alikes
const saveSimilarSpeciesTaxa = ( realm: Realm, similarSpecies: ApiSimilarSpecies[] ) => {
  try {
    safeRealmWrite( realm, ( ) => {
      similarSpecies.forEach( ( { taxon } ) => {
        const remoteTaxon = Taxon.mapApiToRealm( taxon, realm );
        realm.create( "Taxon", Taxon.forUpdate( remoteTaxon ), UpdateMode.Modified );
      } );
    }, "saving remote taxon from similar species" );
  } catch ( saveError ) {
    logger.error( "Failed to save similar species taxa", saveError );
  }
};

export default saveSimilarSpeciesTaxa;
