

// Extract just the hostname portion from a host string that may include a port (e.g. "example.com:8080" → "example.com").
const stripPort = ( hostWithPort ) => {
  const i = hostWithPort.indexOf( ':' );
  return i === -1 ? hostWithPort : hostWithPort.slice( 0, i );
}

export default ( portHttps ) => {

  // Pre-compute the allowed hostname once so we fail fast on misconfiguration.
  const configuredHostname = stripPort( process.env.HOST_NAME || '' );

  return ( req, res, next ) => {

    if ( ! req.secure )
    {
      const rawHost = req.headers['host'];

      if ( !rawHost )
      {
        res.writeHead(400).end();
        return;
      }

      // Validate against the configured hostname to prevent host-header injection.
      // An attacker could set Host: evil.com to produce a redirect to https://evil.com/.
      const incomingHostname = stripPort( rawHost );
      if ( !configuredHostname || incomingHostname !== configuredHostname )
      {
        res.writeHead(400).end();
        return;
      }

      const externalPort = process.env.HTTPS_PORT_EXTERNAL ? process.env.HTTPS_PORT_EXTERNAL : portHttps;
      const redirectHost = externalPort != 443 ? `${configuredHostname}:${externalPort}` : configuredHostname;

      res.writeHead(301, {
        "Location": `https://${redirectHost}${req.url}`
      }).end();
      return;
    }
    next();

  }
}

