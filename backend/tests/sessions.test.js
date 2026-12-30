import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sqlite3 from 'sqlite3'

const port = 34904
const root = `http://127.0.0.1:${port}/api/v1`
const secret = 'ab'.repeat( 32 )
const day = 24 * 60 * 60
let child, db, calls = 0

const sql = ( text, args = [] ) => new Promise( ( resolve, reject ) =>
  db.all( text, args, ( error, rows ) => error ? reject( error ) : resolve( rows ) ) )

// A browser: it keeps its cookie. Every call has its own address, so that the rate limits stay out of it.
const browser = ( cookie ) => {
  const call = async ( url, body ) => {
    const response = await fetch( root + url, {
      method: body ? 'POST' : 'GET',
      headers: {
        'X-Forwarded-Proto': 'https', 'X-Forwarded-For': `10.0.${++calls >> 8}.${calls & 255}`,
        'Content-Type': 'application/json', ...( call.cookie && { Cookie: call.cookie } )
      },
      body: body && JSON.stringify( body )
    } )
    call.set = response.headers.get( 'set-cookie' )
    if ( call.set ) call.cookie = call.set.split( ';' )[0]
    return { status: response.status, json: await response.json() }
  }
  call.cookie = cookie
  return call
}

const addUser = async ( email, { verified = 1, allowed = 1 } = {} ) => {
  const key = crypto.pbkdf2Sync( 'password', 'salt', 1000, 64, 'sha256' ).toString( 'hex' )
  await sql( 'insert into users ( email, email_verified, pwhash, allowed ) values ( ?, ?, ?, ? )', [ email, verified, `salt.1000.${key}`, allowed ] )
  return ( await sql( 'select id from users where email = ?', [ email ] ) )[0].id
}

const signIn = async ( email ) => {
  const b = browser()
  await b( '/session' )
  assert.equal( ( await b( '/session/login', { email, password: 'password' } ) ).status, 200 )
  return b
}

const solve = ( { algorithm, challenge, maxnumber, salt, signature } ) => {
  for ( let number = 0; number <= maxnumber; number++ ) {
    if ( crypto.createHash( 'sha256' ).update( salt + number ).digest( 'hex' ) === challenge ) {
      return Buffer.from( JSON.stringify( { algorithm, challenge, number, salt, signature } ) ).toString( 'base64' )
    }
  }
}

test.before( async () => {
  const dir = fs.mkdtempSync( path.join( os.tmpdir(), 'oaivars-sessions-' ) )
  const env = {
    PATH: process.env.PATH, HTTPS_PORT: `${port}`, HOST_NAME: 'oaivars.example', TLS_DIR: '',
    DB_PATH: path.join( dir, 'vars.db' ), DB_USER_PATH: path.join( dir, 'users.db' ),
    SESSION_KEY: 'test', SESSION_COOKIE_NAME: 's', REVIEW_EMAIL: 'review@example.com', USE_AUTH: '1', PBKDF2_ITERATIONS: '1000',
    ALTCHA_HMAC_KEY: 'test', EMAIL_RESET_SECRET: secret, SMTP_HOST: '127.0.0.1', SMTP_PORT: '9'
  }
  const vars = new sqlite3.Database( env.DB_PATH )
  await new Promise( ( resolve ) => vars.exec( 'create table vars ( id integer primary key asc, type integer, dataset text, heading text, name text, label text )', () => vars.close( resolve ) ) )
  db = new sqlite3.Database( env.DB_USER_PATH )
  // As it is on the server: the program itself has to add what sessions need.
  await sql( 'create table tokens ( id integer primary key asc, user_id integer not null, expiration integer not null, token text not null )' )
  await sql( 'create table users ( id integer primary key asc, email text not null, email_verified boolean default false, pwhash text not null, allowed boolean default false )' )
  child = spawn( process.execPath, [ 'src/app.js' ], { env, stdio: 'ignore' } )
  for ( let i = 0; i < 50; i++ ) {
    if ( await browser()( '/session' ).catch( () => undefined ) ) return
    await new Promise( ( resolve ) => setTimeout( resolve, 100 ) )
  }
  throw new Error( 'the program does not answer' )
} )
test.after( () => { child.kill( 'SIGKILL' ); db.close() } )

test( 'loading the page makes a visitor a guest, for as long as the browser is open', async () => {
  const b = browser()
  const { status, json } = await b( '/session' )
  assert.equal( status, 200 )
  assert.deepEqual( json.data, { isLoggedIn: false, id: 0, email: 'guest', default: true } )
  assert.match( b.set, /HttpOnly/ )
  assert.doesNotMatch( b.set, /Max-Age|Expires/i )
  await b( '/session' )
  assert.equal( b.set, null )
} )

test( 'without a cookie, a call is refused with a guest cookie, and works after that', async () => {
  for ( const [ url, body ] of [ [ '/vars' ], [ '/user/challenge' ], [ '/session/login', { email: 'a@example.com', password: 'x' } ], [ '/user/create', {} ], [ '/user/resetpassword', {} ] ] ) {
    const { status, json } = await browser()( url, body )
    assert.equal( status, 401, url )
    assert.equal( json.session, 'none', url )
  }
  const b = browser()
  await b( '/user/challenge' )
  assert.equal( ( await b( '/user/challenge' ) ).status, 200 )
} )

test( 'links from emails work without a cookie, and when signed in', async () => {
  await addUser( 'links@example.com' )
  for ( const b of [ browser(), browser(), await signIn( 'links@example.com' ) ] ) {
    assert.match( ( await b( `/user/verify/${'0'.repeat( 80 )}` ) ).json.error, /validating token/ )
    assert.match( ( await b( '/user/resetchangepw', { password: 'x', token: '0'.repeat( 80 ) } ) ).json.error, /Invalid Token/ )
  }
} )

