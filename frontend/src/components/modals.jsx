import React, { useState } from 'react';

import { Eye, EyeOff } from "lucide-react";

const ShowHidePassword = ({className}) => {

  const cn = className || ""
  
  const show = (
    <svg className="" height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="#ffffff">
      <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
      <g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g>
      <g id="SVGRepo_iconCarrier">
        <path d="M2 2L22 22" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M6.71277 6.7226C3.66479 8.79527 2 12 2 12C2 12 5.63636 19 12 19C14.0503 19 15.8174 18.2734 17.2711 17.2884M11 5.05822C11.3254 5.02013 11.6588 5 12 5C18.3636 5 22 12 22 12C22 12 21.3082 13.3317 20 14.8335" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M14 14.2362C13.4692 14.7112 12.7684 15.0001 12 15.0001C10.3431 15.0001 9 13.657 9 12.0001C9 11.1764 9.33193 10.4303 9.86932 9.88818" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
      </g>
    </svg>
  )
  const hide = (
              <svg height="15" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M1 12C1 12 5 20 12 20C19 20 23 12 23 12" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> <circle cx="12" cy="12" r="3" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></circle> </g></svg>
  )
  
  return (

    show

  )
}


const ModalOverlay = () => {
  return <div className="fixed top-0 left-0 z-[1040] w-[100vw] h-[100vh] bg-black opacity-50"/>
}

const ModalWrapper = ( {children} ) => {
  return (
         <div className="fixed top-0 left-0 z-[1050] w-full h-full overflow-x-hidden overflow-y-auto">
           {children}
         </div>
  )
}

const Modal = ( {children} ) => {
  return (
    <div className="relative bg-white bg-gray-100 dark:bg-slate-700 z-[100] max-w-[500px]
    my-[1.75rem] mx-auto rounded-[10px] p-8 h-auto top-[25%]">
      {children}
    </div>
  )
}

const ModalHeader = ( {children} ) => {
  return (
      <div className="flex">{children}</div>
  )
}

const ModalCloseButton = ( {onClick} ) => {
  return (
    <div
      className="cursor-pointer h-[25px] w-[25px] leading-[8px] text-2xl font-bold text-black
      dark:text-white pointer py-1.5 px-1 rounded-[3px]  text-right hover:text-slate-400"
      onClick={onClick}>
      <span className="">&times;</span>
    </div>
  )

}

const ModalForm = ({children}) => {
  return <form className="flex flex-col m-[30px]">{children}</form>
}

const ModalLabel = ({children}) => {
  return <div className="mb-[5px] mt-[10px] text-sm">{children}</div>
}

const ModalInput = ({xref, type, onChange, className}) => {
  const cn = (className || "") + " bg-slate-500 xtext-white p-1 caret-transparent"
  const [showPassword, setShowPassword] = useState(false);


  if ( type == 'password' ) {
    return (
      
      <div className="flex flex-row flex-grow items-center w-full bg-slate-500 pr-1
      focus-within:ring-1 focus-within:ring-gray-100 focus-within:ring-offset-2 focus-within:ring-offset-blue-600 focus-within:rounded-sm">
        <input className={cn + " flex-1 bg-transparent focus:outline-none" } ref={xref} type={showPassword ? "text" : "password"} onChange={onChange} />
        <button
          type="button"
          onClick={(e) => { setShowPassword(!showPassword) } }
          onMouseDown={(e) => {  e.preventDefault(); }}
          className="hover:outline-none hover:border-0 bg-transparent h-2 flex items-center"
        >
          { showPassword ?
            <EyeOff className="w-[18px] h-[18px]"/> :
            <Eye className="w-[18px] h-[18px]"/>  }
        </button>
      </div>
    )
  }
  else {
    return <input className={cn} ref={xref} type={type} onChange={onChange} />
  }
}

const ModalButton = ({children,onClick,disabled}) => {
  return <button disabled={disabled} className="mt-[15px] bg-slate-500 border-none text-white disabled:text-slate-700" onClick={onClick} >{children}</button>
}

const ModalStatus = ({children}) => {
  return <div className="mt-[10px] text-center h-[10px] text-sm">{children}</div>
}



export { ModalOverlay, ModalWrapper, Modal, ModalHeader, ModalCloseButton, ModalForm, ModalLabel, ModalInput, ModalButton, ModalStatus }
