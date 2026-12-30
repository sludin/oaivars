import React from 'react'

const SearchContext = React.createContext();

export default SearchContext;



const ACTIONS= {
  UPDATE_TERM: 'UPDATE_TERM',
  UPDATE_VARS: 'UPDATE_VARS',
  UPDATE_RESULTS: 'UPDATE_RESULTS',
  UPDATE_OFFSET: 'UPDATE_OFFSET',
  UPDATE_LIMIT: 'UPDATE_LIMIT',
  UPDATE_COUNT: 'UPDATE_COUNT',
  UPDATE_SORT: 'UPDATE_SORT',
  
};


const reducer = (state, action) => {



  
  switch (action.type) {
    case ACTIONS.UPDATE_TERM:
      return { ...state, term: action.value }
    case ACTIONS.UPDATE_VARS:
      return { ...state, vars: action.value, total: action.value.length }
  case ACTIONS.UPDATE_RESULTS: {


    return { ...state, results: action.value, current: action.value.length }
  }
  case ACTIONS.UPDATE_OFFSET: {


    return { ...state, offset: action.value }
  }
    case ACTIONS.UPDATE_LIMIT:
      return { ...state, limit: action.value }
    case ACTIONS.UPDATE_COUNT:
      return { ...state, count: action.value }
    case ACTIONS.UPDATE_SORT:
      return { ...state, orderBy: action.value.orderBy, orderDir: action.value.orderDir }
    default:
      return state;
  }
};



export const Search = ( { children } ) => {

  const value = {
    term: '',     // The search term.  Update as the user types
    vars: [],     // The variable data.  Updates on page load or loging/logout
    results: [],  // Results filters by the search term
    offset: 0,    // The current display offset
    limit: 100,   // The current display limit
    total: 0,     // The length of vars ( total dataset length )
    current: 0,   // The length of the displayed data 
    orderBy: '',  // The column to sort by
    orderDir: true, // true: ascending, false: descending
    count: 0      // The length of results
  };

  const [state, dispatch] = React.useReducer(reducer, value);

  return (
    <SearchContext.Provider value={{state, dispatch}}>
      {children}
    </SearchContext.Provider>
  );
};
