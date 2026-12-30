import 'dotenv/config'
import crypto from 'crypto'
import { infoLogger as info } from './logger.js'

const createChallenge = () => {
  const hmacKey = process.env.ALTCHA_HMAC_KEY
  
  const maxnumber = 1000000;

  const salt = crypto.randomBytes(16).toString('hex');

  // Generate a random secret number between 0 and maxnumber
  const secretNumber = Math.floor(Math.random() * maxnumber);

  // Compute the SHA-256 hash of the concatenated salt and secret number
  const hash = crypto.createHash('sha256');
  hash.update(salt + secretNumber);
  const challenge = hash.digest('hex');

  // Create a server signature using HMAC-SHA-256
  const hmac = crypto.createHmac('sha256', hmacKey);
  hmac.update(challenge);
  const signature = hmac.digest('hex');

  const obj = {
    algorithm: 'SHA-256',
    challenge,
    maxnumber,
    salt,
    signature,
  }

  return obj;
}

const verifyChallenge = ( token ) => {
  const hmacKey = process.env.ALTCHA_HMAC_KEY

  try {
    const altchaString = Buffer.from( token, 'base64' ).toString( 'utf-8' );
    const altchaObject = JSON.parse(altchaString);


    const alg_ok = altchaObject.algorithm === 'SHA-256'

    const hash = crypto.createHash('sha256')
    hash.update(altchaObject.salt + altchaObject.number)
    const computedChallenge = hash.digest('hex')
    
    const hmac = crypto.createHmac('sha256', hmacKey )
    hmac.update(altchaObject.challenge)
    const computedSignature = hmac.digest('hex')

    const challenge_ok = altchaObject.challenge === computedChallenge
    const signature_ok = altchaObject.signature === computedSignature
    const verified = alg_ok && challenge_ok && signature_ok

    return verified
  }
  catch( error ) {
    info( `Error occurred while verifying altcha token: ${error}`, 'ERROR' )
    return false
  }

}


export { createChallenge, verifyChallenge }
