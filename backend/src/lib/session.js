import crypto from 'crypto'
import { infoLogger as info } from '../lib/logger.js'

const algorithm = 'aes-256-gcm'
const separator = ','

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

function encryptSession( { id, email, isLoggedIn, type } )
{
  const key = getSessionKey()

  try
  {
    const text = [ id, email, isLoggedIn, type ].join( separator )
    const iv = crypto.randomBytes(12)
    const cipher = crypto.createCipheriv( algorithm, key, iv )
    let encrypted = cipher.update( text, 'utf8', 'hex' )
    encrypted += cipher.final( 'hex' )
    const tag = cipher.getAuthTag().toString( 'hex' )

    return `${iv.toString( 'hex' )}.${tag}.${encrypted}`
  }
  catch( error )
  {
    info( "Error occured encrypting session", 'WARNING' );
    return undefined
  }
}

function decryptSession( sessionCookie )
{
  const key = getSessionKey()

  try
  {
    const parts = sessionCookie.split( '.' )
    if ( parts.length !== 3 ) {
      throw new Error( 'Invalid session cookie format' )
    }

    const [ ivHex, tagHex, token ] = parts
    const iv = Buffer.from( ivHex, 'hex' )
    const tag = Buffer.from( tagHex, 'hex' )

    const decipher = crypto.createDecipheriv( algorithm, key, iv )
    decipher.setAuthTag( tag )
    let decrypted = decipher.update( token, 'hex', 'utf8' )
    decrypted += decipher.final( 'utf8' )
    
    const args = decrypted.split( separator )
    return { id: args[0], email: args[1], isLoggedIn: args[2] == 'true', type: args[3] }
  }
  catch( error )
  {
    info( "Error occured decrypting session", 'WARNING' );
    return undefined
  }
}



export { encryptSession, decryptSession }
