const API_ROOT_PATH = '/api/v1'



const response = ( resp ) => {
  return {
    data: resp.data,
    error: resp.error,
    ok: resp.ok,
    code: resp.response?.status ?? 0,
    response: resp.response
  }
}

const parseJSONSafe = async ( response ) => {
  const contentType = response.headers.get( 'content-type' ) || ''
  if ( !contentType.includes( 'application/json' ) ) {
    return { data: undefined, error: `Unexpected response type: ${contentType || 'unknown'}` }
  }

  try {
    const json = await response.json()
    return { data: json.data, error: json.error, session: json.session }
  }
  catch {
    return { data: undefined, error: 'Invalid JSON response' }
  }
}

class API
{


  constructor( root ) {
    this.root    = root;
  }

  async requestJSON( url, options = {} ) {
    const fullUrl = this.root + url

    try {
      const response = await fetch( fullUrl, { credentials: 'include', redirect: 'manual', ...options } )
      const parsed = await parseJSONSafe( response )

      if ( parsed.data?.redirect != undefined ) {
        window.location.href = parsed.data.redirect
      }

      if ( parsed.session != undefined ) {
        window.dispatchEvent( new CustomEvent( 'needs-session', { detail: parsed.session } ) )
      }

      return { ok: response.ok, data: parsed.data, error: parsed.error, response }
    }
    catch ( error ) {
      return {
        ok: false,
        data: undefined,
        error: `Network error: ${error?.message || 'request failed'}`,
        response: undefined
      }
    }
  }

  async postJSON( url, data, method = 'POST' ) {
    return this.requestJSON( url, {
      method,
      headers: { 'Content-Type' : 'application/json' },
      body: JSON.stringify( data )
    } )
  }

  async getJSON( url ) {
    return this.requestJSON( url, { method: 'GET' } )
  }

  async putJSON( url, data ) {
    return this.postJSON( url, data, 'PUT' )
  }

  async deleteJSON( url ) {
    return this.requestJSON( url, { method: 'DELETE' } )
  }
}

class VarsAPI extends API
{
  async getAll()
    {
      const resp = await this.getJSON( '/vars' )
      return response( resp )
    }

  async get( {id} )
    {
      const resp = await this.getJSON( `/vars/${id}` )
      return response( resp )
    }

}

class UserAPI extends API
{
  async create( email, password, token ) {
    const resp = await this.postJSON( '/user/create', { email, password, token } );
    return response( resp );
  }

  async resendVerificationEmail() {
    const resp = await this.postJSON( '/user/resend', {} );
    return response( resp );
  }
  
  async verifyToken( token ) {
    const resp = await this.getJSON( `/user/verify/${token}` );
    return response( resp );
  }

  async resetPassword( email, token ) {
    const resp = await this.postJSON( `/user/resetpassword`, { email, token } );
    return response( resp );
  }

  async resetChangePassword( password, token ) {
    const resp = await this.postJSON( `/user/resetchangepw`, { password, token } );
    return response( resp );
  }
}

class SessionAPI extends API
{
  async refresh() {
    const resp = await this.getJSON( '/session' );
    return response( resp );
  }

  
  async login( email, password, token ) {
    const resp = await this.postJSON( '/session/login', { email, password, token } );
    return response( resp );
  }

  async logout() {
    const resp = await this.postJSON( '/session/logout', {} );
      return response( resp );
  }

}


/* eslint-disable no-unused-vars */
class Response
/* eslint-enable no-unused-vars */
{
  ok( res, { msg = undefined, data = undefined } = {})
    {
      const response = { result: "OK" };
      if ( msg ) {
        response.msg = msg;
      }

      if ( data ) {
        response.data = data;
      }

      return res.status(200).json( response );
    }

  error( res, msg, code = 400, _extra ) {
    const response = { result: "Error", msg: msg };
    return res.status(code).json( response );
  }

  methodNotAllowed( res ) {
    return this.error( res, "Method Not Allowed", 405 );
  }

  unauthorized( res ) {
    return this.error( res, "Unauthorized", 403 );
  }

}



class APIWrapper
{
  constructor( root )
    {
      this.root    = root;
      this.vars    = new VarsAPI( root );
      this.session = new SessionAPI( root );
      this.user    = new UserAPI( root );
    }
}

export default new APIWrapper( API_ROOT_PATH );

