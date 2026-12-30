import Cookies from 'universal-cookie'
import { encryptSession, decryptSession } from '../lib/session.js'
import { infoLogger as info } from '../lib/logger.js'
import Response from '../lib/response.js'

const defaultSession = { email: "guest", id: 0,  isLoggedIn: false, type: "default" }
const noSession      = { email: "none",  id: -1, isLoggedIn: false, type: "none" }

const sessionCookieName = process.env.SESSION_COOKIE_NAME

export { defaultSession }

export default ( cookieName ) => {

  return ( req, res, next ) => {
    let session = undefined;

    try {
      const cookies = new Cookies( req.headers.cookie )
      if ( cookies ) {
        const sessionCookie = cookies.get( cookieName )

        if ( sessionCookie ) {
            session = decryptSession( sessionCookie )
        }
      }
    }
    catch( error ) {
      info( 'Error occured getting session cookie', 'WARNING' )
      info( error, 'ERROR' )
    }

    if ( session == undefined ) {
      session = noSession;
    }



    req.session = session
      
    next();
      
  }
}