test( 'a damaged or made-up cookie is replaced by a guest cookie', async () => {
  const good = browser()
  await good( '/session' )
  const damaged = good.cookie.slice( 0, -1 ) + ( good.cookie.endsWith( '0' ) ? '1' : '0' )
  for ( const cookie of [ damaged, 's=nonsense', 's=a.b.c', 's=%7B%22a%22%3A1%7D' ] ) {
    const b = browser( cookie )
    const { status, json } = await b( '/vars' )
    assert.equal( status, 401, cookie )
    assert.equal( json.session, 'none', cookie )
    assert.equal( ( await b( '/user/challenge' ) ).status, 200, cookie )
  }
} )

test( 'a login lasts 30 days, and the server decides when it is over', async () => {
  const id = await addUser( 'month@example.com' )
  const b = await signIn( 'month@example.com' )
  // The browser keeps it longer. Otherwise an expired login would look like a first visit.
  assert.ok( Number( b.set.match( /Max-Age=(\d+)/ )[1] ) > 30 * day )
  assert.equal( ( await b( '/vars' ) ).status, 200 )
  assert.deepEqual( ( await b( '/session' ) ).json.data, { isLoggedIn: true, id, email: 'month@example.com' } )

  const [ { expires } ] = await sql( 'select expires from sessions where user_id = ?', [ id ] )
  assert.ok( Math.abs( expires - Date.now() / 1000 - 30 * day ) < 10 )

  await sql( 'update sessions set expires = ? where user_id = ?', [ Math.floor( Date.now() / 1000 ) - 1, id ] )
  const { status, json } = await browser( b.cookie )( '/vars' )
  assert.equal( status, 401 )
  assert.equal( json.session, 'expired' )
  assert.equal( ( await b( '/session' ) ).json.data.expired, true )
  assert.equal( ( await b( '/session' ) ).json.data.expired, undefined )
} )

test( 'a copied cookie stops working when its owner logs out', async () => {
  await addUser( 'stolen@example.com' )
  const owner = await signIn( 'stolen@example.com' )
  const other = await signIn( 'stolen@example.com' )
  const thief = browser( owner.cookie )
  assert.equal( ( await thief( '/vars' ) ).status, 200 )
  assert.equal( ( await owner( '/session/logout', {} ) ).status, 200 )
  assert.equal( ( await thief( '/vars' ) ).status, 401 )
  assert.equal( ( await owner( '/user/challenge' ) ).status, 200 )
  assert.equal( ( await other( '/vars' ) ).status, 200 )
} )

test( 'a new password ends every login of that person, and of nobody else', async () => {
  const id = await addUser( 'reset@example.com' )
  await addUser( 'bystander@example.com' )
  const all = [ await signIn( 'reset@example.com' ), await signIn( 'reset@example.com' ) ]
  const bystander = await signIn( 'bystander@example.com' )

  const expires = Math.floor( Date.now() / 1000 ) + 300
  const iv = crypto.randomBytes( 16 )
  const cipher = crypto.createCipheriv( 'aes-256-gcm', Buffer.from( secret, 'hex' ), iv )
  const text = cipher.update( `reset,reset@example.com,${id},${expires}`, 'utf8', 'hex' ) + cipher.final( 'hex' )
  const token = cipher.getAuthTag().toString( 'hex' ) + text
  await sql( 'insert into tokens ( user_id, expiration, token ) values ( ?, ?, ? )', [ id, expires, token ] )
  assert.equal( ( await browser()( '/user/resetchangepw', { password: 'new password', token: token + iv.toString( 'hex' ) } ) ).status, 200 )

  for ( const b of all ) assert.equal( ( await b( '/vars' ) ).status, 401 )
  assert.equal( ( await bystander( '/vars' ) ).status, 200 )
} )

test( 'someone who is no longer allowed is signed out', async () => {
  const id = await addUser( 'gone@example.com' )
  const b = await signIn( 'gone@example.com' )
  await sql( 'update users set allowed = 0 where id = ?', [ id ] )
  assert.equal( ( await b( '/vars' ) ).status, 401 )
} )

test( 'a guest sees no variables and is asked to log in', async () => {
  const b = browser()
  await b( '/session' )
  const { status, json } = await b( '/vars' )
  assert.equal( status, 403 )
  assert.equal( json.session, 'login' )
} )

test( 'registering needs ALTCHA, and then the confirmation email can be sent again', async () => {
  const b = browser()
  await b( '/session' )
  const token = solve( ( await b( '/user/challenge' ) ).json )
  const account = { email: 'new@example.com', password: 'long enough' }
  assert.equal( ( await b( '/user/create', account ) ).status, 403 )
  assert.equal( ( await b( '/user/create', { ...account, token: 'wrong' } ) ).status, 403 )
  assert.equal( ( await b( '/user/resetpassword', { email: account.email } ) ).status, 403 )
  assert.equal( ( await b( '/user/resend', {} ) ).status, 403 )

  assert.equal( ( await b( '/user/create', { ...account, token } ) ).status, 200 )
  assert.equal( ( await b( '/session' ) ).json.data.isLoggedIn, false )
  assert.equal( ( await b( '/vars' ) ).status, 403 )
  assert.equal( ( await b( '/user/resend', {} ) ).status, 200 )
} )

test( 'the right password for an account that is not approved yet does not sign in', async () => {
  await addUser( 'waiting@example.com', { allowed: 0 } )
  const b = browser()
  await b( '/session' )
  assert.match( ( await b( '/session/login', { email: 'waiting@example.com', password: 'password' } ) ).json.error, /not approved/ )
  assert.equal( ( await b( '/vars' ) ).status, 403 )
} )
