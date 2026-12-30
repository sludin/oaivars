import { useState, useRef, useCallback, useEffect } from 'react';

const useRecaptcha = () => {
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const recaptchaRef = useRef(null);
  
  const handleRecaptcha = useCallback((token) => {
    setRecaptchaToken(token || '');
  }, []);

  useEffect(() => {
    const refreshCaptcha = () => {
      if (recaptchaRef.current && recaptchaToken) {
        recaptchaRef.current.reset();
        setRecaptchaToken('');
      }
    };

    let tokenRefreshTimeout = null

    if (recaptchaToken) {
      tokenRefreshTimeout = setTimeout(refreshCaptcha, 110000); // 110 seconds
    }

    return () => {
      if (tokenRefreshTimeout) {
        clearTimeout(tokenRefreshTimeout);
      }
    };
  }, [recaptchaToken]);

  return { recaptchaToken, setRecaptchaToken, recaptchaRef, handleRecaptcha };
};

export default useRecaptcha;
