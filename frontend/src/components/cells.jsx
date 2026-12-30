const EmptyCell = () => {
  return <input type="checkbox" />
}

const TextCell = ({value}) => {
  return value !== undefined ? value : ''
}

const ManaCell = ({value: colors}) => {
  colors = colors.toUpperCase()
  const colorMap = { W: 1, U: 2, B: 3, R: 4, G: 5 }
  const colorList = colors.split( ',' ).sort( (a,b) => {
    return colorMap[a] > colorMap[b]
  })

  return (
    <div>
      { colorList.map( color => {
          if ( Object.keys( colorMap ).includes( color ) )
          {
            const colorUrl = `/${color}.svg`
            return <img key={color} style={{ height: "1.4rem", paddingRight: '.3rem' }} alt={color} src={colorUrl} />        
          }
          else
          {
            return '' 
          }
      })
      }
    </div>
  )

}

const SortingHeaderCell = ({ key: orderBy, value, state, setState }) => {

  const downarrow = String.fromCharCode(0x25BC)
  const uparrow = String.fromCharCode(0x25B2)
  let arrow = ''

  
  if ( orderBy === state.orderBy )
  {
    arrow = state.orderDir ? uparrow : downarrow
  }
  
  const sortBy = ( field ) => {

    if ( field === state.orderBy ) {
      setState( { 'orderBy': field, 'orderDir': ! state.orderDir } ) 
    }
    else {
      setState( { 'orderBy': field, 'orderDir': true } ) 
    }
  }

  if ( orderBy === 'empty' )
  {
    return <span></span>
  }
  else
  {
    return <span onClick={ () => sortBy(orderBy) }>{value} {arrow}</span>
  }
}


export { EmptyCell, TextCell, SortingHeaderCell, ManaCell }
