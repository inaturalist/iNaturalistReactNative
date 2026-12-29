export interface Point {
  x: number;
  y: number;
}

const round = ( value: number ) => Math.round( value * 100 ) / 100;

// An SVG path for a smooth curve through every point, drawn the way the charts
// on the website are (a cardinal spline, as in d3's curveCardinal). It leaves
// each point parallel to the line between that point's neighbors, so it can go
// a little above or below the points themselves
const cardinalPath = ( points: Point[] ): string => {
  if ( points.length === 0 ) return "";
  const start = `M${round( points[0].x )},${round( points[0].y )}`;
  const curves = points.slice( 1 ).map( ( to, index ) => {
    const from = points[index];
    const before = points[index - 1] ?? to;
    const after = points[index + 2] ?? from;
    return `C${[
      from.x + ( to.x - before.x ) / 6,
      from.y + ( to.y - before.y ) / 6,
      to.x - ( after.x - from.x ) / 6,
      to.y - ( after.y - from.y ) / 6,
      to.x,
      to.y,
    ].map( round ).join( "," )}`;
  } );
  return start + curves.join( "" );
};

export default cardinalPath;
