import 'dotenv/config'
import express from 'express';
const router = express.Router();
import crypto from 'crypto'
import Response from '../lib/response.js'
import { startSession, endSession } from '../lib/session.js'
import { infoLogger as info } from '../lib/logger.js'
import User from '../models/user.js'
//import { createAssessment } from '../lib/recaptcha.js'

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
    '/':       { rateLimit: { perMinute: 60 }, session: { reqType: [ "guest", "user", "unverified" ], withoutCookie: true } },
    '/logout': { rateLimit: { perMinute: 60 }, session: { reqType: [ "guest", "user", "unverified" ], withoutCookie: true } },
    '/login':  { rateLimit: { perMinute: 10 }, session: { reqType: [ "guest", "unverified" ] } }
  }
}



router.get( '/', async function (req, res) {

  const { isLoggedIn, id, email, problem } = req.session

  if ( isLoggedIn ) {
    return Response.ok( res, { isLoggedIn, id, email } )
  }

  return Response.ok( res, {
    isLoggedIn: false, id: 0, email: "guest", default: true, ...( problem === 'expired' && { expired: true } )
  } )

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
        await startSession( res, { userid: record.id, type: 'user' } )
        return Response.ok( res, { isLoggedIn: true, id: record.id, email: record.email  } )
      }
      else {
        await startSession( res, { userid: record.id, type: 'unverified' } )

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

  await endSession( req, res )
  return Response.ok( res, {} )

})



export default router



