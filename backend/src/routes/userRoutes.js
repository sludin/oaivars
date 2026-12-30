import 'dotenv/config'
import express from 'express';
const router = express.Router();
import crypto from 'crypto'
import Response from '../lib/response.js'
import { sendVerifyEmail, sendReviewingEmail, validateToken, sendPasswordReset, validateResetToken } from '../lib/verifyemail.js'
import { infoLogger as info } from '../lib/logger.js'
import { startSession, endSession } from '../lib/session.js'

import User from '../models/user.js'
import Token from '../models/token.js'
import Session from '../models/session.js'
import { createChallenge, verifyChallenge } from '../lib/altcha.js';

const pbkdf2Iterations = parseInt( process.env.PBKDF2_ITERATIONS || '600000', 10 )
const resetMinDurationMs = parseInt( process.env.RESET_REQUEST_MIN_DURATION_MS || '300', 10 )
const autoAllowEnabled = [ '1', 'true', 'yes', 'on' ].includes( `${process.env.AUTO_ALLOW_ENABLED || ''}`.toLowerCase() )
const autoAllowRegexSource = process.env.AUTO_ALLOW_EMAIL_REGEX || ''

let autoAllowRegex;
if ( autoAllowEnabled ) {
  try {
    autoAllowRegex = new RegExp( autoAllowRegexSource, 'i' )
  }
  catch {
    throw new Error( 'AUTO_ALLOW_EMAIL_REGEX must be a valid regular expression when AUTO_ALLOW_ENABLED is enabled' )
  }
}

const maxTokens = 2;

const emailPattern = /^([a-zA-Z0-9._%+-]+)@(([a-zA-Z0-9.-]+)+\.[a-zA-Z]{2,})$/;

const sleep = ( ms ) => new Promise( resolve => setTimeout( resolve, ms ) )

const normalizeResetTiming = async ( startedAt ) => {
  const elapsed = Date.now() - startedAt
  const remaining = resetMinDurationMs - elapsed
  if ( remaining > 0 ) {
    await sleep( remaining )
  }
}

const shouldAutoAllow = ( email ) => {
  if ( !autoAllowEnabled ) {
    return false
  }

  if ( !autoAllowRegexSource || autoAllowRegexSource.trim().length === 0 ) {
    return false
  }

  return autoAllowRegex.test( email )
}

router.cerberus = {
  name: 'user',
  routes: {
    // People open these two from an email, often without a cookie. The token in the link is the proof.
    '/verify/:token': { rateLimit: { perMinute: 4 },  session: { reqType: [ "guest", "user", "unverified" ], withoutCookie: true } },
    '/resetchangepw': { rateLimit: { perMinute: 4 },  session: { reqType: [ "guest", "user", "unverified" ], withoutCookie: true } },
    '/resend':        { rateLimit: { perMinute: 4 },  session: { reqType: [ "unverified" ] } },
    '/challenge':     { rateLimit: { perMinute: 4 },  session: { reqType: [ "guest", "unverified" ] } },
    '/create':        { rateLimit: { perMinute: 4 },  session: { reqType: [ "guest", "unverified" ] }, captcha: { required: true, body: 'token' }  },
    '/resetpassword': { rateLimit: { perMinute: 4 },  session: { reqType: [ "guest", "unverified" ] }, captcha: { required: true, body: 'token' }  }
  }
}

router.get( '/verify/:token', async function( req, res ) {

  const encryptedToken = req.params.token

  const token = validateToken( encryptedToken )

  if ( ! token ) {
    return Response.error( res, 'Error validating token' )
  }

  if ( Date.now() / 1000 > token.expiration ) {
    return Response.error( res, 'Token expired' )
  }

  const rows = await Token.get( { token: token.token })

  if ( rows.count == 0 ) {
    return Response.error( res, 'Invalid token' )
  }

  await Token.delete( { userid: token.userid } )
  await User.verifyEmail( { userid: token.userid, status: true } )

  const autoAllow = shouldAutoAllow( token.email )
  if ( autoAllow ) {
    await User.updateAllow( { userid: token.userid, allowed: true } )
    sendReviewingEmail( token.email, { userNotice: false } )
  }
  else {
    sendReviewingEmail( token.email )
  }
  

  return Response.ok( res, {} )
  
})


router.post( '/resend', async function( req, res ) {
  const session = req.session;

  if ( ! session ) {
    return Response.error( res, "No session - authenticate again" )
  }

  if ( session.isLoggedIn ) {
    return Response.error( res, "user already logged in" )
  }
  
  try {
    const rows = await Token.get( { userid: session.id } )

    if ( rows.count >= maxTokens ) {
      return Response.error( res, "Too many outstanding tokens.  Wait before rerequesting" )
    }

    const tokenInfo = sendVerifyEmail( session.id, session.email )
    await Token.create( { userid: session.id, token: tokenInfo.token, expiration: tokenInfo.expiration } )
    
    return Response.ok( res, {} )

  }
  catch( error ) {
    info( error, 'ERROR' )
    return Response.error( res, error )
  }

})

