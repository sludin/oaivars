import 'dotenv/config'
import express from 'express';
import Vars from '../models/vars.js'
import Response from '../lib/response.js'
import { infoLogger as info } from '../lib/logger.js'

const router = express.Router();


router.cerberus = {
  name: 'vars',
  routes: {
    '/:id': { rateLimit: { perMinute: 30 }, session: { reqType: [ "user" ] } },
    '/':    { rateLimit: { perMinute: 30 }, session: { reqType: [ "user" ] } }
  }
}



router.get( '/:id', async function (req, res) {

  const id = parseInt( req.params.id, 10 );
  if ( Number.isNaN( id ) || id <= 0 ) {
    return Response.error( res, 'Invalid id', 400 )
  }
  
  try
  {
    const data = await Vars.get( { id } )
    return Response.ok( res, data )
  }
  catch( error )
  {
    info( error, 'ERROR' )
    return Response.error( res, error )
  }

})

router.get( '/', async function ( req, res) {

  try
  {
    const data = await Vars.getAll()
    return Response.ok( res, data )
  }
  catch( error )
  {
    info( error, 'ERROR' )
    return Response.error( res, error )
  }

})


export default router;



