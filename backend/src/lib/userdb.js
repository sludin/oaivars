import { infoLogger as info } from './logger.js'

// Legacy raw SQL helper has been quarantined to prevent accidental insecure usage.
async function open( _params )
{
  info( 'Attempted to use deprecated lib/userdb.js', 'ERROR' )
  throw new Error( 'lib/userdb.js is deprecated and disabled; use models/user.js and models/token.js' )
}

export { open }


