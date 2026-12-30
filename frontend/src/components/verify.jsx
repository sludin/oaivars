import React, { useRef, useEffect, useState } from 'react'
import API from '../lib/api'
import { useNavigate, useParams } from 'react-router-dom'


const Verify = props => {

  const isMounted = useRef(false);
  
  const { token } = useParams();
  const [ status, setStatus ] = useState( "verifying" )

  const navigate = useNavigate();
  
  useEffect( () => {
    if ( ! isMounted.current ) {
      API.user.verifyToken( token ).then( (resp) => {
        if ( resp.ok ) {
          setStatus( "Email Verified - Login to access" )
          navigate( '/verified' )
        }
        else {
          setStatus( `Email Verification Failed: ${resp.error}`)
          navigate( '/verified_failed' )
        }
      }, () => { console.log( "rejected" ); setStatus( "Verification Failed") } )
    }
    isMounted.current = true;
    
  }, [ token, setStatus ] )

  return (
    <div className="p-6 flex w-full justify-center">
      <span className="grow"></span>
      <span className="grow-0">{status}</span>
      <span className="grow"></span>
    </div>
  )
}


export default Verify;
