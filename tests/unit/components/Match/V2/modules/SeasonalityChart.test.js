import {
  act, fireEvent, render, screen,
} from "@testing-library/react-native";
import SeasonalityChart from "components/Match/V2/modules/SeasonalityChart";
import initI18next from "i18n/initI18next";
import i18next from "i18next";
import React from "react";
import { I18nManager, StyleSheet } from "react-native";

// Peaks in August
const COUNTS = [10, 9, 16, 26, 24, 37, 97, 132, 106, 67, 30, 13];
const MONTHS = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

const layOut = width => fireEvent( screen.getByTestId( "SeasonalityChart" ), "layout", {
  nativeEvent: { layout: { width, height: 116 } },
} );

// Where the curve passes through each month, January first
const curvePoints = ( ) => screen.getByTestId( "SeasonalityChart.curve" ).props.d
  .slice( 1 )
  .split( "C" )
  .map( part => part.split( "," ).map( Number ).slice( -2 ) )
  .map( ( [x, y] ) => ( { x, y } ) );

beforeAll( async ( ) => {
  await initI18next( );
} );

describe( "SeasonalityChart", ( ) => {
  beforeEach( ( ) => {
    jest.useFakeTimers( { now: new Date( 2026, 9, 15 ) } );
  } );

  afterEach( async ( ) => {
    jest.useRealTimers( );
    jest.restoreAllMocks( );
    await act( ( ) => i18next.changeLanguage( "en" ) );
  } );

  it( "labels the twelve months in order", ( ) => {
    render( <SeasonalityChart counts={COUNTS} /> );
    const labels = screen.getAllByText( /^[A-Z]{3}$/ ).map( label => label.props.children );
    expect( labels ).toEqual( MONTHS );
  } );

  it( "shows only the current month in bold", ( ) => {
    render( <SeasonalityChart counts={COUNTS} /> );
    const bold = MONTHS.filter( month => (
      StyleSheet.flatten( screen.getByText( month ).props.style ).fontFamily === "Lato-Bold"
    ) );
    expect( bold ).toEqual( ["OCT"] );
  } );

  it( "tells screen readers which month has the most observations", ( ) => {
    render( <SeasonalityChart counts={COUNTS} /> );
    expect( screen.getByRole( "image" ) )
      .toHaveAccessibleName( "Observations by month, with the most in August." );
  } );

  it( "labels months in the app's language, without abbreviation periods", async ( ) => {
    await i18next.changeLanguage( "fr" );
    render( <SeasonalityChart counts={COUNTS} /> );
    expect( screen.getByText( "JANV" ) ).toBeVisible( );
    expect( screen.getByText( "AOÛT" ) ).toBeVisible( );
  } );

  it( "keeps the periods in abbreviations that have more than one", async ( ) => {
    await i18next.changeLanguage( "th" );
    render( <SeasonalityChart counts={COUNTS} /> );
    expect( screen.getByText( "ม.ค." ) ).toBeVisible( );
  } );

  describe( "curve", ( ) => {
    // The middle of each of twelve 30pt columns
    const COLUMN_CENTERS = [15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345];

    it( "is drawn once the chart knows its width, with a point above each label", ( ) => {
      render( <SeasonalityChart counts={COUNTS} /> );
      expect( screen.queryByTestId( "SeasonalityChart.curve" ) ).not.toBeOnTheScreen( );
      layOut( 360 );
      expect( curvePoints( ).map( ( { x } ) => x ) ).toEqual( COLUMN_CENTERS );
    } );

    it( "runs right to left when the labels do", ( ) => {
      jest.replaceProperty( I18nManager, "isRTL", true );
      render( <SeasonalityChart counts={COUNTS} /> );
      layOut( 360 );
      expect( curvePoints( ).map( ( { x } ) => x ) ).toEqual( [...COLUMN_CENTERS].reverse( ) );
    } );

    it( "rises in proportion to each month's count", ( ) => {
      render( <SeasonalityChart counts={[0, 0, 10, 25, 50, 75, 100, 80, 50, 20, 5, 0]} /> );
      layOut( 360 );
      const heights = curvePoints( ).map( ( { y } ) => y );
      const [empty, , , quarter, half, , busiest] = heights;
      // y counts down from the top of the SVG
      expect( busiest ).toBeLessThan( empty );
      expect( half ).toBeCloseTo( ( empty + busiest ) / 2, 1 );
      expect( quarter ).toBeCloseTo( ( empty + half ) / 2, 1 );
    } );

    it( "has room for the curve to rise between two months that tie for busiest", ( ) => {
      render( <SeasonalityChart counts={[0, 0, 0, 0, 9, 9, 0, 0, 0, 0, 0, 0]} /> );
      layOut( 360 );
      const month = curvePoints( )[4];
      const toJune = screen.getByTestId( "SeasonalityChart.curve" ).props.d.split( "C" )[5];
      const controlY = Number( toJune.split( "," )[1] );
      // Halfway along, a symmetrical Bezier is three quarters of the way to its
      // control points
      const highest = month.y + 0.75 * ( controlY - month.y );
      expect( highest ).toBeLessThan( month.y );
      // Half the width of the line
      expect( highest ).toBeGreaterThanOrEqual( 1 );
    } );

    it( "puts the busiest month at the same height however many observations it has", ( ) => {
      render( <SeasonalityChart counts={COUNTS} /> );
      layOut( 360 );
      const rare = curvePoints( );
      screen.rerender( <SeasonalityChart counts={COUNTS.map( count => count * 1000 )} /> );
      expect( curvePoints( ) ).toEqual( rare );
    } );
  } );
} );
