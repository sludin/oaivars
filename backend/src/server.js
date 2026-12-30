import 'dotenv/config';
import fs from 'fs';
import http from 'http';
import https from 'https';
import {infoLogger as info} from "./lib/logger.js";

const portHttps  = parseInt( process.env.HTTPS_PORT, 10 ) || 3003;
const tlsDir     = process.env.TLS_DIR;
const key        = process.env.TLS_KEY_NAME;
const fullchain  = process.env.TLS_FULLCHAIN_NAME;

function server(app) {
  // As the first process of a container it would otherwise ignore this.
  process.on( 'SIGTERM', () => process.exit( 0 ) )

  // Without a certificate, a proxy on the same machine takes care of HTTPS.
  if ( !tlsDir ) {
    http.createServer( app ).listen( portHttps, () => info( `Listening for HTTP on port ${portHttps}` ) )
    return
  }

  const tlsOptions = loadTLS( tlsDir, key, fullchain );

  https.createServer( tlsOptions, app ).listen( portHttps, err => {
    if (err) throw err
    info( `Listening for HTTPS on localhost:${portHttps}` )
  });
}

function loadTLS(tlsDir, keyName, fullChain)
{
  let key;
  let chain;

  try
  {
    key = fs.readFileSync(`${tlsDir}/${keyName}`);
  }
  catch (err)
  {
    info(`Could not load key: ${keyName}: ${err}`, 'FATAL');
    process.exit(1);
  }

  try
  {
    chain = fs.readFileSync(`${tlsDir}/${fullChain}`);
  }
  catch (err)
  {
    info(`Could not load chain: ${fullChain}: ${err}`, 'FATAL');
    process.exit(1);
  }

  const options = {
    key:  key,
    cert: chain
  };

  return options;
}



export default server;
