import handleError from "api/error";

const opts = {
  api_token: "test-token",
  user_agent: "test-agent",
};

const errorFrom = apiError => handleError(
  apiError,
  { context: { functionName: "testFunction", opts } },
).catch( e => e );

describe( "handleError", () => {
  // 401s and 429s log this context and repeat it in the error's message
  it.each( [
    ["401 with a response", { response: { status: 401 } }],
    ["401 without a response", { status: 401 }],
    ["429 with a response", { response: { status: 429 } }],
    ["429 without a response", { status: 429 }],
    ["500", { response: { status: 500, json: async () => ( { status: "500" } ) } }],
  ] )( "keeps the API token out of a %s", async ( _name, apiError ) => {
    const error = await errorFrom( apiError );

    expect( error.context ).toMatchObject( { functionName: "testFunction" } );
    expect( error.context.opts ).toEqual( { user_agent: "test-agent" } );
    expect( error.message ).not.toContain( "test-token" );
  } );

  it( "leaves the caller's opts alone", async () => {
    await errorFrom( { status: 401 } );

    expect( opts.api_token ).toBe( "test-token" );
  } );
} );
