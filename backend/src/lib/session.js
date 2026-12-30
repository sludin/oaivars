import crypto from 'crypto'
import User from '../models/user.js'
import Session from '../models/session.js'

const algorithm = 'aes-256-gcm'

const cookieName = process.env.SESSION_COOKIE_NAME
const cookieSecure = process.env.COOKIE_SECURE === '1' || process.env.NODE_ENV === 'production'
const cookieOptions = { sameSite: 'strict', httpOnly: true, secure: cookieSecure, path: '/' }

const day = 24 * 60 * 60
const lifetime = { user: 30 * day, unverified: 10 * 60 }
// The browser keeps a login longer than it is valid. Otherwise an expired one would look like a first visit.
const cookieLifetime = { user: 60 * day, unverified: 10 * 60 }

const guest = { type: 'guest', id: 0, email: 'guest', isLoggedIn: false }

function getSessionKey()
{
  const source = process.env.SESSION_KEY;
  if ( !source ) {
    throw new Error( 'SESSION_KEY is not configured' )
  }

  const hexPattern = /^[0-9a-fA-F]{64}$/
  if ( hexPattern.test( source ) ) {
    return Buffer.from( source, 'hex' )
  }

  return crypto.createHash( 'sha256' ).update( source, 'utf8' ).digest()
}

function encrypt( text )
{
  const iv = crypto.randomBytes( 12 )
  const cipher = crypto.createCipheriv( algorithm, getSessionKey(), iv )
  const encrypted = cipher.update( text, 'utf8', 'hex' ) + cipher.final( 'hex' )
  return `${iv.toString( 'hex' )}.${cipher.getAuthTag().toString( 'hex' )}.${encrypted}`
}

// Undefined unless this program made it.
function decrypt( cookie )
{
  const parts = /^([0-9a-f]{24})\.([0-9a-f]{32})\.([0-9a-f]+)$/.exec( cookie )
  if ( !parts ) {
    return undefined
  }

  const [ iv, tag, text ] = parts.slice( 1 ).map( ( part ) => Buffer.from( part, 'hex' ) )
  const decipher = crypto.createDecipheriv( algorithm, getSessionKey(), iv )
  decipher.setAuthTag( tag )
  try {
    return decipher.update( text, undefined, 'utf8' ) + decipher.final( 'utf8' )
  }
  catch {
    return undefined
  }
}

// Everyone is a guest, a user, or unverified: the right password, but not confirmed or approved yet.
// `problem` says why someone became a guest just now: 'none' (no cookie), 'expired' or 'invalid'.
async function readSession( cookie )
{
  if ( !cookie ) {
    return { ...guest, problem: 'none' }
  }

  const text = decrypt( cookie )
  if ( text === undefined ) {
    return { ...guest, problem: 'invalid' }
  }
  if ( text === 'guest' ) {
    return guest
  }

  const row = await Session.get( text )
  const user = row && ( await User.get( { userid: row.user_id } ) ).rows[0]
  if ( !user || ( row.type === 'user' && !( user.email_verified && user.allowed ) ) ) {
    return { ...guest, problem: 'expired' }
  }

  return { type: row.type, id: user.id, email: user.email, isLoggedIn: row.type === 'user', key: text }
}

function setGuest( res )
{
  res.cookie( cookieName, encrypt( 'guest' ), cookieOptions )
}

async function startSession( res, { userid, type } )
{
  const id = await Session.create( { userid, type, seconds: lifetime[type] } )
  res.cookie( cookieName, encrypt( id ), { ...cookieOptions, maxAge: cookieLifetime[type] * 1000 } )
}

async function endSession( req, res )
{
  if ( req.session?.key ) {
    await Session.delete( req.session.key )
  }
  setGuest( res )
}

export { readSession, setGuest, startSession, endSession }
