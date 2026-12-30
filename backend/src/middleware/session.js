import Cookies from 'universal-cookie'
import { readSession, setGuest } from '../lib/session.js'
import { infoLogger as info } from '../lib/logger.js'
import Response from '../lib/response.js'

export default ( cookieName ) => {

  return async ( req, res, next ) => {
    try {
      const cookie = new Cookies( req.headers.cookie ).get( cookieName, { doNotParse: true } )
      req.session = await readSession( cookie )
    }
    catch( error ) {
      info( `Error reading the session: ${error}`, 'ERROR' )
      return Response.error( res, 'Error reading the session', 500 )
    }

    if ( req.session.problem ) {
      setGuest( res )
    }
    if ( req.session.problem === 'invalid' ) {
      info( `Session cookie not made by this program, from ${req.clientip}`, 'WARN' )
    }

    next()
  }
}
