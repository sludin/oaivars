import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs/promises'
import crypto from 'node:crypto'
import express from 'express'
import { open as sqliteOpen } from 'sqlite'
import sqlite3 from 'sqlite3'

let tmpDir
let userDbPath
let varsDbPath
let db
let server
let baseUrl
let userDbClient
let varsDbClient
let Token

const postJson = async ( url, body ) => {
  const response = await fetch( url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify( body )
  } )

  const json = await response.json()
  return { response, json }
}

const hashPassword = ( password, iterations ) => {
  const salt = crypto.randomBytes( 16 ).toString( 'hex' )
  const key = crypto.pbkdf2Sync( password, salt, iterations, 64, 'sha256' ).toString( 'hex' )
  return `${salt}.${iterations}.${key}`
}

const createResetToken = ( { userid, email, expiration, secretHex } ) => {
  const iv = crypto.randomBytes( 16 )
  const key = Buffer.from( secretHex, 'hex' )
  const plaintext = `reset,${email},${userid},${expiration}`

  const cipher = crypto.createCipheriv( 'aes-256-gcm', key, iv )
  let encrypted = cipher.update( plaintext, 'utf8', 'hex' )
  encrypted += cipher.final( 'hex' )
  const tag = cipher.getAuthTag().toString( 'hex' )

  const storedToken = `${tag}${encrypted}`
  const fullToken = `${storedToken}${iv.toString( 'hex' )}`

  return { storedToken, fullToken }
}

test.before( async () => {
  tmpDir = await fs.mkdtemp( path.join( os.tmpdir(), 'oaivars4-critical-' ) )
  userDbPath = path.join( tmpDir, 'users.db' )
  varsDbPath = path.join( tmpDir, 'vars.db' )

  process.env.DB_USER_PATH = userDbPath
  process.env.DB_PATH = varsDbPath
  process.env.SESSION_COOKIE_NAME = 'OAIVARS_SESSION'
  process.env.SESSION_KEY = 'test-session-key-for-tests'
  process.env.EMAIL_RESET_SECRET = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
  process.env.REVIEW_EMAIL = 'reviewer@example.com'
  process.env.COOKIE_SECURE = '1'
  process.env.PBKDF2_ITERATIONS = '1000'
  process.env.USE_AUTH = '0'

  db = await sqliteOpen( {
    filename: userDbPath,
    driver: sqlite3.Database
  } )

  await db.exec( `
    CREATE TABLE users (
      id integer primary key asc,
      email text not null,
      email_verified boolean default false,
      pwhash text not null,
      allowed boolean default false
    );

    CREATE TABLE tokens (
      id integer primary key asc,
      user_id integer not null,
      expiration integer not null,
      token text not null
    );
  ` )

  const varsDb = await sqliteOpen( {
    filename: varsDbPath,
    driver: sqlite3.Database
  } )
  await varsDb.exec( 'CREATE TABLE vars ( id integer primary key asc, type integer, dataset text, heading text, name text, label text );' )
  await varsDb.close()

  const dbModule = await import( '../../src/lib/db.js' )
  userDbClient = dbModule.user_db
  varsDbClient = dbModule.vars_db

  const sessionRoutes = ( await import( '../../src/routes/sessionRoutes.js' ) ).default
  const userRoutes = ( await import( '../../src/routes/userRoutes.js' ) ).default
  const varRoutes = ( await import( '../../src/routes/varRoutes.js' ) ).default
  Token = ( await import( '../../src/models/token.js' ) ).default

  const app = express()
  app.use( express.json() )
  app.use( '/api/v1/session', sessionRoutes )

  // Session-injection middleware for tests that need a pre-authenticated req.session
  // without a full cerberus+cookie stack.  Only active when the test sends the header.
  app.use( '/api/v1/user', ( req, _res, next ) => {
    const raw = req.headers['x-test-session']
    if ( raw ) {
      try { req.session = JSON.parse( Buffer.from( raw, 'base64' ).toString( 'utf8' ) ) } catch { /* ignore */ }
    }
    next()
  } )

  app.use( '/api/v1/user', userRoutes )
  app.use( '/api/v1/vars', varRoutes )

  await new Promise( ( resolve ) => {
    server = app.listen( 0, '127.0.0.1', resolve )
  } )

  const address = server.address()
  baseUrl = `http://127.0.0.1:${address.port}`
} )

test.after( async () => {
  if ( server ) {
    await new Promise( ( resolve, reject ) => server.close( ( err ) => err ? reject( err ) : resolve() ) )
  }

  if ( db ) {
    await db.close()
  }

  if ( userDbClient ) {
    await userDbClient.destroy()
  }

  if ( varsDbClient ) {
    await varsDbClient.destroy()
  }

  if ( tmpDir ) {
    await fs.rm( tmpDir, { recursive: true, force: true } )
  }
} )

