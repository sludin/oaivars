const ShuttleControl = ( {children, search, setOffset, max} ) => {

  const advancePage = ( dir ) => {

    if ( dir == -2 ) {
      search.offset = 0;
    }
    else if ( dir == 2 ) {
      search.offset = (Math.ceil(max / search.limit) - 1) * search.limit;
    }
    else {
      search.offset += search.limit * dir;
      search.offset  = search.offset >= 0 ? search.offset : 0;
      search.offset  = search.offset > search.count ? search.offset - search.limit : search.offset;
    }
    setOffset( search.offset )
    
  }

  const end   = search.offset + search.limit >= max;
  const start = search.offset === 0

  const baseClass = "pl-2"
  const enabledClass = baseClass + " " + "hover:cursor-pointer hover:text-sky-700"
  const disabledClass = baseClass + " " + "text-gray-700"
  const forwardClass = end ? disabledClass : enabledClass
  const backwardClass = start ? disabledClass : enabledClass
  
  return (
    <div className="cardadvance select-none flex flex-row justify-center pt-2">
      <span className={backwardClass} onClick={() => advancePage(-2)}>&lt;&lt;</span>
      <span className={backwardClass + ' pr-4'} onClick={() => advancePage(-1)}>&lt;</span>
      <div className="w-36 text-center">
        {children}
      </div>
      <span className={forwardClass} onClick={() => advancePage(1)}>&gt;</span>
      <span className={forwardClass} onClick={() => advancePage(2)}>&gt;&gt;</span>
    </div>
  )
}


export default ShuttleControl
