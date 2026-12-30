
import React, { useEffect, useState } from 'react'
//import { useParams } from 'react-router-dom'
import API from '../lib/api'
import Loading from './loading'
import { Table, HTable } from './table'
import { SortingHeaderCell } from './cells'
/*
const headingRowClass = "rounded-lg bg-white dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
const headingClass    = "rounded-lg px-3 py-1";
const dataClass       = "rounded-lg px-3 py-1";
const dataRowClass    = "rounded-lg bg-white dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600";
const tableClass      = "border-spacing-0 border-separate rounded-lg mt-5 table-fixed  text-sm text-left rtl:text-right text-gray-500 dark:text-gray-400";
 */
const headingRowClass = "text-xs uppercase bg-gray-200 dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 hover:cursor-pointer";
const headingClass    = "px-3 py-1 bg-gray-200 dark:bg-gray-800 uppercase text-xs";
const dataClass       = "px-3 py-1";
const dataRowClass    = "bg-white dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600";
const tableClass      = "overflow-hidden border-spacing-0 border-separate border-white border-1 bg-indigo-500 rounded-lg mt-4";
const topTableClass   = "overflow-hidden border-spacing-0 border-separate border-white border-1 bg-indigo-500 rounded-lg mt-1";

/*
date: 1959
value: 1958
nums: 90
 */

const sortData = ( a, b, orderBy, orderDir ) => {
  var ret = 0;
    
  if ( a[orderBy] < b[orderBy] ) {
    ret = orderDir ? -1 : 1;
  }
  else if ( a[orderBy] > b[orderBy] ) {
    ret = orderDir ? 1 : -1;
  }

  return ret;
}


const Nums = ({data}) => {

  const columns = [
    { key:'n',      heading: 'N'      },
    { key:'min',    heading: 'Min'    },
    { key:'max',    heading: 'Max'    },
    { key:'mean',   heading: 'Mean'   },
    { key:'stddev', heading: 'Stddev' },
  ]

  return (
    <Table class={tableClass}
      columns={columns}
      data={data}
      headerCellClass={headingClass}
      headerRowClass={headingRowClass}
      dataCellClass={dataClass}
      dataRowClass={dataRowClass}
    />
  )

}

const Dates = ( {data} ) => {

  const columns = [
    { key:'n',      heading: 'N'      },
    { key:'min',    heading: 'Min'    },
    { key:'max',    heading: 'Max'    },
    { key:'mean',   heading: 'Mean'   },
  ]

  return (
    <Table class={tableClass}
      columns={columns}
      data={data}
      headerCellClass={headingClass}
      headerRowClass={headingRowClass}
      dataCellClass={dataClass}
      dataRowClass={dataRowClass}
    />
  )
}



const Values = ( {data} ) => {

  const [ state, setState ] = useState( {} )

  if ( state.orderBy != undefined ) {
    data.sort( (a, b) => { return sortData( a, b, state.orderBy, state.orderDir ) } )
  }
  
  const columns = [
    { key:'value',        heading: 'Value',        headingCell: SortingHeaderCell },
    { key:'n',            heading: 'N',            headingCell: SortingHeaderCell },
    { key:'percent',      heading: '%',            headingCell: SortingHeaderCell },
    { key:'cumulative_n', heading: 'Cumulative N', headingCell: SortingHeaderCell },
    { key:'cumulative_p', heading: 'Cumulative %', headingCell: SortingHeaderCell },
  ]
  
  return (
    <Table class={tableClass}
      columns={columns}
      data={data}
      headerCellClass={headingClass}
      headerRowClass={headingRowClass}
      dataCellClass={dataClass}
      dataRowClass={dataRowClass}
      state={state}
      setState={setState}
    />
  )
  
}

const Categories = ( {cats} ) => {

  const [ state, setState ] = useState( {} )

  if ( state.orderBy != undefined ) {
    cats.sort( (a, b) => { return sortData( a, b, state.orderBy, state.orderDir ) } )
  }

  const columns = [
    { key:'cat',    heading: 'Category',    headingCell: SortingHeaderCell },
    { key:'subcat', heading: 'Subcategory', headingCell: SortingHeaderCell },
  ]

  return (
    <Table class={tableClass}
      columns={columns}
      data={cats}
      headerCellClass={headingClass}
      headerRowClass={headingRowClass}
      dataCellClass={dataClass}
      dataRowClass={dataRowClass}
      state={state}
      setState={setState}
    />
  )

}



const Variable = ( {id} ) => {
  //  const { id } = useParams();

  const [ variable, setVar ] = useState();
  const [ loading, setLoading ] = useState( true );

    
  useEffect( () => {
	  const loadVar = async (id) => {
	    const resp = await API.vars.get( {id} );

      
      
      setVar( resp.ok ? resp.data.var : undefined )

      setLoading( false );
	  }

	  loadVar( id );
  }, [id] )


  if ( !loading && !variable ) {
    return <p>This variable can&apos;t be shown.</p>
  }

  const columns = [
    { key:'key',   heading: 'Key'    },
    { key:'value', heading: 'Value'  },
  ]

  const d = [
    { 'key': 'Name', 'value': variable?.name },
    { 'key': 'Dataset', 'value': variable?.dataset },
    { 'key': 'Heading', 'value': variable?.heading },
    { 'key': 'Label', 'value': variable?.label }
  ]
  
  return (
	  <>
      { loading ? <Loading /> :

        <div>
          <HTable class={topTableClass}
            columns={columns}
            data={d}
            headerCellClass={headingClass}
            headerRowClass={headingRowClass}
            dataCellClass={dataClass}
            dataRowClass={dataRowClass}
            noheading={true}
          /> 

	        {
            loading || !variable.data ? <div></div> :
              variable.type == 1 ? <Dates data={variable.data}/> :
                variable.type == 2 ? <Nums data={variable.data}/> :
                  <Values data={variable.data}/> 
          }
          
          { loading || !variable.categories ? <div></div> : <Categories cats={variable.categories}/> }

        </div>
      }
	  </>
  )
}

export default Variable;