test( 'login path resists SQL injection and sets hardened cookie attributes', async () => {
  const iterations = parseInt( process.env.PBKDF2_ITERATIONS, 10 )
  const pwhash = hashPassword( 'CorrectHorseBatteryStaple', iterations )

  await db.run(
    'INSERT INTO users (email, email_verified, pwhash, allowed) VALUES (?, ?, ?, ?)',
    [ 'alice@example.com', 1, pwhash, 1 ]
  )

  const validLogin = await postJson( `${baseUrl}/api/v1/session/login`, {
    email: 'alice@example.com',
    password: 'CorrectHorseBatteryStaple'
  } )

  assert.equal( validLogin.response.status, 200 )

  const setCookie = validLogin.response.headers.get( 'set-cookie' )
  assert.ok( setCookie )
  assert.match( setCookie, /HttpOnly/i )
  assert.match( setCookie, /Secure/i )
  assert.match( setCookie, /SameSite=Strict/i )

  const injectedLogin = await postJson( `${baseUrl}/api/v1/session/login`, {
    email: '" OR 1=1 --',
    password: 'anything'
  } )

  assert.equal( injectedLogin.response.status, 403 )
  assert.match( injectedLogin.json.error, /Unknown user|bad password/i )
} )

test( 'login succeeds without preexisting session cookie', async () => {
  const iterations = parseInt( process.env.PBKDF2_ITERATIONS, 10 )
  const pwhash = hashPassword( 'CookielessLogin1!', iterations )

  await db.run(
    'INSERT INTO users (email, email_verified, pwhash, allowed) VALUES (?, ?, ?, ?)',
    [ 'cookieless@example.com', 1, pwhash, 1 ]
  )

  const validLogin = await postJson( `${baseUrl}/api/v1/session/login`, {
    email: 'cookieless@example.com',
    password: 'CookielessLogin1!'
  } )

  assert.equal( validLogin.response.status, 200 )
  assert.equal( validLogin.json.data?.isLoggedIn, true )
} )

test( 'login accepts legacy two-part hashes with historical iteration counts', async () => {
  const password = 'LegacyPassword1!'
  const legacyIterations = 310000
  const salt = crypto.randomBytes( 16 ).toString( 'hex' )
  const key = crypto.pbkdf2Sync( password, salt, legacyIterations, 64, 'sha256' ).toString( 'hex' )
  const pwhash = `${salt}.${key}`

  await db.run(
    'INSERT INTO users (email, email_verified, pwhash, allowed) VALUES (?, ?, ?, ?)',
    [ 'legacy-two-part@example.com', 1, pwhash, 1 ]
  )

  const validLogin = await postJson( `${baseUrl}/api/v1/session/login`, {
    email: 'legacy-two-part@example.com',
    password
  } )

  assert.equal( validLogin.response.status, 200 )
  assert.equal( validLogin.json.data?.isLoggedIn, true )

  const migrated = await db.get( 'SELECT pwhash FROM users WHERE email = ?', [ 'legacy-two-part@example.com' ] )
  assert.ok( migrated?.pwhash )
  assert.equal( migrated.pwhash.split( '.' ).length, 3, 'Expected legacy hash to be upgraded to salt.iter.key format' )
} )

test( 'create user rejects invalid email input', async () => {
  const createResp = await postJson( `${baseUrl}/api/v1/user/create`, {
    email: 'bad-email',
    password: 'ValidPass123!'
  } )

  assert.equal( createResp.response.status, 400 )
  assert.match( createResp.json.error, /invalid email/i )
} )

test( 'vars endpoint handles bad and missing ids without crashing', async () => {
  const badIdResp = await fetch( `${baseUrl}/api/v1/vars/not-an-id` )
  const badIdJson = await badIdResp.json()

  assert.equal( badIdResp.status, 400 )
  assert.match( badIdJson.error, /invalid id/i )

  const missingResp = await fetch( `${baseUrl}/api/v1/vars/999999` )
  const missingJson = await missingResp.json()

  assert.equal( missingResp.status, 200 )
  assert.equal( missingJson.data.count, 0 )
  assert.equal( missingJson.data.var, undefined )
} )

