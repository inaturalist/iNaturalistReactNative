export interface Point {
  x: number;
  y: number;
}

// Keeps a tangent from overshooting the points on either side of it
// (Steffen's limiter, as in d3's curveMonotoneX)
const limitedTangent = ( before: Point, at: Point, after: Point ) => {
  const widthBefore = at.x - before.x;
  const widthAfter = after.x - at.x;
  const slopeBefore = ( at.y - before.y ) / widthBefore;
  const slopeAfter = ( after.y - at.y ) / widthAfter;
  const average = ( slopeBefore * widthAfter + slopeAfter * widthBefore )
    / ( widthBefore + widthAfter );
  return ( Math.sign( slopeBefore ) + Math.sign( slopeAfter ) )
    * Math.min( Math.abs( slopeBefore ), Math.abs( slopeAfter ), Math.abs( average ) / 2 );
};

// The tangent at the first or last point, from its only neighbor
const endTangent = ( slope: number, neighborTangent: number ) => (
  ( 3 * slope - neighborTangent ) / 2
);

const round = ( value: number ) => Math.round( value * 100 ) / 100;

// An SVG path for a smooth curve through every point that never goes above or
// below the points on either side. Points must run in one direction along x
const monotonePath = ( points: Point[] ): string => {
  if ( points.length === 0 ) return "";
  const start = `M${round( points[0].x )},${round( points[0].y )}`;
  if ( points.length === 1 ) return start;

  const slopes = points.slice( 1 ).map( ( point, index ) => (
    ( point.y - points[index].y ) / ( point.x - points[index].x )
  ) );
  const inner = points.slice( 1, -1 ).map( ( point, index ) => (
    limitedTangent( points[index], point, points[index + 2] )
  ) );
  const tangents = inner.length === 0
    ? [slopes[0], slopes[0]]
    : [
      endTangent( slopes[0], inner[0] ),
      ...inner,
      endTangent( slopes[slopes.length - 1], inner[inner.length - 1] ),
    ];

  const curves = points.slice( 1 ).map( ( to, index ) => {
    const from = points[index];
    const third = ( to.x - from.x ) / 3;
    return `C${[
      from.x + third,
      from.y + third * tangents[index],
      to.x - third,
      to.y - third * tangents[index + 1],
      to.x,
      to.y,
    ].map( round ).join( "," )}`;
  } );
  return start + curves.join( "" );
};

export default monotonePath;
