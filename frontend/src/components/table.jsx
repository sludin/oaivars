import React, { useState, useEffect, useRef } from 'react';



const SelectBox = ( { index, selectBox, data } ) => {

  const checkedState = !!data[index].selected;
  const [ checked, toggleChecked ] = useState(checkedState)
  
  const onChange = () => {
    const foo = !checked;
    toggleChecked( foo );
    selectBox( index, foo );
  }
  
  return <input type="checkbox" onChange={onChange} checked={checkedState}/>
}

const RedCell = ({ value }) => {
  return ( <span style={{ color: 'red' }}>{value}</span> )
}

const EditableCell = ({
  value: initialValue,
  index,
  key,
  updateData, // This is a custom function that we supplied to our table instance
}) => {
  const [value, setValue] = React.useState(initialValue)

  //  const value= initialValue;
  const onChange = e => {
    setValue(e.target.value)
  }

  const onBlur = () => {
    updateData(index, key, value)
  }

  // If the initialValue is changed external, sync it up with our state
  React.useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  return <input value={value} onChange={onChange} onBlur={onBlur} />
}

const defaultCell = ( { value } ) => String(value);



function createCell( props ) {
  const value   = props.value;
  const index   = props.index;
  const key     = props.key;
  const column  = props.column;

  let render;
  render = column.cell !== undefined ? column.cell : defaultCell;

  const cell = {
    ...props,
    value: value,
    index: index,
    key: key,
  }

  
  cell.render = () => render( cell );

  return cell;
}


function createRow( props ) {
  const rowdata = props.rowdata;
  const index = props.index;
  const columns = props.columns;
  
  const cells = [];


  columns.forEach( col => {
    cells.push( createCell( { ...props, colClass: col.colClass, value: rowdata[col.key], index, key: col.key, column: col } ) )
  });
  
  const row = {
    rowdata: rowdata,
    cells: cells,
    index: index,
  }

  return row;
}

function createColumn( { column: col, ...props } ) {
  let render = col.headingCell !== undefined ? col.headingCell : defaultCell;
  
  const column = {
    ...props,
    value: col.heading,
    key: col.key,
    colClass: col.colClass
  }

  column.render = () => render(column)

  return column;
}



function createTable( props ) {
  const columns   = props.columns
  const data      = props.data
  const rows      = []
  const header    = []
  const noheading = props.noheading
  const indexKey  = props.indexKey

  if ( ! noheading ) {
    columns.forEach( col => {
      header.push( createColumn( { ...props, column: col } ) );
    })
  }

  data.forEach( (d, i) => {
    let index = indexKey ? d[indexKey] : i
    rows.push( createRow( { ...props, rowdata: d, index: index } ) );
  })

  return {
    rows: rows,
    header: header
  }
}

function Table( props ) {

  const tclass = props.class || ''
  
  const table = createTable( { ...props }  );

  const headerRowClass  = props.headerRowClass  || '';
  const headerCellClass = props.headerCellClass || '';
  const dataRowClass    = props.dataRowClass    || '';
  const dataCellClass   = props.dataCellClass   || '';

  const onRowClick      = props.rowClick        || (() => {return});
  
  
  return (
    <table className={tclass}>
      <thead>
        <tr className={headerRowClass}>
          {table.header.map( column => {
            const Comp = column.render
            return ( <th key={column.key} className={headerCellClass}><Comp /></th> )
          })}
        </tr>
      </thead>
      <tbody>
        {table.rows.map( row => {
          return (
            <tr onClick={ (e) => onRowClick( e, row.rowdata )} className={dataRowClass} key={row.index}>
              { row.cells.map(

                cell => {
                  const Comp = cell.render;
                  let className = '';
                      
                  if ( cell.colClass ) {
                    className = cell.colClass;
                  }
                  else if ( props.colClasses === 'auto' ) {
                    className = props.class + '-' + cell.key; 
                  }
                  else if ( dataCellClass ) {
                    className = dataCellClass
                  }
                      
                  return ( <td className={className} key={cell.key}><Comp /></td> )
                })
              }
            </tr>
          )
        })}
      </tbody>
    </table>

  )

}

function HTable( props ) {

  const tclass = props.class || ''
  
  const table = createTable( { ...props }  );

  const headerRowClass  = props.headerRowClass  || '';
  const headerCellClass = props.headerCellClass || '';
  const dataRowClass    = props.dataRowClass    || '';
  const dataCellClass   = props.dataCellClass   || '';
  
  
  return (
    <table className={tclass}>
      <tbody>
        {table.rows.map( row => {

          const head = row.cells.shift();
          const HeadComp = head.render;

          
          return (
            <tr className={dataRowClass} key={row.index}>

              <th className={headerCellClass}><HeadComp /> </th>

              { row.cells.map(
                cell => {
                  const Comp = cell.render;
                  let className = '';
                      
                  if ( cell.colClass ) {
                    className = cell.colClass;
                  }
                  else if ( props.colClasses === 'auto' ) {
                    className = props.class + '-' + cell.key; 
                  }
                  else if ( dataCellClass ) {
                    className = dataCellClass
                  }
                      
                  return ( <td className={className} key={cell.key}><Comp /></td> )
                })
              }
            </tr>
          )
        })}
      </tbody>
    </table>

  )

}


export { Table, HTable, EditableCell, SelectBox, RedCell }
