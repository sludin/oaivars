import crypto from 'crypto'
import sendmail from './mail.js'

const algorithm = 'aes-256-gcm'; 

const reviewEmail = process.env.REVIEW_EMAIL
const emailPattern = /^([a-zA-Z0-9._%+-]+)@(([a-zA-Z0-9.-]+)+\.[a-zA-Z]{2,})$/
if ( !reviewEmail || !emailPattern.test( reviewEmail ) ) {
  throw new Error( 'REVIEW_EMAIL must be set to a valid email address' )
}

//const maxResetTokens = 3;

const createReviewText = ( email ) => {

  const html = `<h2>Oaivars email in need of verification.</h2><p>${email} has registered and needs to be activated</p>`
  const text = `Oaivars email in need of verification.\n\n${email} has registered and needs to be activated\n`

  return [ html, text ];
}


const createReviewingText = () => {

  const html = `<h2>Oaivars email verified</h2><p>Your account request is being reviewed and should be activated in the next day or so. The hamster behind the scenes is quickly spinning the wheel.<p>`
  const text = `Oaivars email verified\n\nYour account request is being reviewed and should be activated in the next day or so. The hamster behind the scenes is quickly spinning the wheel\n`

  return [ html, text ];
}


const createEmailText = ( url ) => {

  const html = `<h2>Oaivars email verification</h2><p>Click <a href="${url}">here</a> to verify your new email address</p><p>If you did not request an email change on the site and this is not a new account please double check there before confirming<p>`
  const text = `Oaivars email verification\n\nNavigate to ${url} to verify your new email address\nIf you did not request an email change on the site and this is not a new account please double check there before confirming.`

  return [ html, text ];
}

const createResetEmailText = ( url ) => {

  const html = `<h2>Oaivars password reset</h2><p>Click <a href="${url}">here</a> to reset your password</p><p>If you did not request a password reset on the site just ignore this<p>`
  const text = `Oaivars password reset\n\nNavigate to ${url} to reset your password</p><p>If you did not request a password reset on the site just ignore this<p>`

  return [ html, text ];
}


function encrypt( token, ivHex )
{
  const secret = process.env.EMAIL_RESET_SECRET;

  if ( ! secret )
  {
    return "";
  }
  
  const key = Buffer.from( secret, 'hex' );
  const iv = Buffer.from( ivHex, 'hex' );
  
  const cipher = crypto.createCipheriv( algorithm, key, iv );
  let encryptedData = cipher.update( token, 'utf-8', 'hex' );
  encryptedData += cipher.final( 'hex' );
  const tag = cipher.getAuthTag().toString( 'hex' )

  return `${tag}${encryptedData}`;
}

function decrypt( encryptedToken, ivHex )
{
  const secret = process.env.EMAIL_RESET_SECRET;
  if ( ! secret )
  {
    return "";
  }

  const key = Buffer.from( secret, 'hex' );
  const iv = Buffer.from( ivHex, 'hex' );

  if ( encryptedToken.length < 32 ) {
    throw new Error( 'Invalid encrypted token' )
  }

  const tag = Buffer.from( encryptedToken.slice( 0, 32 ), 'hex' )
  const ciphertext = encryptedToken.slice( 32 )

  const decipher = crypto.createDecipheriv( algorithm, key, iv );
  decipher.setAuthTag( tag )
  let token = decipher.update( ciphertext, 'hex', 'utf-8' );
  token += decipher.final( 'utf8' );
  return token;
}

function initVectorHex()
{
  return crypto.randomBytes(16).toString( 'hex' );
}


const validateToken = ( token ) => {

  const iv = token.slice( -32 )
  const encryptedToken = token.slice( 0, -32 )


  try
  {
    const token = decrypt( encryptedToken, iv )
    const parts = token.split( ',' )
    return { userid: parts[1], email: parts[0], expiration: parts[2], token: encryptedToken }
  }
  catch
  {
    return undefined
  }
}

const validateResetToken = ( token ) => {

  const iv = token.slice( -32 )
  const encryptedToken = token.slice( 0, -32 )

  try
  {
    const token = decrypt( encryptedToken, iv )
    const parts = token.split( ',' )
    return { type: parts[0], userid: parts[2], email: parts[1], expiration: parts[3], token: encryptedToken }
  }
  catch
  {
    return undefined
  }
}


const sendVerifyEmail = ( userid, email ) => {
  
  const now = Math.floor(Date.now() / 1000)
  const linkLifetime = 15 * 60
  const linkExpiration = now + linkLifetime
  const plaintoken = email + "," + userid + "," + linkExpiration
  
  const iv = initVectorHex();

  const encryptedToken = encrypt( plaintoken, iv );

  const resetUrl = 'https://' + process.env.HOST_NAME + '/verify/' + encryptedToken + iv;

  const [html, text] = createEmailText( resetUrl );

  sendmail( "Oaivars - Email Verification", html, text, email );

  return { token: encryptedToken, expiration: linkExpiration }
}

const sendReviewingEmail = ( email, { userNotice = true } = {} ) => {

  if ( userNotice ) {
    var [html, text] = createReviewingText();
    sendmail( "Oaivars - Email Verified - Pending review", html, text, email );
  }

  var [html, text] = createReviewText( email );
  sendmail( "Oaivars - Email needs approval", html, text, reviewEmail );

}


const sendPasswordReset = ( userid, email ) => {
  
  const now = Math.floor(Date.now() / 1000)
  const linkLifetime = 15 * 60
  const linkExpiration = now + linkLifetime
  const plaintoken = "reset," + email + "," + userid + "," + linkExpiration
  
  const iv = initVectorHex();

  const encryptedToken = encrypt( plaintoken, iv );

  const resetUrl = 'https://' + process.env.HOST_NAME + '/reset/' + encryptedToken + iv;

  const [html, text] = createResetEmailText( resetUrl );

  sendmail( "Oaivars - Password Reset", html, text, email );

  return { token: encryptedToken, expiration: linkExpiration }
}

export { sendVerifyEmail, sendReviewingEmail, validateToken, sendPasswordReset, validateResetToken }
