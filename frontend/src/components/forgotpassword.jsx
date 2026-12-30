import React, { useRef, useContext, useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import API from '../lib/api.js'
import UserContext from '../contexts/usercontext'
import { ModalHeader, ModalOverlay, Modal, ModalWrapper, ModalCloseButton, ModalForm, ModalLabel, ModalInput, ModalButton, ModalStatus } from './modals.jsx';
//import ReCAPTCHA from 'react-google-recaptcha';
//import useRecaptcha from './recaptcha';
import Altcha from './altcha.jsx';


const sendPasswordResetRequest = async ( e, navigate, hide, email, setStatus, token ) => {

  e.preventDefault()

  let resp = await API.user.resetPassword( email, token );

  if ( resp.ok ) {
    alert( "Password reset email sent" )
    setStatus( "Password Reset email Sent" )
    hide()
    navigate( '/' );
    //await dispatch( { type: 'UPDATE_USER', user: resp.data.user  } )
    //verifyAccountCreated();
  }
  else { 
    alert( "Password reset email failed" )
    setStatus( `Password reset request failed: ${resp.error}` )
    hide()
    navigate( '/' );
  }
}


const ForgotPasswordModal = ({ isShowing, hide, navigate }) => {
  const emailTB = useRef(null)
  const altchaRef = useRef(null)

  const ForgotPasswordStatus = () => {
    return (
      <div className="create-account-status"> </div>
    )
  }

  const [altchaPayload, setAltchaPayload] = useState( null );

  const emailUpdate = _e => {

    if ( emailTB.current.value.length ) {
      const email = emailTB.current.value
      const emailPattern = /^([a-zA-Z0-9._%+-]+)@(([a-zA-Z0-9.-]+)+\.[a-zA-Z]{2,})$/;
      const ret = email.match( emailPattern );

      if ( ret != null ) {
        setEmailValid( true );
      }
      else {
        setEmailValid( false );
      }

    }

  }

  const [ caStatus, setCAStatus ] = useState('')
  const [ emailValid, setEmailValid ] = useState( false );
  const altchaChange = (e) => {
    setAltchaPayload( e.detail.payload )
    emailUpdate( e )
  }


  useEffect( () => {
    if ( isShowing === false ) {
      setCAStatus( '' )
    }
  }, [ isShowing ] )

  
  if ( isShowing ) {
    return ReactDOM.createPortal(
      <React.Fragment>
        <ModalOverlay/>
        <ModalWrapper>
          <Modal>
            <ModalHeader>
              <div className="flex w-full place-content-between">
                <span className="w-[25px]"></span>
                <span className="text-black dark:text-white text-2xl">Password Reset</span>
                <ModalCloseButton onClick={hide}/>
              </div>
            </ModalHeader>
            <ModalForm>
              <ModalLabel>Email</ModalLabel>
              <ModalInput xref={emailTB} type="text" className={ emailValid ? "text-white" : "text-red-400" } onChange={emailUpdate}/> <br/>
              <ModalButton
                disabled={!emailValid || !altchaPayload}
                onClick={(e) => sendPasswordResetRequest( e, navigate, hide, emailTB.current.value, setCAStatus, altchaPayload )  }
                type="submit">Reset</ModalButton>
              
              <ModalStatus className="login-status">{ caStatus }</ModalStatus>

              <div className="flex flex-row justify-center mt-5">
                <Altcha ref={altchaRef} onStateChange={altchaChange}/>
              </div>

              <ForgotPasswordStatus />
            </ModalForm>
          </Modal>
        </ModalWrapper>
      </React.Fragment>, document.body )
  }
  else {
    return null;
  }
}

export default ForgotPasswordModal;
