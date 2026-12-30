// Makes /data/users.db with made-up people u1 to u16, whose passwords are pw1-first to pw16-first.
import crypto from 'node:crypto'
import { createRequire } from 'node:module'
const { Database } = createRequire( '/app/' )( 'sqlite3' )

const db = new Database( '/data/users.db' )
db.serialize( () => {
  db.run( 'create table tokens ( id integer primary key asc, user_id integer not null, expiration integer not null, token text not null )' )
  db.run( 'create table users ( id integer primary key asc, email text not null, email_verified boolean default false, pwhash text not null, allowed boolean default false )' )
  for ( let i = 1; i <= 16; i++ ) {
    const salt = crypto.randomBytes( 16 ).toString( 'hex' )
    const key = crypto.pbkdf2Sync( `pw${i}-first`, salt, 600000, 64, 'sha256' ).toString( 'hex' )
    db.run( 'insert into users ( email, email_verified, pwhash, allowed ) values ( ?, 1, ?, 1 )', [ `u${i}@example.com`, `${salt}.600000.${key}` ] )
  }
} )
db.close()
