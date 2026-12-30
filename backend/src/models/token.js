import { user_db as db, exec } from '../lib/db.js'
import { infoLogger as info } from '../lib/logger.js'

const Token = {}


async function cleanupTokens()
{
  const now = Date.now() / 1000;
  const query = async () => db('tokens').delete().where( 'expiration', '<', now )
  const rows = await exec( query )
  return { rows, count: rows.length ?? rows }
}



Token.get = async ( { userid, token } ) => {

  await cleanupTokens()

  const [ lhs, rhs ] = userid !== undefined
                     ? [ 'user_id', userid ]
                     : [ 'token', token ] 
  
  const query = async () => db('tokens').select()
                                        .modify( (queryBuilder) => {
                                          queryBuilder.where( lhs, rhs )
                                        })
  
  const rows = await exec( query )

  return { rows, count: rows.length };
}

Token.create = async( { userid, token, expiration } ) => {
  const query = async () => db('tokens').insert( { user_id: userid, token, expiration } )
  const rows = await exec( query )
  return { rows, count: rows.length };
}

Token.delete = async( { userid } ) => {




  const query = async () => db('tokens').delete()
                                        .where( 'user_id', userid )
  
  const rows = await exec( query )

  return { rows, count: rows.length };
  
}


export default Token
