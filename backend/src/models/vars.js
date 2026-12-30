import { vars_db as db, exec } from '../lib/db.js'
import { infoLogger as info } from '../lib/logger.js'

const Vars = {}

Vars.get = async ( { id } ) => {

  //info( `Vars.get( ${id} )` );
  
  var columns = [ 'id', 'type', 'dataset', 'heading', 'name', 'label' ]
  var oaivar
  var table
  
  var query = async () => db('vars').select( columns ).where( { 'vars.id': id } )
  var rows = await exec( query )

  if ( rows.length > 0 ) {
    oaivar = rows[0];
  }

  if ( oaivar === undefined ) {
    return { count: 0, var: undefined }
  }

  if ( oaivar.type == 1 ) {
    columns = [ 'var_id', 'n', 'min', 'max', 'mean' ];
    table = 'dates';
  }
  else if ( oaivar.type == 2 ) {
    columns = [ 'var_id', 'n', 'min', 'max', 'mean', 'stddev' ];
    table = 'nums';
  }
  else if ( oaivar.type == 3 ) {
    columns = [ 'var_id', 'ord', 'value', 'n', 'percent', 'cumulative_n', 'cumulative_p' ];
    table = 'vals';
  }
  else if ( oaivar.type != 0 ) {
    info( `Unknown type of var record: ${oaivar.type}. id = ${oaivar.id}`, 'ERROR' );
    return { count: 0, var: oaivar }
  }


  
  // Type 0 has no numbers, such as a staff ID.
  if ( table !== undefined ) {
    query = async () => db(table).select( columns ).where( { 'var_id': id } )
    rows = await exec( query )
    if ( rows.length > 0 ) {
      oaivar.data = rows;
    }
  }

  columns = [ 'var_id', 'ord', 'cat', 'subcat' ];
  table = 'categories'
  query = async () => db(table).select( columns ).where( { 'var_id': id } )

  rows = await exec( query )

  
  if ( rows.length > 0 ) {
    oaivar.categories = rows;
  }      
  
  return { count: rows.length, var: oaivar }

  
  //  return { rows, count: rows.length };
}

Vars.getAll = async () => {
  //info( `Vars.getAll()` );

  const columns = [ 'id', 'type', 'dataset', 'heading', 'name', 'label' ]
  const query = async () => db('vars').select( columns )
  const rows = await exec( query )

  return { rows, count: rows.length };
}



export default Vars
