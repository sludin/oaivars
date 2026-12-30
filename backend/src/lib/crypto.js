const crypto = require('crypto')

const algorithm = "aes-256-cbc"; 

function encrypt( token, ivHex )
{
  const secret = process.env.RESET_SECRET;

  if ( ! secret )
  {
    return "";
  }

  
  
  const key = Buffer.from( secret, 'hex' );
  const iv = Buffer.from( ivHex, 'hex' );
  
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encryptedData = cipher.update(token, "utf-8", "hex");
  encryptedData += cipher.final("hex");

  return encryptedData;
}

function decrypt( encryptedToken, ivHex )
{
  const secret = process.env.RESET_SECRET;
  if ( ! secret )
  {
    return "";
  }

  const key = Buffer.from( secret, 'hex' );
  const iv = Buffer.from( ivHex, 'hex' );

  const decipher = crypto.createDecipheriv( algorithm, key, iv );
  let token = decipher.update(encryptedToken, "hex", "utf-8");
  token += decipher.final("utf8");
  return token;
}

function initVectorHex()
{
  return crypto.randomBytes(16).toString( 'hex' );
}


export { encrypt, decrypt, initVectorHex }


