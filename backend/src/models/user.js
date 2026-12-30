import { user_db as db, exec } from '../lib/db.js'
import { infoLogger as info } from '../lib/logger.js'

const User = {}

User.get = async ( { userid, email } ) => {

  const [ lhs, rhs ] = userid !== undefined
                     ? [ 'id', userid ]
                     : [ 'email', email ] 
  

  const query = async () => db('users').select()
                                       .modify( (queryBuilder) => {
                                         queryBuilder.where( lhs, rhs )
                                       })
  
  const rows = await exec( query )

  return { rows, count: rows.length };
}

User.create = async( { pwhash, email } ) => {
  const query = async () => db('users').insert( { pwhash, email } )
  const rows = await exec( query )
  return { rows, count: rows.length };
}

User.delete = async( { userid } ) => {
  const query = async () => db('users').delete().where( 'id', userid )
  const rows = await exec( query )
  return { rows, count: rows.length }
}

User.verifyEmail = async ( { userid, status } ) => {

  const query = async () => db('users').update( { email_verified: status } )
                                       .where( 'id', userid )
  
  const rows = await exec( query )

  return { rows, count: rows.length };
}

User.updateAllow = async ( { userid, allowed } ) => {

  const query = async () => db('users').update( { allowed: allowed } )
                                       .where( 'id', userid )
  
  const rows = await exec( query )

  return { rows, count: rows.length };
}

User.updatePwhash = async ( { userid, pwhash } ) => {

  const query = async () => db('users').update( { pwhash: pwhash } )
                                       .where( 'id', userid )
  
  const rows = await exec( query )

  return { rows, count: rows.length };
}


export default User