test( 'password reset change enforces token DB validation, single use, and expiration', async () => {
  const iterations = parseInt( process.env.PBKDF2_ITERATIONS, 10 )
  const oldHash = hashPassword( 'OldPassword1!', iterations )

  const created = await db.run(
    'INSERT INTO users (email, email_verified, pwhash, allowed) VALUES (?, ?, ?, ?)',
    [ 'reset@example.com', 1, oldHash, 1 ]
  )

  const userid = created.lastID
  const now = Math.floor( Date.now() / 1000 )

  const valid = createResetToken( {
    userid,
    email: 'reset@example.com',
    expiration: now + 300,
    secretHex: process.env.EMAIL_RESET_SECRET
  } )

  await db.run(
    'INSERT INTO tokens (user_id, expiration, token) VALUES (?, ?, ?)',
    [ userid, now + 300, valid.storedToken ]
  )

  const firstUse = await postJson( `${baseUrl}/api/v1/user/resetchangepw`, {
    password: 'NewPassword1!',
    token: valid.fullToken
  } )

  assert.equal( firstUse.response.status, 200 )

  const secondUse = await postJson( `${baseUrl}/api/v1/user/resetchangepw`, {
    password: 'AnotherPassword1!',
    token: valid.fullToken
  } )

  assert.equal( secondUse.response.status, 400 )
  assert.match( secondUse.json.error, /invalid token/i )

  const expired = createResetToken( {
    userid,
    email: 'reset@example.com',
    expiration: now - 10,
    secretHex: process.env.EMAIL_RESET_SECRET
  } )

  await db.run(
    'INSERT INTO tokens (user_id, expiration, token) VALUES (?, ?, ?)',
    [ userid, now - 10, expired.storedToken ]
  )

  const expiredUse = await postJson( `${baseUrl}/api/v1/user/resetchangepw`, {
    password: 'NeverApplied1!',
    token: expired.fullToken
  } )

  assert.equal( expiredUse.response.status, 400 )
  assert.match( expiredUse.json.error, /token expired/i )
} )

test( 'token cleanup ordering: Token.get purges expired rows before returning count', async () => {
  const created = await db.run(
    'INSERT INTO users (email, email_verified, pwhash, allowed) VALUES (?, ?, ?, ?)',
    [ 'tokencleanup@example.com', 0, 'placeholder', 0 ]
  )
  const uid = created.lastID
  const now = Math.floor( Date.now() / 1000 )

  // Insert 3 expired tokens and 1 valid token for this user
  const expiredRows = [
    [ uid, now - 100, 'expiredtoken1' ],
    [ uid, now - 200, 'expiredtoken2' ],
    [ uid, now - 300, 'expiredtoken3' ],
  ]
  for ( const [ u, exp, tok ] of expiredRows ) {
    await db.run( 'INSERT INTO tokens (user_id, expiration, token) VALUES (?, ?, ?)', [ u, exp, tok ] )
  }

  const validExpiration = now + 600
  await db.run( 'INSERT INTO tokens (user_id, expiration, token) VALUES (?, ?, ?)', [ uid, validExpiration, 'validtoken1' ] )

  // Token.get must run cleanup before querying, so only the valid token is returned
  const result = await Token.get( { userid: uid } )
  assert.equal( result.count, 1 )
  assert.equal( result.rows[0].token, 'validtoken1' )

  // Verify expired tokens were physically removed from DB
  const remaining = await db.all( 'SELECT * FROM tokens WHERE user_id = ?', [ uid ] )
  assert.equal( remaining.length, 1 )
  assert.equal( remaining[0].token, 'validtoken1' )
} )

test( 'resend: blocks when token cap reached, allows when only expired tokens remain', async () => {
  const created = await db.run(
    'INSERT INTO users (email, email_verified, pwhash, allowed) VALUES (?, ?, ?, ?)',
    [ 'resendcap@example.com', 0, 'placeholder', 0 ]
  )
  const uid = created.lastID
  const now = Math.floor( Date.now() / 1000 )
  const maxTokens = 2

  // Fill up to token cap with valid (unexpired) tokens
  for ( let i = 0; i < maxTokens; i++ ) {
    await db.run(
      'INSERT INTO tokens (user_id, expiration, token) VALUES (?, ?, ?)',
      [ uid, now + 600, `cap_valid_${i}` ]
    )
  }

  const session = Buffer.from( JSON.stringify( {
    id: uid,
    email: 'resendcap@example.com',
    isLoggedIn: false,
    type: 'unverified'
  } ) ).toString( 'base64' )

  const capResp = await fetch( `${baseUrl}/api/v1/user/resend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-test-session': session }
  } )
  const capJson = await capResp.json()

  assert.equal( capResp.status, 400 )
  assert.match( capJson.error, /too many outstanding tokens/i )

  // Replace valid tokens with expired ones — cleanup should clear them on next Token.get
  await db.run( 'DELETE FROM tokens WHERE user_id = ?', [ uid ] )
  for ( let i = 0; i < maxTokens; i++ ) {
    await db.run(
      'INSERT INTO tokens (user_id, expiration, token) VALUES (?, ?, ?)',
      [ uid, now - 10, `cap_expired_${i}` ]
    )
  }

  const afterCleanupResp = await fetch( `${baseUrl}/api/v1/user/resend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-test-session': session }
  } )
  const afterCleanupJson = await afterCleanupResp.json()

  // Resend should succeed: expired tokens are cleaned up before the cap check
  assert.equal( afterCleanupResp.status, 200, `Expected 200 but got: ${JSON.stringify( afterCleanupJson )}` )

  // The new token must be persisted (await Token.create fix from H4)
  const tokens = await db.all( 'SELECT * FROM tokens WHERE user_id = ?', [ uid ] )
  assert.equal( tokens.length, 1, 'Token.create should have persisted exactly one new token' )
} )
