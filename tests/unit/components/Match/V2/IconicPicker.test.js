import {
  render, screen, userEvent, within,
} from "@testing-library/react-native";
import deriveMatchState from "components/Match/V2/deriveMatchState";
import { MatchV2Provider } from "components/Match/V2/MatchV2Context";
import MatchV2Screen from "components/Match/V2/MatchV2Screen";
import { NO_MATCH_V2_DATA } from "components/Match/V2/useMatchV2Data";
import initI18next from "i18n/initI18next";
import React from "react";

const iconicTaxon = ( id, name, commonName ) => ( {
  id,
  name,
  preferred_common_name: commonName,
  rank: "kingdom",
  rank_level: 70,
  iconic_taxon_name: name,
  isIconic: true,
  default_photo: { id, url: `https://static.inaturalist.org/photos/${id}/square.jpg` },
} );

const PLANTAE = iconicTaxon( 47126, "Plantae", "Plants" );
const INSECTA = iconicTaxon( 47158, "Insecta", "Insects" );
const AVES = iconicTaxon( 3, "Aves", "Birds" );

const SPECIES = {
  combined_score: 95,
  taxon: { id: 1, name: "Taxon 1", rank_level: 10 },
};
const OTHER = {
  combined_score: 40,
  taxon: { id: 2, name: "Taxon 2", rank_level: 10 },
};

const photoObservation = {
  uuid: "obs-1",
  photos: [{ uri: "file:///photoUploads/photo.jpg" }],
  soundCount: 0,
  mediaCount: 1,
  location: { latitude: 41.5, longitude: -93.6, placeGuess: "Des Moines" },
  observedOn: "2026-11-25",
  captive: false,
};
const soundObservation = {
  ...photoObservation,
  photos: [],
  soundCount: 1,
};

const stateWith = ( { observation = photoObservation, ...overrides } = {} ) => deriveMatchState( {
  observation,
  otherMatches: [],
  isLoading: false,
  isOffline: false,
  usingOfflineSuggestions: false,
  serverUnreachable: false,
  isRetrying: false,
  isFetchingLocation: false,
  startedWithMissingData: false,
  ...overrides,
} );

const showScreen = ( state, actions = { selectIconicTaxon: jest.fn( ) } ) => {
  render(
    <MatchV2Provider
      state={state}
      data={NO_MATCH_V2_DATA}
      observation={photoObservation}
      actions={actions}
    >
      <MatchV2Screen />
    </MatchV2Provider>,
  );
  return actions;
};

const picker = ( ) => screen.queryByTestId( "MatchV2.module.iconicPicker" );
const card = taxon => screen.getByTestId( `MatchV2.iconicPicker.${taxon.id}` );

const saveIconicTaxa = taxa => {
  global.realm.write( ( ) => {
    taxa.forEach( taxon => global.realm.create( "Taxon", taxon, "modified" ) );
  } );
};

beforeAll( async ( ) => {
  await initI18next( );
} );

afterEach( ( ) => {
  global.realm.write( ( ) => {
    global.realm.delete( global.realm.objects( "Taxon" ) );
  } );
} );

describe( "Match V2 iconic taxon picker", ( ) => {
  describe( "with iconic taxa on the device", ( ) => {
    beforeEach( ( ) => {
      // Saved out of order, to check the picker sorts them
      saveIconicTaxa( [AVES, PLANTAE, INSECTA] );
    } );

    it.each( [
      ["the AI found nothing", { }],
      ["the observation only has a sound", { observation: soundObservation }],
    ] )( "is shown when %s", ( _description, overrides ) => {
      showScreen( stateWith( overrides ) );
      expect( picker( ) ).toBeVisible( );
    } );

    it.each( [
      ["while the AI is answering", { isLoading: true }],
      ["when the AI isn't confident", { otherMatches: [OTHER] }],
      ["when there's a match", { match: SPECIES }],
      ["for the person's own ID", { userSelectedTaxon: SPECIES.taxon }],
    ] )( "isn't shown %s", ( _description, overrides ) => {
      showScreen( stateWith( overrides ) );
      expect( picker( ) ).toBeNull( );
    } );

    it( "lists the groups in the iconic taxon chooser's order", ( ) => {
      showScreen( stateWith( ) );
      const cards = screen.getAllByTestId( /^MatchV2\.iconicPicker\.\d+$/ )
        .map( element => element.props.testID );
      expect( cards ).toEqual( [PLANTAE, INSECTA, AVES]
        .map( taxon => `MatchV2.iconicPicker.${taxon.id}` ) );
    } );

    it( "shows each group's photo from the device", ( ) => {
      showScreen( stateWith( ) );
      expect( screen.getByTestId( `MatchV2.iconicPicker.${PLANTAE.id}.photo` ).props.source )
        .toEqual( { uri: `https://static.inaturalist.org/photos/${PLANTAE.id}/medium.jpg` } );
    } );

    it( "shows each group's icon instead of its photo offline", ( ) => {
      showScreen( stateWith( { isOffline: true } ) );
      expect( picker( ) ).toBeVisible( );
      expect( screen.queryByTestId( /^MatchV2\.iconicPicker\.\d+\.photo$/ ) ).toBeNull( );
      [PLANTAE, INSECTA, AVES].forEach( taxon => {
        expect( within( card( taxon ) ).getByTestId( "IconicTaxonName.iconicTaxonIcon" ) )
          .toBeVisible( );
      } );
    } );

    it( "selects the group that's pressed", async ( ) => {
      const user = userEvent.setup( );
      const actions = showScreen( stateWith( ) );
      await user.press( card( INSECTA ) );
      expect( actions.selectIconicTaxon ).toHaveBeenCalledTimes( 1 );
      expect( actions.selectIconicTaxon.mock.calls[0][0].id ).toBe( INSECTA.id );
    } );

    it( "marks only the picked group as selected", ( ) => {
      const selectedIconicTaxon = global.realm.objectForPrimaryKey( "Taxon", INSECTA.id );
      showScreen( stateWith( { selectedIconicTaxon } ) );
      expect( card( INSECTA ) ).toBeSelected( );
      expect( card( PLANTAE ) ).not.toBeSelected( );
      expect( card( AVES ) ).not.toBeSelected( );
    } );
  } );

  it( "isn't shown when no iconic taxa are on the device", ( ) => {
    showScreen( stateWith( ) );
    expect( picker( ) ).toBeNull( );
  } );
} );
