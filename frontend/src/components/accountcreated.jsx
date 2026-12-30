import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
//import { ModalCloseButton, ModalStatus } from './modals.jsx';
import { ModalHeader, ModalOverlay, Modal, ModalWrapper, ModalCloseButton, ModalForm, ModalLabel, ModalInput, ModalButton, ModalStatus } from './modals.jsx';



const AccountCreatedModal = ({ isShowing, hide, navigate }) => {

  const [ caStatus, setCAStatus ] = useState('')

  useEffect( () => {
    if ( isShowing === false )
    {
      setCAStatus( '' )
    }
  }, [ isShowing ] )
  
  if ( isShowing ) {
    return ReactDOM.createPortal(
      <React.Fragment>
        <ModalOverlay/>
        <ModalWrapper>
          <Modal>
            <ModalHeader>
              <div className="flex w-full place-content-between">
                <span className="w-[25px]"></span>
                <span className="text-black dark:text-white text-2xl">Account Created</span>
                <ModalCloseButton onClick={hide}/>
              </div>
            </ModalHeader>
            <ModalLabel>
                           Account Created: An email has been sent to your address with instruction for verification
            </ModalLabel>
            <ModalButton onClick={hide}>OK</ModalButton>
          </Modal>
        </ModalWrapper>
      </React.Fragment>, document.body )
  }
  else
  {
    return null;
  }
}

export default AccountCreatedModal;
