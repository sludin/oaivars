import React from 'react'

const UserContext = React.createContext();

export default UserContext;



const ACTIONS= {
  UPDATE_USER: 'UPDATE_USER'
};


//Reducer to Handle Actions
const reducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.UPDATE_USER:
      // The notice stays until someone logs out or it's replaced: the index asks for the session again.
      return { ...state, user: { notice: state.user.notice, ...action.user } }
    default:
      return state;
  }
};



export const User = ( { children } ) => {

  const value = {
    user: { isLoggedIn: false } 
  };

  const [state, dispatch] = React.useReducer(reducer, value);

  return (
    <UserContext.Provider value={{state, dispatch}}>
      {children}
    </UserContext.Provider>
  );
};