router.post( '/create', async function (req, res) {
  
  const { email, password } = req.body;

  if ( typeof email !== 'string' || !email.match( emailPattern ) ) {
    return Response.error( res, "Invalid email", 400 )
  }

  if ( typeof password !== 'string' || password.length < 8 ) {
    return Response.error( res, "Password must be at least 8 characters", 400 )
  }
  
  try {
    // TODO: Check if email exists
    const rows = await User.get( { email } );

    if ( rows.count !== 0 ) {
      return Response.error( res, "User already exists" )
    }


    const salt = crypto.randomBytes(16).toString('hex');
    const key = crypto.pbkdf2Sync( password, salt, pbkdf2Iterations, 64, 'sha256').toString( 'hex' );
    const pwhash = `${salt}.${pbkdf2Iterations}.${key}`;

    await User.create( { email, pwhash } )
    const resp = await User.get( { email } );
    if ( resp.count == 0 ) {
      info( "Error occured while retrieving just created user", 'ERROR' )
      return Response.error( "Error creating account" )
    }

    const id = resp.rows[0].id;

    try {
      const tokenInfo = sendVerifyEmail( id, email )
      await Token.create( { userid: id, token: tokenInfo.token, expiration: tokenInfo.expiration } )
    }
    catch( error ) {
      info( error, 'ERROR' )

      await Token.delete( { userid: id } )
      await User.delete( { userid: id } )
      return Response.error( res, "Error creating account" )
    }

    const user = { id: id, email: email, isLoggedIn: false };
    await startSession( res, { userid: id, type: 'unverified' } )
    return Response.ok( res, { user: { ...user, verified: false } } )

  }
  catch( error ) {
    info( error, 'ERROR' )
    return Response.error( res, error )
  }
  
})

router.get( '/challenge', async function( _req, res ) {
  const challenge = createChallenge()
  return res.status(200).json( challenge );
})


router.post( '/resetpassword', async ( req, res ) => {
  const startedAt = Date.now()

  try {

    const { email } = req.body;

    if ( typeof email !== 'string' || ! email.match( emailPattern ) ) {
      await normalizeResetTiming( startedAt )
      return Response.ok( res, {} )
    }

    
    var resp = await User.get( { email } );
    if ( resp.count == 0 ) {
      await normalizeResetTiming( startedAt )
      return Response.ok( res, {} )
    }

    const user = resp.rows[0];


    resp = await Token.get( { userid: user.id } )
    if ( resp.count >= maxTokens ) {
      return Response.error( res, "Too many outstanding tokens.  Wait before rerequesting" )
    }


    try {
      const tokenInfo = sendPasswordReset( user.id, user.email )
      await Token.create( { userid: user.id, token: tokenInfo.token, expiration: tokenInfo.expiration } )
    }
    catch( error ) {
      info( error, 'ERROR' )
      await Token.delete( { userid: user.id } )
      return Response.error( res, "Error creating token" )
    }




    
    await normalizeResetTiming( startedAt )
    return Response.ok( res, {} )

  }
  catch( error ) {
    info( error, 'ERROR' )
    await normalizeResetTiming( startedAt )
    return Response.error( res, error )
  }
})

router.post( '/resetchangepw', async ( req, res ) => {

  const { password, token } = req.body;

  
  const t = validateResetToken( token )
  if ( t === undefined ) {
    return Response.error( res, "Invalid Token" )
  }

  const now = Math.floor( Date.now() / 1000 )
  const expiration = parseInt( t.expiration, 10 )
  if ( Number.isNaN( expiration ) || now > expiration ) {
    return Response.error( res, "Token expired" )
  }

  var id = t.userid;

  try {
    const rows = await Token.get( { token: t.token })
    if ( rows.count == 0 ) {
      throw( "Invalid token" )
    }

    const row = rows.rows[0]
    if ( `${row.user_id}` !== `${id}` ) {
      throw( "Invalid token mismatch" )
    }

    if ( now > parseInt( row.expiration, 10 ) ) {
      throw( "Token expired" )
    }

  }
  catch( e ) {
    info( e, 'ERROR' )
    return Response.error( res, e )
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto.pbkdf2Sync( password, salt, pbkdf2Iterations, 64, 'sha256').toString( 'hex' );
  const pwhash = `${salt}.${pbkdf2Iterations}.${key}`;


  try {
    await Token.delete( { userid: id } )
    await User.updatePwhash( { userid: t.userid, pwhash } )
    // Whoever knew the old password, or copied a cookie, is out.
    await Session.deleteAll( { userid: id } )
    if ( `${req.session?.id}` === `${id}` ) {
      await endSession( req, res )
    }
  }
  catch( e ) {
    info( e, 'ERROR' )
    return Response.error( res, "Update failed" )
  }

  return Response.ok( res, {} )
  
})


export default router;



