import 'dotenv/config'
import express from 'express';
const router = express.Router();
import crypto from 'crypto'
import Response from '../lib/response.js'
import { encryptSession } from '../lib/session.js'
import { infoLogger as info } from '../lib/logger.js'
import { defaultSession } from '../middleware/session.js';
import User from '../models/user.js'
//import { createAssessment } from '../lib/recaptcha.js'

const sessionCookieName = process.env.SESSION_COOKIE_NAME
const cookieSecure = process.env.COOKIE_SECURE === '1' || process.env.NODE_ENV === 'production'
const cookieOptions = { sameSite: 'strict', httpOnly: true, secure: cookieSecure, path: '/' }
const pbkdf2Iterations = parseInt( process.env.PBKDF2_ITERATIONS || '600000', 10 )
const legacyIterationCandidates = Array.from(
  new Set(
    [
      pbkdf2Iterations,
      600000,
      310000,
      100000,
      ...( process.env.PBKDF2_LEGACY_ITERATIONS || '' )
        .split( ',' )
        .map( ( value ) => parseInt( value.trim(), 10 ) )
    ].filter( ( value ) => Number.isInteger( value ) && value > 0 )
  )
)

const verifyPasswordHash = ( password, pwhash ) => {
  if ( typeof pwhash !== 'string' || pwhash.length === 0 ) {
    return { matched: false, matchedIter: undefined, partsLength: 0 }
  }

  const hashParts = pwhash.split( '.' )

  if ( hashParts.length === 3 ) {
    const [ salt, iterPart, key ] = hashParts
    const storedIter = parseInt( iterPart, 10 )
    if ( !Number.isInteger( storedIter ) || storedIter <= 0 || !salt || !key ) {
      return { matched: false, matchedIter: undefined, partsLength: hashParts.length }
    }

    const calcKey = crypto.pbkdf2Sync( password, salt, storedIter, 64, 'sha256' ).toString( 'hex' )
    return { matched: calcKey === key, matchedIter: storedIter, partsLength: hashParts.length }
  }

  if ( hashParts.length === 2 ) {
    const [ salt, key ] = hashParts
    if ( !salt || !key ) {
      return { matched: false, matchedIter: undefined, partsLength: hashParts.length }
    }

    for ( const iter of legacyIterationCandidates ) {
      const calcKey = crypto.pbkdf2Sync( password, salt, iter, 64, 'sha256' ).toString( 'hex' )
      if ( calcKey === key ) {
        return { matched: true, matchedIter: iter, partsLength: hashParts.length }
      }
    }
  }

  return { matched: false, matchedIter: undefined, partsLength: hashParts.length }
}


router.cerberus = {
  name: 'session',
  routes: {
    '/':       { rateLimit: { perMinute: 60 }, session: { reqType: [ "none", "user", "default", "unverified" ] } },
    '/logout': { rateLimit: { perMinute: 60 },  session: { reqType: [ "user" ] } },
    '/login':  { rateLimit: { perMinute: 10 },  session: { reqType: [ "none", "default", "unverified" ] } }
  }
}



router.get( '/', async function (req, res) {

  
  const session = req.session

  if ( session.type == 'none' ) {
    const sessionCookie = encryptSession( defaultSession );
    res.cookie( sessionCookieName, sessionCookie, { ...cookieOptions, maxAge: 300000 } )
    return Response.ok( res, { isLoggedIn: false, id: 0, email: "guest", default: true  } )
  }
  

  try {
    if ( session?.isLoggedIn ) {
      return Response.ok( res, { isLoggedIn: true, id: session.id, email: session.email } )
    }
    else {
      return Response.ok( res, { isLoggedIn: false } )
    }

  }
  catch( error ) {
    info( "Error getting the session", 'WARNING' );
    return Response.error( res, error, 500 )
  }
  
})




router.post( '/login', async function (req, res) {


  const { email, password } = req.body;



  

  
  try {



    const records = await User.get( { email } );

    if ( records.count == 0 ) {
      return Response.error( res, "Unknown user or bad password", 403 )
    }
    const record = records.rows[0];



    const { matched, matchedIter, partsLength } = verifyPasswordHash( password, record.pwhash )

    
    if (email === record.email && matched ) {

      // Transparently upgrade hash if iterations are below current policy
      if ( matchedIter < pbkdf2Iterations || partsLength !== 3 ) {
        const newSalt = crypto.randomBytes(16).toString('hex');
        const newKey = crypto.pbkdf2Sync( password, newSalt, pbkdf2Iterations, 64, 'sha256' ).toString('hex');
        const newPwhash = `${newSalt}.${pbkdf2Iterations}.${newKey}`;
        await User.updatePwhash( { userid: record.id, pwhash: newPwhash } ).catch( err => info( err, 'ERROR' ) );
      }

      if ( record.email_verified && record.allowed ) {
        const sessionCookie = encryptSession( { id: record.id, email: record.email, isLoggedIn: true, type: "user" } );
        res.cookie( sessionCookieName, sessionCookie, { ...cookieOptions, maxAge: 86400000 } )
        return Response.ok( res, { isLoggedIn: true, id: record.id, email: record.email  } )
      }
      else {
        const sessionCookie = encryptSession( { id: record.id, email: record.email, isLoggedIn: false, type: "unverified"} );
        res.cookie( sessionCookieName, sessionCookie, { ...cookieOptions, maxAge: 600000 } )

        if ( ! record.email_verified ) {
          return Response.error( res, "Email unverified" )
        }
        else {
          return Response.error( res, "Account not approved" )
        }
        
      }
    }

    return Response.error( res, "Unknown user or bad password",  403 )

  }
  catch( error ) {
    info( error, 'ERROR' )
    return Response.error( res, error, 500 )
  }
  
})



router.post( '/logout', async function (req, res) {


  //  const cookies = new Cookies( req.headers.cookie );
  res.cookie( sessionCookieName, '', { ...cookieOptions, maxAge: 0 } )
  return Response.ok( res, {} )

})



export default router



