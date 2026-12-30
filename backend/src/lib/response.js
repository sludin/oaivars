class Response
{
  ok( res, data = undefined )
  {
    const response = {};
    
    if ( data )
    {
      response.data = data;
    }
    
    return res.status(200).json( response );
  }

  error( res, error, code = 400 )
  {
    const response = { error: error };


    return res.status(code).json( response );
  }

  methodNotAllowed( res )
  {
    return this.error( res, "Method Not Allowed", 405 );
  }
  
  unauthorized( res )
  {
    return this.error( res, "Unauthorized", 403 );
  }

  // The page goes to the index when it sees `session`: 'none', 'expired' or 'login'.
  needsSession( res, session )
  {
    return res.status( session === 'login' ? 403 : 401 ).json( { error: "Unauthorized", session } );
  }

  notFound( res )
  {
    return this.error( res, "Not Found", 404 );
  }

  redirect( res, url ) {
    return res.redirect( url );
  }

}

export default new Response();
