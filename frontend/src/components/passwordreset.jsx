import React, { useRef, useEffect, useState } from 'react'
import API from '../lib/api'
import { useNavigate, useParams } from 'react-router-dom'
import useModal from '../lib/modal';
import ReactDOM from 'react-dom';
import { ModalHeader, ModalOverlay, Modal, ModalWrapper, ModalCloseButton, ModalForm, ModalLabel, ModalInput, ModalButton, ModalStatus } from './modals.jsx';


const changePassword = async ( e, navigate, hide, password, confpw, setStatus, token ) => {
  
  e.preventDefault()

  // TODO: Add strength check
  if ( confpw !== password ) {
    setStatus( "Error: passwords do not match" )
    return;
  }

  let resp = await API.user.resetChangePassword( password, token );

  if ( resp.ok ) {
    alert( "Password Change Successful" )
    setStatus( "Changed" );
    hide();
    navigate( '/' );
  }
  else {
    alert( "Password Change Failed" )
    setStatus( `Password change failed: ${resp.error}` )
    hide();
    navigate( '/' );
  }
}




const PasswordResetModal = ({ isShowing, hide, navigate, token }) => {

  const passwordTB = useRef(null)
  const passwordConfirmTB = useRef(null)

  const passwordUpdate = _e => {
    if ( passwordTB.current.value === passwordConfirmTB.current.value ) {
      setPasswordsMatch(true)
    }
    else {
      setPasswordsMatch(false)
    }
  }



  const [ status, setStatus ] = useState('')
  const [ passwordsMatch, setPasswordsMatch ] = useState( false );

  useEffect( () => {
    if ( isShowing === false ) {
      setStatus( '' )
    }
  }, [ isShowing ] )

  const matchText = passwordsMatch ? " - Match" : " - Does not match"

  if ( isShowing ) {
    return ReactDOM.createPortal(
      <React.Fragment>
        <ModalOverlay/>
        <ModalWrapper>
          <Modal>
            <ModalHeader>
              <div className="flex w-full place-content-between">
                <span className="w-[25px]"></span>
                <span className="text-black dark:text-white text-2xl">Change Password</span>
                <span></span>
              </div>
            </ModalHeader>
            <ModalForm>
              <ModalLabel>Password</ModalLabel>
              <ModalInput xref={passwordTB} type="password" onChange={passwordUpdate}/> <br/>
              <ModalLabel>Confirm Password{matchText}</ModalLabel>
              <ModalInput xref={passwordConfirmTB} type="password" onChange={passwordUpdate}/> <br/>
              <ModalButton
                disabled={ !passwordsMatch }
                onClick={(e) => changePassword( e, navigate, hide, passwordTB.current.value,
                  passwordConfirmTB.current.value, setStatus, token )}
                type="submit">Change Password</ModalButton>
              <ModalStatus className="login-status">{ status }</ModalStatus>

            </ModalForm>
          </Modal>
        </ModalWrapper>
      </React.Fragment>, document.body )
  }
  else {
    return null;
  }
}


const PasswordReset = props => {

  const isMounted = useRef(false);
  
  const { token } = useParams();
  const [ status, setStatus ] = useState( "" )


  const navigate = useNavigate();

  const {isShowing: prmIsShowing, toggle: prmToggle}   = useModal();

  useEffect( () => {
    if ( ! prmIsShowing ) {
      prmToggle()
    }
  }, [] )
  
  return (
    <div>
      <PasswordResetModal
        isShowing={prmIsShowing}
        hide={prmToggle}
        navigate={navigate}
        token={token}
      />


    <div className="p-6 flex w-full justify-center">
      <span className="grow"></span>
      <span className="grow-0">{status}</span>
      <span className="grow"></span>
    </div>

    </div>
  )
}


export default PasswordReset;
