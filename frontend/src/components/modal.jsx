//import React from "react";

import { useCallback, useEffect } from 'react';



const Modal = ({ isOpen, onClose, children, contentClass }) => {


  const escFunction = useCallback((e) => {
    if (e.key === "Escape") {
      onClose();
    }
  }, []);

  useEffect(() => {
    document.addEventListener("keydown", escFunction, false);

    return () => {
      document.removeEventListener("keydown", escFunction, false);
    };
  }, [escFunction]);

  
  if (!isOpen) return null;

  return (
    <div
      //onClick={onClose}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        zIndex: 99,
      }}
    >
      <div
        style={{
          //background: "black",
          height: "auto",
          width: "auto",
          margin: "auto",
          padding: "5px 10px 10px 10px",
          border: "1px solid #AAA",
          borderRadius: "10px",
          boxShadow: "2px solid black",
          overflow: "auto",
          maxHeight: "calc(100vh - 125px)",
          justifyContent: "flex-end",
          display: "flex",
          flexDirection: "column",

        }}

        className={contentClass}
      >

        <div className="flex flex-row">
          <div className="grow"></div>
          <div onClick={onClose} className="height-1 text-right content-end width-10 text-3xl text-gray-400 dark:text-gray-400 hover:text-sky-700 hover:cursor-pointer">&#215;</div>
        </div>

        
        {children}
      </div>
    </div>
  );
};

export default Modal;
