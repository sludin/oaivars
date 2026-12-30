// Uses a running oaivars like a visitor: signs in, looks up variables and resets a password by mail.
// Also plays the mail server. Usage: node check.js URL MAIL_PORT, with /check/tls.pem and tls.key.
import crypto from 'node:crypto'
import fs from 'node:fs'
import tls from 'node:tls'
import assert from 'node:assert/strict'

const [ url, mailPort ] = process.argv.slice( 2 )
const api = `${url}/api/v1`

// Knows just enough SMTP to take one mail at a time.
const mails = []
tls.createServer( { cert: fs.readFileSync( '/check/tls.pem' ), key: fs.readFileSync( '/check/tls.key' ) }, socket => {
  let text = '', body = false
  const say = line => socket.write( `${line}\r\n` )
  socket.on( 'error', () => {} )
  socket.on( 'data', chunk => {
    text += chunk
    for ( let end; ( end = text.indexOf( body ? '\r\n.\r\n' : '\r\n' ) ) >= 0; ) {
      const line = text.slice( 0, end )
      text = text.slice( end + ( body ? 5 : 2 ) )
      if ( body ) { mails.push( line ); body = false; say( '250 ok' ) }
      else if ( /^EHLO/i.test( line ) ) { say( '250-test' ); say( '250 AUTH PLAIN' ) }
      else if ( /^AUTH/i.test( line ) ) say( '235 ok' )
      else if ( /^DATA/i.test( line ) ) { body = true; say( '354 go' ) }
      else if ( /^QUIT/i.test( line ) ) { say( '221 bye' ); socket.end() }
      else say( '250 ok' )
    }
  } )
  say( '220 test' )
} ).listen( Number( mailPort ), '0.0.0.0' )

const wait = ms => new Promise( resolve => setTimeout( resolve, ms ) )

// One visitor with their own cookies.
const visitor = () => {
  let cookie = ''
  return async ( path, body ) => {
    const headers = { 'X-Forwarded-Proto': 'https', cookie, ...( body && { 'content-type': 'application/json' } ) }
    const r = await fetch( api + path, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify( body ) } )
    for ( const c of r.headers.getSetCookie() ) {
      assert.match( c, /HttpOnly; Secure/, 'the cookie is protected' )
      cookie = c.split( ';' )[ 0 ]
    }
    return { status: r.status, ...await r.json() }
  }
}

for ( let i = 0; ; i++ ) {
  if ( ( await fetch( `${api}/session`, { headers: { 'X-Forwarded-Proto': 'https' } } ).catch( () => undefined ) )?.ok ) break
  if ( i > 60 ) throw new Error( 'oaivars does not answer' )
  await wait( 500 )
}

const signIn = async ( email, password ) => {
  const ask = visitor()
  await ask( '/session' )
  return { ask, answer: await ask( '/session/login', { email, password } ) }
}

const guest = visitor()
await guest( '/session' )
assert.notEqual( ( await guest( '/vars' ) ).data?.count, 9277, 'a guest gets no variables' )
assert.equal( ( await signIn( 'u7@example.com', 'wrong' ) ).answer.status, 403 )
const { ask, answer } = await signIn( 'u7@example.com', 'pw7-first' )
assert.equal( answer.data?.isLoggedIn, true, 'u7 can sign in' )
const all = await ask( '/vars' )
assert.equal( all.data.count, 9277, 'all variables are there' )
const one = await ask( `/vars/${all.data.rows[ 1 ].id}` )
assert.ok( one.data.var.data.length > 0, 'a variable has its numbers' )
console.log( 'ok: signing in and searching' )

// The reset form has a puzzle to solve first.
const puzzle = await guest( '/user/challenge' )
let number = 0
while ( crypto.createHash( 'sha256' ).update( puzzle.salt + number ).digest( 'hex' ) !== puzzle.challenge ) number++
const token = Buffer.from( JSON.stringify( { ...puzzle, number } ) ).toString( 'base64' )
assert.equal( ( await guest( '/user/resetpassword', { email: 'u8@example.com', token } ) ).status, 200 )
for ( let i = 0; !mails.length && i < 40; i++ ) await wait( 250 )
const mail = ( mails[ 0 ] ?? '' ).replace( /=\r\n/g, '' )
const link = mail.match( /https:\/\/oaivars\.com\/reset\/([0-9a-f]+)/ )
assert.ok( link && /^To: u8@example\.com/m.test( mail ), 'the mail with the link arrives' )
const changed = await guest( '/user/resetchangepw', { token: link[ 1 ], password: 'pw8-second' } )
assert.equal( changed.status, 200, JSON.stringify( changed ) )
assert.equal( ( await signIn( 'u8@example.com', 'pw8-first' ) ).answer.status, 403, 'the old password is gone' )
assert.equal( ( await signIn( 'u8@example.com', 'pw8-second' ) ).answer.data?.isLoggedIn, true, 'the new one works' )
console.log( 'ok: resetting a password' )
process.exit( 0 )
