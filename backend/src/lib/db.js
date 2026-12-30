import 'dotenv/config'
import { infoLogger as info } from './logger.js'
import pkg from 'knex';
const { knex } = pkg;


const user_db = await open( { dbpath: process.env.DB_USER_PATH } )
const vars_db = await open( { dbpath: process.env.DB_PATH } )


async function open( { dbpath } )
{
  let client;

  try
  {
    client = knex.knex( {
      client: 'sqlite3',
      connection: {
        filename: dbpath
      },
      useNullAsDefault: true
    })
    info( `DB Opened: ${dbpath}` )

  }
  catch (err)
  {
    info ( `Error opening database: ${err}`, 'FATAL' );
    process.exit(1);
  }

  return client
}


async function exec( query )
{
  try
  {
    const rows = await query()
    return rows;
  }
  catch( error )
  {
    info( `DB Error: ${error}`, 'WARN' )
    throw error
  }
}


export { vars_db, user_db, exec }


