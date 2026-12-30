import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import express from 'express'
import sqlite3 from 'sqlite3'

let server, dbs

test.before( async () => {
  const dir = fs.mkdtempSync( path.join( os.tmpdir(), 'oaivars-vars-' ) )
  process.env.DB_PATH = path.join( dir, 'vars.db' )
  process.env.DB_USER_PATH = path.join( dir, 'users.db' )
  const db = new sqlite3.Database( process.env.DB_PATH )
  await new Promise( ( resolve, reject ) => db.exec( `
    create table vars ( id integer primary key, type integer, dataset text, heading text, name text, label text );
    create table nums ( var_id integer primary key, n integer, min real, max real, mean real, stddev real );
    create table categories ( var_id integer, ord integer, cat text, subcat text );
    insert into vars values ( 0, 2, 'd', 'h', 'FIRST', 'l' ), ( 1, 0, 'd', 'h', 'STAFFID', 'l' );
    insert into nums values ( 0, 4775, 0.24, 2.17, 1.32, 0.22 );
    insert into categories values ( 0, 0, 'Performance measures', '20-m walk' ), ( 1, 0, 'Administrative', 'Staff' );`,
    ( error ) => error ? reject( error ) : db.close( resolve ) ) )
  dbs = await import( '../src/lib/db.js' )
  const routes = ( await import( '../src/routes/varRoutes.js' ) ).default
  await new Promise( ( resolve ) => { server = express().use( '/vars', routes ).listen( 0, '127.0.0.1', resolve ) } )
} )
test.after( async () => { server.close(); await dbs.user_db.destroy(); await dbs.vars_db.destroy() } )

const get = async ( id ) => {
  const response = await fetch( `http://127.0.0.1:${server.address().port}/vars/${id}` )
  return { status: response.status, ...( await response.json() ) }
}

test( 'the first variable has number 0', async () => {
  const { status, data } = await get( 0 )
  assert.equal( status, 200 )
  assert.equal( data.var.name, 'FIRST' )
  assert.equal( data.var.data[0].n, 4775 )
  assert.equal( ( await get( -1 ) ).status, 400 )
} )

test( 'a variable without numbers still has its categories', async () => {
  const { data } = await get( 1 )
  assert.equal( data.var.name, 'STAFFID' )
  assert.equal( data.var.data, undefined )
  assert.equal( data.var.categories[0].subcat, 'Staff' )
} )
