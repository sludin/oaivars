import { useEffect, useState, useContext } from 'react';
import API from '../lib/api';
import { useSessionStorage } from "../lib/sessionstorage";
import Loading from './loading'
import { Table } from './table'
import { SortingHeaderCell } from './cells'
import useSession from '../lib/session'
import Variable from './variable'
import Modal2 from './modal2'
import UserContext from '../contexts/usercontext'
import Header from './header'

import { useNavigate } from 'react-router-dom'
import Modal from './modal'
import ShuttleControl from './shuttlecontrol'
import Footer from './footer'
import CreateAccountModal from './createaccount'
import LoginModal from "./login";
import useModal from '../lib/modal';
import AccountCreatedModal from './accountcreated'
import SearchContext from '../contexts/searchcontext';


const MAX_PER_PAGE = 100


const sortData = ( a, b, orderBy, orderDir ) => {
  const lhs = a[orderBy]
  const rhs = b[orderBy]

  if ( lhs == null && rhs == null ) {
    return 0;
  }
  if ( lhs == null ) {
    return 1;
  }
  if ( rhs == null ) {
    return -1;
  }

  const lcmp = typeof lhs === 'string' ? lhs.toLowerCase() : lhs
  const rcmp = typeof rhs === 'string' ? rhs.toLowerCase() : rhs

  var ret = 0;
    
  if ( lcmp < rcmp ) {
    ret = orderDir ? -1 : 1;
  }
  else if ( lcmp > rcmp ) {
    ret = orderDir ? 1 : -1;
  }

  return ret;
}



var cache = null;

const Search = () => {

  
  const session = useSession();
  const search = useContext(SearchContext)

  const [ loading, setLoading ] = useState( true );
  const [ modalId, setModalId ] = useState( -1);



  const showVariable = ( _e, row ) => {
    setModalId( row.id );
    handleOpen()
  }

  const filterVariables = () => {

    const state = search.state;
    const dispatch = search.dispatch;

    const words = state.term.split(' ');

    var data = [ ...state.vars ];
    
    words.forEach( word => {
      if ( word == "" ) {
        return;
      }

      const regex = new RegExp(word, "i");

      data = data.filter( v => {
        return v.label.match( regex ) || v.name.match( regex )
      });
    })

    if ( state.orderBy ) {
      data.sort( ( a, b ) => sortData( a, b, state.orderBy, state.orderDir ) )
    }
    
    const max = data.length;
    
    if ( state.offset > max ) {

      var offset;
      
      if ( max > 0 ) {
        offset = (Math.ceil(max / state.limit) - 1) * state.limit;
      }
      else {
        offset = 0;
      }

      dispatch( { type: 'UPDATE_OFFSET', value: offset } );
    }

    dispatch( { type: 'UPDATE_COUNT', value: max } );
    dispatch( { type: 'UPDATE_RESULTS', value: data.slice( state.offset, state.offset + state.limit ) } );
  }

  const [open, setOpen] = useState(false);

  const handleClose = () => {
    setOpen(false);
  };
  
  const handleOpen = () => {
    setOpen(true);
  };

  useEffect( () => {
    if ( !session.isLoggedIn ) setOpen(false);
  }, [session.isLoggedIn] )

  useEffect( () => {
    filterVariables();
  }, [search.state.term, search.state.offset, search.state.limit, search.state.vars, search.state.orderBy, search.state.orderDir] )
    
  useEffect(() => {

    const loadVars = async () => {

	    if ( cache == null ) {
		    const resp = await API.vars.getAll();
		
		    if ( resp.ok ) {
		      cache = resp.data.rows
          search.dispatch( { type: 'UPDATE_VARS', value: resp.data.rows } );
          setLoading( false );
	      }
	    }
	    else {
        search.dispatch( { type: 'UPDATE_VARS', value: cache } );
        setLoading( false );
	    }
    }

    if ( session.isLoggedIn ) {
      loadVars()
    }

  }, [session] );


  var data = search.state.results
  
  const headingRowClass = "text-xs text-gray-700 uppercase bg-gray-200 dark:bg-gray-700 dark:text-gray-400";
  const headingClass    = "hover:cursor-pointer w-30 px-6 py-3";
  const dataClass       = "w-30 px-6 py-1";
  const dataRowClass    = "bg-white text-gray-700 dark:text-gray-200  dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600";
  const tableClass      = "table-fixed  text-sm text-left rtl:text-right text-gray-500 dark:text-gray-400";

  const columns = [
    { key:'name',    heading: 'Name',    colClass: 'w-30 px-6 py-1', headingCell: SortingHeaderCell },
    { key:'dataset', heading: 'Dataset', colClass: 'w-60 px-6 py-1', headingCell: SortingHeaderCell },
    { key:'heading', heading: 'Heading', colClass: 'w-100 px-6 py-1 whitespace-nowrap', headingCell: SortingHeaderCell },
    { key:'label',   heading: 'Label',   colClass: 'w-100 px-6 py-1 whitespace-nowrap', headingCell: SortingHeaderCell },
  ]



  const setSort = ( value ) => {
    search.dispatch( { type: 'UPDATE_SORT', value } )
    search.dispatch( { type: 'UPDATE_OFFSET', value: 0 } )
  }


  return (
    <>
      {/*      <Header />  */}

      <Modal2 isOpen={open} onClose={handleClose} style="bg-white dark:bg-gray-900 dark:border-gray-700" >
        <Variable id={modalId} />
      </Modal2>

      {
        session.isLoggedIn ? 
          <div className="flex-grow p-6">
            <div className="mt-1">

              <div className="relative overflow-x-auto shadow-md sm:rounded-lg">
                {
                  loading ?
                    <Loading /> :
                    <Table class={tableClass}
                      columns={columns}
                      data={data}
                      headerCellClass={headingClass}
                      headerRowClass={headingRowClass}
                      dataCellClass={dataClass}
                      dataRowClass={dataRowClass}
                      state={ {orderBy: search.state.orderBy, orderDir: search.state.orderDir} }
                      setState={setSort} 
                      rowClick={showVariable}
                    />
                }
        
              </div>
            </div>
          </div> :
          <div className="p-6 flex w-full flex-row justify-center">
            <span className="grow"></span>
            <span className="grow-0">{ session.notice ?? 'Log in to access' }</span>
            <span className="grow"></span>
          </div>

      }
    </>
  )
    
}

export default Search;

