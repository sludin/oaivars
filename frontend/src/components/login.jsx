import React, { useRef, useContext, useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import API from '../lib/api.js'
import UserContext from '../contexts/usercontext'
import { ModalHeader, ModalOverlay, Modal, ModalWrapper, ModalCloseButton,
  ModalForm, ModalLabel, ModalInput, ModalButton, ModalStatus } from './modals.jsx';




const login = async (e, navigate, hide, email, password, dispatch, setStatus, setReverify ) => {

  e.preventDefault()
  setReverify( 'hidden' )

  let resp = await API.session.login( email, password );

  if ( resp.ok )
  {
    setStatus( "Success" )
    await dispatch( { type: 'UPDATE_USER', user: resp.data  } )
    hide();
    navigate( '/' );
  }
  else
  {
    if ( resp.error === 'Email unverified' ) {
      setStatus( "Unverified" )
      //      setReverify( 'show' )
    }
    else if ( resp.error === 'Account not approved' ) {
      setStatus( "Unauthorized" ) 
    }
    else {
      setStatus( "Failed" )
    }
      //    setStatus( <div><p>Login Failed: {resp.error}</p><p>Forgot Password?</p></div> )
  }
}

const changeStatus = ( e, loginStatus, setLoginStatus ) => {
  e.preventDefault()
  console.log( loginStatus )


    switch ( loginStatus ) {
    case "None":
      setLoginStatus( "Failed" );
      break;
    case "Failed":
      setLoginStatus( "Success" );
      break;
    case "Success":
      setLoginStatus( "Unverified" );
      break;
    case "Unverified":
      setLoginStatus( "Unauthorized" );
      break;
    case "Unauthorized":
      setLoginStatus( "Sent" );
      break;
    case "Sent":
      setLoginStatus( "None" );
      break;
    }
  }

const LoginStatus = ( {loginStatus, setLoginStatus, reverify, setReverify, forgotPassword} ) => {
  // 1 or 2 lines
  // 5 options
  //   - Blank
  //   - Success
  //   - loging failed + reset
  //   - unverified + click to rese
  //   - verification sent
  //       <div><p>Login Failed: {resp.error}</p><p>Forgot Password?</p></div>

  const SingleLine = ({children}) => {
    return <p className="pt-[10px]">{children}</p>
  }

  var content = ""
  
  switch( loginStatus ) {
  case "None":
    content = <SingleLine></SingleLine>
    break
  case "Success":
    content = <SingleLine>Success</SingleLine>
    break
  case "Failed":
    content = (
      <div><p>Login Failed: Error</p>
        <button
          className="p-0 pl-2 h-1 bg-transparent border-0 pointer underline inline text-sm"
          onClick={(e) => forgotPassword()}><span>Forgot Password?</span>
        </button>
      </div>
    )
    break
  case "Unverified":
    content = (
      <div>
          <p>Login Failed: Unverified</p>
          <div className="">
            <span>Click</span>
            <button
              className="p-0 pl-2 h-1 bg-transparent border-0 pointer underline inline text-sm"
              onClick={(e) => sendVerifyEmail(e, setReverify, setLoginStatus)}><span>here</span>
            </button>
          </div>
      </div>
    )
    break
  case "Unauthorized":
    content = <div><p>Your account is still being reviewed</p><p>and has not been authorized yet.</p></div>
    break
  case "Sent":
    content = <SingleLine>Verification Email Sent</SingleLine>
    break
  }

  return (
    <div className="mt-[10px] text-center h-[35px] text-sm">{content}</div>
  )
  
  
}

const ResendVerification = ( {reverify, setReverify} )  => {

  const reverifyStyle = { display: reverify === 'hidden' ? 'none' : 'block' }

  return (
    reverify === 'hidden'
    ? <div className="mt-[10px] mb-[5px] text-center h-[10px] text-sm"> </div>
    : reverify === 'show'
      ? <div className="mt-[10px] mb-[5px] text-center h-[10px] text-sm" style={reverifyStyle}>Click
          <button
            className="p-0 bg-transparent border-0 pointer underline inline text-sm"
            onClick={(e) => sendVerifyEmail(e, setReverify, setStatus)}>here</button>
                                                                            to resend verification email
        </div>
    : <div className="mt-[10px] mb-[5px] text-center h-[10px] text-sm" style={reverifyStyle}>Verification Email Sent</div>
  )
}

const sendVerifyEmail = async (e, setReverify, setStatus) => {
  e.preventDefault()
  await API.user.resendVerificationEmail()
  setReverify( 'sent' )
  setStatus( 'Sent' )
  
}

const LoginModal = ( { isShowing, hide, navigate, createAccount, forgotPassword } ) => {

  const emailTB    = useRef(null);
  const passwordTB = useRef(null);

  

  const passwordUpdate = e => {
    emailUpdate(e)
  }
  const emailUpdate = _e => {
    if ( emailTB.current.value.length > 0 && passwordTB.current.value.length > 0 ) {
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

  const [ loginStatus, setLoginStatus ] = useState( 'None' )
  const [ disabled, setDisabled ] = useState(true)
  // const [ loginStatus, setLoginStatus ] = useState('Or')
  const { _state, dispatch } = useContext(UserContext);
  const [ reverify, setReverify ] = useState( "hidden" )
  const [ emailValid, setEmailValid ] = useState( false );
  
  useEffect( () => {
    if ( isShowing === false ) {
      setLoginStatus( 'None' )
      setDisabled(true)
      setReverify( 'hidden' )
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
                <span className="text-black dark:text-white text-2xl">Log In</span>
                <ModalCloseButton onClick={hide}/>
              </div>
            </ModalHeader>
            <ModalForm>
              <ModalLabel>Email</ModalLabel>
              <ModalInput xref={emailTB} type="text" className={ emailValid ? "text-white" : "text-red-400" } onChange={emailUpdate}/> <br/>
              <ModalLabel>Password</ModalLabel>
              <ModalInput xref={passwordTB} type="password" onChange={passwordUpdate}/><br/>
              <ModalButton
                disabled={disabled} 
                onClick= {
                  (e) => login(e, navigate, hide, emailTB.current.value, passwordTB.current.value, dispatch, setLoginStatus, setReverify )
                }
                type="submit">Log In</ModalButton>
              <LoginStatus loginStatus={loginStatus} setLoginStatus={setLoginStatus} reverify={reverify} setReverify={setReverify} forgotPassword={forgotPassword}/>
              <ModalButton onClick={() => createAccount( hide )}>Create an account</ModalButton>
            </ModalForm>
          </Modal>
        </ModalWrapper>
      </React.Fragment>, document.body )
  }
  else
  {
    return null;
  }
}

export default LoginModal;


/*
<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="#ffffff"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path d="M2 2L22 22" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M6.71277 6.7226C3.66479 8.79527 2 12 2 12C2 12 5.63636 19 12 19C14.0503 19 15.8174 18.2734 17.2711 17.2884M11 5.05822C11.3254 5.02013 11.6588 5 12 5C18.3636 5 22 12 22 12C22 12 21.3082 13.3317 20 14.8335" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M14 14.2362C13.4692 14.7112 12.7684 15.0001 12 15.0001C10.3431 15.0001 9 13.657 9 12.0001C9 11.1764 9.33193 10.4303 9.86932 9.88818" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>

              <ModalButton onClick={(e) => changeStatus( e, loginStatus, setLoginStatus )}>Change Status</ModalButton>
              <ModalStatus>{ loginStatus }</ModalStatus>
              <ResendVerification reverify={reverify} setReverify={setReverify}/>
 */

