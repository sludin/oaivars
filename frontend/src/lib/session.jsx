import { useEffect, useState, useContext } from 'react'
import API from './api.js'
import UserContext from '../contexts/usercontext'


const useSession = () => {



  const { state, dispatch } = useContext(UserContext)



  useEffect( () => {

    if ( import.meta.env.VITE_USE_AUTH === "0" ) {
      const dummyUser = { isLoggedIn: true, email: "Guest", id: 99 };
      dispatch( { type: 'UPDATE_USER', user: dummyUser } )
    }
    else {
    
        API.session.refresh().then( (resp) => {

          if ( resp.ok && resp.data.isLoggedIn ) {
            dispatch( { type: 'UPDATE_USER', user: { isLoggedIn: true, email: resp.data.email, id: resp.data.id } } )
          }
          else if ( resp.data?.expired ) {
            window.dispatchEvent( new CustomEvent( 'needs-session', { detail: 'expired' } ) )
          }
          else {
            dispatch( { type: 'UPDATE_USER', user: { isLoggedIn: false  } } )
          }

        });
    }

  }, [ dispatch ] )

  return state.user;
  
  
}


export default useSession;
