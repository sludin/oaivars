import { useEffect, useState, useContext } from 'react'
import Cookies from 'universal-cookie';
import API from './api.js'
import UserContext from '../contexts/usercontext'

const cookies = new Cookies();

const sessionCookieName = 'OAIVARS_SESSION'


const useSession = () => {



  const { state, dispatch } = useContext(UserContext)

  const sessionCookie = cookies.get( sessionCookieName )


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
          else {
            dispatch( { type: 'UPDATE_USER', user: { isLoggedIn: false  } } )
          }

        });
    }

  }, [sessionCookie] )

  return state.user;
  
  
}


export default useSession;
