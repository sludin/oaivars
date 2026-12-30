import crypto from 'crypto'
import { user_db as db, exec } from '../lib/db.js'

// A login ends here, not only in the browser: a copied cookie is worth nothing after that.
await exec( () => db.raw( `create table if not exists sessions (
  id text primary key, user_id integer not null, type text not null, expires integer not null )` ) )

const Session = {}

const now = () => Math.floor( Date.now() / 1000 )

// Only a hash is stored, so that nobody can sign in with what's in the database or a backup of it.
const hash = ( id ) => crypto.createHash( 'sha256' ).update( id ).digest( 'hex' )

Session.create = async ( { userid, type, seconds } ) => {
  const id = crypto.randomBytes( 32 ).toString( 'hex' )
  await exec( () => db( 'sessions' ).delete().where( 'expires', '<=', now() ) )
  await exec( () => db( 'sessions' ).insert( { id: hash( id ), user_id: userid, type, expires: now() + seconds } ) )
  return id
}

Session.get = async ( id ) => {
  return exec( () => db( 'sessions' ).first().where( 'id', hash( id ) ).where( 'expires', '>', now() ) )
}

Session.delete = async ( id ) => {
  await exec( () => db( 'sessions' ).delete().where( 'id', hash( id ) ) )
}

Session.deleteAll = async ( { userid } ) => {
  await exec( () => db( 'sessions' ).delete().where( 'user_id', userid ) )
}

export default Session
