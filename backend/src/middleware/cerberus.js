import 'dotenv/config'
import { infoLogger as info  } from '../lib/logger.js';
import Response from '../lib/response.js'
import { verifyChallenge } from '../lib/altcha.js';



const rateLimiter = {}

const validateGatewayConfig = ( router ) => {
  if ( !router?.cerberus?.routes ) {
    throw new Error( 'Invalid Cerberus router configuration: missing routes' )
  }

  for ( const [ path, config ] of Object.entries( router.cerberus.routes ) ) {
    if ( config.session !== undefined && !Array.isArray( config.session.reqType ) ) {
      throw new Error( `Invalid Cerberus config for ${path}: session.reqType must be an array` )
    }

    if ( config.captcha !== undefined ) {
      if ( typeof config.captcha.required !== 'boolean' ) {
        throw new Error( `Invalid Cerberus config for ${path}: captcha.required must be boolean` )
      }
      if ( typeof config.captcha.body !== 'string' || config.captcha.body.length === 0 ) {
        throw new Error( `Invalid Cerberus config for ${path}: captcha.body must be a non-empty string` )
      }
    }
  }
}

export default (router) => {

  validateGatewayConfig( router )

  router.stack.forEach((layer) => {
    if (layer.route) {
      layer.route.stack.forEach( stack => {
        const wrapfn = stack.handle;
        stack.handle = ( req, res, next ) => {
          return handleGateway( router, layer, wrapfn, req, res, next )
        }
      })
    }
  })

  return ( _req, _res, next ) => {
    next()
  };
}


const handleGateway = ( router, layer, wrapfn, req, res, next ) => {

  
  if ( router.cerberus ) {
    info( `Applying Cerberus configuration to: ${req.originalUrl}`, 'INFO' )

    const name = router.cerberus.name;
    const config = router.cerberus.routes[layer.route.path];

    if ( config.rateLimit !== undefined ) {
      const ret = handleRateLimitCheck( router, layer, config.rateLimit, req, res, next )
      if ( ret !== undefined ) {
        return ret
      }
    }
    
    
    // Session check
    if ( config.session !== undefined && process.env.USE_AUTH == 1 ) {

      const ret = handleSessionCheck( router, layer, config.session, req, res, next )
      if ( ret !== undefined ) {
        return ret
      }

    }


    
    if ( config.captcha !== undefined ) {
      const ret = handleCaptchaCheck( router, layer, config.captcha, req, res, next )
      if ( ret !== undefined ) {
        return ret
      }
    }



  }
  else {
    info( `No Cerberus configuration for for endpoint: ${req.originalUrl}`, 'WARN' )
  }

  return wrapfn( req, res, next );
}


const handleSessionCheck = ( _router, _layer, config, req, res, _next ) => {

  const { problem, type } = req.session
  if ( problem && !config.withoutCookie ) {
    info( `No session for ${req.originalUrl} (${problem})`, 'WARN' )
    return Response.needsSession( res, problem === 'expired' ? 'expired' : 'none' )
  }

  if ( ! config.reqType.includes( req.session.type ) ) {
    info( `Unauthorized API access to ${req.originalUrl} (${req.session.type}/${req.session.email})`, 'ERROR' )
    return type === 'guest' && config.reqType.includes( 'user' )
      ? Response.needsSession( res, 'login' )
      : Response.unauthorized( res );
  }
  else {
    info( `Authorized access to ${req.originalUrl} for user ${req.session.type}/${req.session.email}`, 'INFO' )
  }
  
}

const handleCaptchaCheck = ( _router, _layer, config, req, res, _next ) => {

  const token = req.body[config.body]

  if ( token == null ) {
    if ( config.required ) {
      info( `No captcha token sent when required: ${req.originalUrl} (${req.session.type}/${req.session.email})`, 'ERROR' )
      return Response.unauthorized( res )
    }

    return
  }

  const verified = verifyChallenge( token )
  if ( ! verified ) {
    info( `Captcha token verification failed: ${req.originalUrl} (${req.session.type}/${req.session.email})`, 'ERROR' )
    return Response.unauthorized( res )
  }

  info( `Captcha check passed: ${req.originalUrl} for user ${req.session.type}/${req.session.email}`, 'INFO' )

}


const handleRateLimitCheck = ( router, layer, config, req, res, _next ) => {


  const key = req.clientip || req.ip
  const path = layer.path
  const name = router.cerberus.name + path
  const currentTime = Date.now()
  const currentDate = new Date();
  const minute = currentDate.getMinutes()

  const limitPerMinute = config.perMinute;




  if ( ! (name in rateLimiter) ) {
    rateLimiter[name] = {}
  }



  const limiter = rateLimiter[name]





  if ( ! (key in limiter) ) {
    limiter[key] = []
  }

  if ( limiter[key][minute] === undefined ) {
    limiter[key][minute] = [ 0, 0 ]
  }

  const bucket = limiter[key][minute];

  // current time in ms
  // bucket 0 has the time the bucket was created
  // if the bucket is at least two minutes old reset it
  if ( currentTime - bucket[0] > 2 * 60 * 1000 ) {
    bucket[0] = currentTime;
    bucket[1] = 0;
  }



  bucket[1]++;


  if ( bucket[1] > limitPerMinute ) {
  info( `rate limit exceeded: minute = ${minute}, bucket[0] = ${bucket[0]}, bucket[1] = ${bucket[1]}, ip = ${key} for user ${req.session.type}/${req.session.email}`, 'WARN' )
    return Response.error( res, "Rate limit exceeded" );
  }
  else {
  info( `Applying rate limit: minute = ${minute}, bucket[0] = ${bucket[0]}, bucket[1] = ${bucket[1]}, ip = ${key} for user ${req.session.type}/${req.session.email}`, 'INFO' )
  }


}


