import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import express from 'express'

let server
let port

// Low-level helper: sends an HTTP GET and resolves with { status, headers }.
// Callers can pass an explicit hostHeader; pass null to suppress the Host header entirely.
const get = ( path, hostHeader ) => {
  return new Promise( ( resolve, reject ) => {
    const headers = {}
    if ( hostHeader !== null ) {
      headers['host'] = hostHeader
    }

    const req = http.request(
      { hostname: '127.0.0.1', port, path, method: 'GET', headers },
      ( res ) => {
        resolve( { status: res.statusCode, headers: res.headers } )
        res.resume()
      }
    )

    req.on( 'error', reject )
    req.end()
  } )
}

test.before( async () => {
  process.env.HOST_NAME = 'myapp.example.com'

  // Dynamic import so HOST_NAME is set before the module pre-computes configuredHostname.
  const { default: redirectMiddleware } = await import( '../../src/middleware/redirect.js' )

  const app = express()
  app.use( redirectMiddleware( 3003 ) )
  app.get( '/', ( _req, res ) => res.status( 200 ).send( 'OK' ) )

  await new Promise( ( resolve ) => {
    server = app.listen( 0, '127.0.0.1', resolve )
  } )

  port = server.address().port
} )

test.after( async () => {
  if ( server ) {
    await new Promise( ( resolve, reject ) =>
      server.close( ( err ) => ( err ? reject( err ) : resolve() ) )
    )
  }
} )

test( 'redirect: empty Host header returns 400', async () => {
  const resp = await get( '/', '' )
  assert.equal( resp.status, 400 )
} )

test( 'redirect: mismatched Host header returns 400 (prevents host-header injection)', async () => {
  const resp = await get( '/', 'evil.com' )
  assert.equal( resp.status, 400 )
} )

test( 'redirect: host with injected port is still validated against configured hostname', async () => {
  // Attacker sends Host: myapp.example.com.evil.com
  const resp = await get( '/', 'myapp.example.com.evil.com' )
  assert.equal( resp.status, 400 )
} )

test( 'redirect: valid HTTP request produces 301 to HTTPS with correct Location', async () => {
  delete process.env.HTTPS_PORT_EXTERNAL
  const resp = await get( '/some/path', 'myapp.example.com' )
  assert.equal( resp.status, 301 )
  assert.equal( resp.headers['location'], 'https://myapp.example.com:3003/some/path' )
} )

test( 'redirect: HTTPS_PORT_EXTERNAL overrides portHttps in Location', async () => {
  process.env.HTTPS_PORT_EXTERNAL = '8443'
  const resp = await get( '/api', 'myapp.example.com' )
  delete process.env.HTTPS_PORT_EXTERNAL
  assert.equal( resp.status, 301 )
  assert.equal( resp.headers['location'], 'https://myapp.example.com:8443/api' )
} )

test( 'redirect: port 443 omits port from Location header', async () => {
  process.env.HTTPS_PORT_EXTERNAL = '443'
  const resp = await get( '/', 'myapp.example.com' )
  delete process.env.HTTPS_PORT_EXTERNAL
  assert.equal( resp.status, 301 )
  assert.equal( resp.headers['location'], 'https://myapp.example.com/' )
} )

test( 'redirect: Host header with port is stripped before validation', async () => {
  // "myapp.example.com:80" should validate because hostname matches HOST_NAME hostname.
  delete process.env.HTTPS_PORT_EXTERNAL
  const resp = await get( '/', 'myapp.example.com:80' )
  assert.equal( resp.status, 301 )
  assert.match( resp.headers['location'], /^https:\/\/myapp\.example\.com:3003\// )
} )
