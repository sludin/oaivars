import React from "react";

const Modal2 = ({ children, style, isOpen, onClose }) => {
  const debug = false; // Set to true to enable logging, false to disable

  if (debug) console.log("Modal2 isOpen prop: ", isOpen);

  if (!isOpen) {
    if (debug) console.log("Modal2 is not open. Returning null.");
    return null;
  }

  if (debug) console.log("Rendering Modal2 with children: ", children);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[99]">
      <div className={`p-6 rounded-lg shadow-lg max-w-3xl w-full max-h-[80vh] overflow-auto ${style} relative`}>

        <div className="flex flex-row">
          <div className="grow"></div>
          <div onClick={onClose} className="height-1 text-right content-end width-10 text-3xl text-gray-400 dark:text-gray-400 hover:text-sky-700 hover:cursor-pointer">&#215;</div>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
};


export default Modal2;

