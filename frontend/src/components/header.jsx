import { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'
import API from '../lib/api';
import ShuttleControl from './shuttlecontrol'
import useSession from '../lib/session'

import useModal from '../lib/modal';

import UserContext from '../contexts/usercontext'
import SearchContext from '../contexts/searchcontext'

import AccountCreatedModal from './accountcreated'
import CreateAccountModal from './createaccount'
import ForgotPasswordModal from './forgotpassword'

import LoginModal from "./login";

const Header = ({ className = '' }) => {

  const search = useContext(SearchContext)
  const user   = useContext(UserContext)
  
  const logout = () => {
    API.session.logout()
      .then( (resp) => {
        if ( resp.ok ) {
          search.dispatch( { tyoe: 'UPDATE_VARS', value: [] } );
          user.dispatch( { type: 'UPDATE_USER', user: { isLoggedIn: false, notice: undefined } } )
        }
        else {
          search.dispatch( { tyoe: 'UPDATE_VARS', value: [] } );
          user.dispatch( { type: 'UPDATE_USER', user: { isLoggedIn: false, notice: undefined } } )
          console.log( "Logout failed" )
        }
      })
  }

  const changeResultLimit = (e) => {
    const limit = parseInt(e.target.value);
    search.dispatch( { type: 'UPDATE_LIMIT', value: limit } )
  }
    
  const changeSearch = (e) => {
    search.dispatch( { type: 'UPDATE_TERM', value: e.target.value } );
  }

  const setOffset = ( offset ) => {
    search.dispatch( { type: 'UPDATE_OFFSET', value: offset } );
  }
  
  const session = useSession();
  
  const {isShowing: loginIsShowing,    toggle: loginToggle, close: loginClose} = useModal();
  const {isShowing: caIsShowing,       toggle: caToggle, close: caClose}    = useModal();
  const {isShowing: acIsShowing,       toggle: acToggle}    = useModal();
  const {isShowing: forgotPWIsShowing, toggle: fpwToggle, close: fpwClose}   = useModal();

  let navigate = useNavigate();

  // The program doesn't know this visitor, or not anymore. Links from emails work without a session.
  useEffect( () => {
    const toIndex = ( { detail } ) => {
      const notice = detail === 'expired' ? 'Your session has expired. Please log in again.' : 'Please log in to continue.'
      user.dispatch( { type: 'UPDATE_USER', user: { isLoggedIn: false, notice } } )
      if ( /^\/(verify|reset)\//.test( window.location.pathname ) ) return
      loginClose()
      caClose()
      fpwClose()
      navigate( '/' )
    }
    window.addEventListener( 'needs-session', toIndex )
    return () => window.removeEventListener( 'needs-session', toIndex )
  } )
  
  const createAccount = () => {
    loginToggle();
    caToggle();
  }

  const verifyAccountCreated = () => {
    caToggle();
    acToggle();
  }

  const forgotPassword = () => {
    loginToggle();
    fpwToggle();
  }

  const top = search.state.offset + search.state.limit > search.state.count ? search.state.count : search.state.offset + search.state.limit

  return (
    <header className={`w-full bg-slate-500 dark:bg-slate-800 text-white p-4 fixed top-0 left-0 z-50 ${className}`}>
      <AccountCreatedModal
        isShowing={acIsShowing}
        hide={acToggle}
        navigate={navigate}
      />

      <CreateAccountModal
        isShowing={caIsShowing}
        hide={caToggle}
        navigate={navigate}
        verifyAccountCreated={verifyAccountCreated}
      />

      <LoginModal
        isShowing={loginIsShowing}
        hide={loginToggle}
        navigate={navigate}
        createAccount={createAccount}
        forgotPassword={forgotPassword}
      />

      <ForgotPasswordModal
        isShowing={forgotPWIsShowing}
        hide={fpwToggle}
        navigate={navigate}
      />
      
      <div className="flex flex-col justify-center">
        {
          session.isLoggedIn ?
            <span onClick={ logout }>Logout</span> :
            <span></span> 
        }
                
        <h1 className="text-4xl grow-0 basis-0 text-center mb-1">OAI Variable Search</h1>
        {
          session.isLoggedIn
            ?
            <div>
              <div className="flex justify-center">
                <span className="grow-1"></span>
                <input placeholder="Search Term" defaultValue={search.state.term}
                  className="grow-0 dark:text-white text-black basis-0 mb-1 mt-1 border-indigo-500/50 border-0 p-1 mr-2"
                  type="text" onChange={changeSearch}/>
                <select value={search.limit} onChange={changeResultLimit} className="grow-0 bg-gray-50 border h-8 border-gray-300 text-gray-900
                text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block  p-2 mt-1 dark:bg-gray-700
                dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500">
                  <option>10</option>
                  <option>25</option>
                  <option>50</option>
                  <option>100</option>
                </select>
                <span className="grow-1"></span>
              </div>
              <div className="flex justify-center">
                <span className="grow basis-0"></span>
                <div className="flex">
                  <ShuttleControl search={search.state} setOffset={setOffset} max={search.state.count}>
                    { search.state.count == 0 ? 'None' : `${search.state.offset+1}-${top} of ${search.state.count}` }
                  </ShuttleControl>
                </div>
                <span className="grow basis-0"></span>
              </div>
            </div>
            :
            <div className="flex justify-center">
              <span className="grow-1"></span>
              <span className="text-xl cursor-pointer" onClick={ loginToggle }>Login</span>
              <span className="grow-1"></span>
            </div>
        }
      </div>
    </header>
  );
};


export default Header
