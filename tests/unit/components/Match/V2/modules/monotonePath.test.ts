import monotonePath from "components/Match/V2/modules/monotonePath";

const toPoints = ( ys: number[] ) => ys.map( ( y, index ) => ( { x: index * 30, y } ) );

// Every y in the path: where the curve starts, its control points and where it
// lands. A Bézier curve stays inside its control points, so if these are within
// a range then the curve is too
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

describe( "monotonePath", ( ) => {
  it( "passes through every point", ( ) => {
    const points = toPoints( [90, 20, 45, 90] );
    const path = monotonePath( points );
    expect( path.startsWith( "M0,90C" ) ).toBe( true );
    expect( segmentsOf( path ).map( ( { to, toX } ) => ( { x: toX, y: to } ) ) )
      .toEqual( points.slice( 1 ) );
  } );

  it.each( [
    ["one sharp peak", [97, 97, 97, 8, 97, 97]],
    ["a steep climb after a flat stretch", [97, 96, 95, 10, 8, 60]],
  ] )( "never goes past the points on either side with %s", ( _label, ys ) => {
    segmentsOf( monotonePath( toPoints( ys ) ) ).forEach( ( { from, to, controls } ) => {
      controls.forEach( control => {
        expect( control ).toBeGreaterThanOrEqual( Math.min( from, to ) );
        expect( control ).toBeLessThanOrEqual( Math.max( from, to ) );
      } );
    } );
  } );

  it( "has no corner where two curves meet", ( ) => {
    const segments = segmentsOf( monotonePath( toPoints( [97, 90, 60, 20, 8, 45, 80] ) ) );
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
    expect( segmentsOf( monotonePath( mirrored ) ).map( ( { controls } ) => controls ) )
      .toEqual( segmentsOf( monotonePath( toPoints( ys ) ) ).map( ( { controls } ) => controls ) );
  } );
} );
