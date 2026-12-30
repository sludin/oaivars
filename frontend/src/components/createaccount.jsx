import React, { useRef, useContext, useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import API from '../lib/api.js'
import UserContext from '../contexts/usercontext'
import { ModalHeader, ModalOverlay, Modal, ModalWrapper, ModalCloseButton, ModalForm, ModalLabel, ModalInput, ModalButton, ModalStatus } from './modals.jsx';
//import ReCAPTCHA from 'react-google-recaptcha';
//import useRecaptcha from './recaptcha';
import Altcha from './altcha.jsx';


function checkPasswordStrength(password) {
  let strength = 0;

  // Length check
  if (password.length >= 8) {
    strength++;
  }

  // Lowercase, uppercase, numbers, special chars
  if (password.match(/[a-z]/)) {
    strength++;
  }
  if (password.match(/[A-Z]/)) {
    strength++;
  }
  if (password.match(/[0-9]/)) {
    strength++;
  }
  if (password.match(/[^a-zA-Z0-9]/)) {
    strength++;
  }

  // Strength rating
  switch (strength) {
    case 0:
      return "Very Weak";
    case 1:
    case 2:
      return "Weak";
    case 3:
      return "Medium";
    case 4:
    case 5:
      return "Strong";
  }
}


const createAccount = async ( e, navigate, hide, email, password, confpw, dispatch, setStatus, verifyAccountCreated, token ) => {

  e.preventDefault()

  // TODO: Add strength check
  if ( confpw !== password ) {
    setStatus( "Error: passwords do not match" )
    return;
  }

  let resp = await API.user.create( email, password, token );

  if ( resp.ok ) {
    setStatus( "Account created - Verify Email to Complete" )
    await dispatch( { type: 'UPDATE_USER', user: resp.data.user  } )
    verifyAccountCreated();
  }
  else {
    setStatus( `Account creation Failed: ${resp.error}` )
  }
}


const AccountStatus = () => {
  return (
    <div className="create-account-status"> </div>
  )
}

const CreateAccountModal = ({ isShowing, hide, navigate, verifyAccountCreated }) => {

  const emailTB = useRef(null)
  const passwordTB = useRef(null)
  const passwordConfirmTB = useRef(null)
  const altchaRef = useRef(null)

  const [altchaPayload, setAltchaPayload] = useState( null );


  const passwordUpdate = e => {
    emailUpdate(e)
  }
  const passwordConfUpdate = e => {
    emailUpdate(e)
  }
  const emailUpdate = _e => {

    if ( passwordTB.current.value === passwordConfirmTB.current.value ) {
      setPasswordsMatch(true)
    }
    else {
      setPasswordsMatch(false)
    }

    if ( emailTB.current.value.length > 0
      && passwordTB.current.value.length > 0
      && passwordConfirmTB.current.value.length > 0
    ) {
      setDisabled(false)
    }
    else {
      setDisabled(true)
    }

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

  
  const [ disabled, setDisabled ] = useState(true)
  const [ caStatus, setCAStatus ] = useState('')
  const { state, dispatch } = useContext(UserContext);
  const [ emailValid, setEmailValid ] = useState( false );
  const [ passwordsMatch, setPasswordsMatch ] = useState( false );

  const altchaChange = (e) => {
    setAltchaPayload( e.detail.payload )
    emailUpdate( e )
  }


  useEffect( () => {
    if ( isShowing === false ) {
      setCAStatus( '' )
    }
  }, [ isShowing ] )

  const matchText = passwordsMatch ? " - Match" : " - Do not match"

  if ( isShowing ) {
    return ReactDOM.createPortal(
      <React.Fragment>
        <ModalOverlay/>
        <ModalWrapper>
          <Modal>
            <ModalHeader>
              <div className="flex w-full place-content-between">
                <span className="w-[25px]"></span>
                <span className="text-black dark:text-white text-2xl">Create Account</span>
              </div>
            </ModalHeader>
            <ModalForm>
              <ModalLabel>Email</ModalLabel>
              <ModalInput xref={emailTB} type="text" className={ emailValid ? "text-white" : "text-red-400" } onChange={emailUpdate}/> <br/>
              <ModalLabel>Password</ModalLabel>
              <ModalInput xref={passwordTB} type="password" onChange={passwordUpdate}/> <br/>
              <ModalLabel>Confirm Password{matchText}</ModalLabel>
              <ModalInput xref={passwordConfirmTB} type="password" onChange={passwordConfUpdate}/> <br/>
              <ModalButton
                disabled={disabled || !altchaPayload || !emailValid || !passwordsMatch}
                onClick={(e) => createAccount( e, navigate, hide, emailTB.current.value, passwordTB.current.value,
                  passwordConfirmTB.current.value,
                  dispatch, setCAStatus, verifyAccountCreated, altchaPayload )}
                type="submit">Create</ModalButton>
              <ModalStatus className="login-status">{ caStatus }</ModalStatus>

              <div className="flex flex-row justify-center mt-5">
                <Altcha ref={altchaRef} onStateChange={altchaChange}/>
              </div>

              <AccountStatus />
            </ModalForm>
          </Modal>
        </ModalWrapper>
      </React.Fragment>, document.body )
  }
  else {
    return null;
  }
}

export default CreateAccountModal;
