import cardinalPath from "components/Match/V2/modules/cardinalPath";

const toPoints = ( ys: number[] ) => ys.map( ( y, index ) => ( { x: index * 30, y } ) );

// Every y in the path: where each curve starts, its control points and where it
// lands
const segmentsOf = ( path: string ) => {
  const [start, ...curves] = path.slice( 1 ).split( "C" ).map( part => (
    part.split( "," ).map( Number )
  ) );
  let from = start[1];
  return curves.map( ( [, y1, , y2, x, y] ) => {
    const segment = {
      from, to: y, toX: x, controls: [y1, y2],
    };
    from = y;
    return segment;
  } );
};

describe( "cardinalPath", ( ) => {
  it( "passes through every point", ( ) => {
    const points = toPoints( [90, 20, 45, 90] );
    const path = cardinalPath( points );
    expect( path.startsWith( "M0,90C" ) ).toBe( true );
    expect( segmentsOf( path ).map( ( { to, toX } ) => ( { x: toX, y: to } ) ) )
      .toEqual( points.slice( 1 ) );
  } );

  it( "draws the same curve as d3's curveCardinal", ( ) => {
    expect( cardinalPath( toPoints( [90, 20, 45, 90] ) ) ).toBe(
      "M0,90C0,90,20,27.5,30,20C40,12.5,50,33.33,60,45C70,56.67,90,90,90,90",
    );
  } );

  it( "rises above two equally high points", ( ) => {
    const [, between] = segmentsOf( cardinalPath( toPoints( [90, 30, 30, 90] ) ) );
    // y counts down from the top
    expect( between.controls ).toEqual( [20, 20] );
  } );

  it( "has no corner where two curves meet", ( ) => {
    const segments = segmentsOf( cardinalPath( toPoints( [97, 90, 60, 20, 8, 45, 80] ) ) );
    segments.slice( 1 ).forEach( ( next, index ) => {
      const previous = segments[index];
      // The points are evenly spaced, so equal rises mean equal slopes
      const riseIn = previous.to - previous.controls[1];
      const riseOut = next.controls[0] - next.from;
      expect( riseOut ).toBeCloseTo( riseIn, 1 );
    } );
  } );

  it( "draws the same curve mirrored when the points run right to left", ( ) => {
    const ys = [90, 20, 45, 90];
    const mirrored = ys.map( ( y, index ) => ( { x: 90 - index * 30, y } ) );
    expect( segmentsOf( cardinalPath( mirrored ) ).map( ( { controls } ) => controls ) )
      .toEqual( segmentsOf( cardinalPath( toPoints( ys ) ) ).map( ( { controls } ) => controls ) );
  } );
} );
