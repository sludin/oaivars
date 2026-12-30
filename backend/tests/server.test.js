import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const port = 34903

// Starts the real program without a certificate, as in the container.
const start = async () => {
  const dir = fs.mkdtempSync( path.join( os.tmpdir(), 'oaivars-server-' ) )
  const env = {
    PATH: process.env.PATH, HTTPS_PORT: `${port}`, HOST_NAME: 'oaivars.example', TLS_DIR: '',
    DB_PATH: path.join( dir, 'vars.db' ), DB_USER_PATH: path.join( dir, 'users.db' ),
    SESSION_KEY: 'test', SESSION_COOKIE_NAME: 's', REVIEW_EMAIL: 'review@example.com', USE_AUTH: '1'
  }
  const child = spawn( process.execPath, [ 'src/app.js' ], { env, stdio: 'ignore' } )
  const ended = new Promise( ( resolve ) => child.on( 'exit', ( code, signal ) => resolve( { code, signal } ) ) )
  const url = `http://127.0.0.1:${port}/api/v1/session`
  const headers = { 'X-Forwarded-Proto': 'https' }
  for ( let i = 0; i < 50; i++ ) {
    const response = await fetch( url, { headers } ).catch( () => undefined )
    if ( response ) return { child, ended, response }
    await new Promise( ( resolve ) => setTimeout( resolve, 100 ) )
  }
  child.kill( 'SIGKILL' )
  throw new Error( 'the program does not answer' )
}

test( 'without a certificate it answers over HTTP, for a proxy, and stops when told to', async () => {
  const { child, ended, response } = await start()
  try {
    assert.equal( response.status, 200 )
    assert.equal( ( await response.json() ).data.email, 'guest' )
  }
  finally {
    child.kill( 'SIGTERM' )
  }
  assert.deepEqual( await ended, { code: 0, signal: null } )
} )
