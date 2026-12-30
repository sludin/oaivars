import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react'

// Importing altcha package will introduce a new element <altcha-widget>
import 'altcha'

//interface AltchaProps {
//  onStateChange?: (ev: Event | CustomEvent) => void;
//}

const Altcha = forwardRef(({ onStateChange }, ref) => {
  const widgetRef = useRef(null)
  const [value, setValue] = useState(null)

  useImperativeHandle(ref, () => {
    return {
      get value() {
        return value;
      }
    };
  }, [value])

  useEffect(() => {

    const handleStateChange = (ev) => {
      if ('detail' in ev) {

        setValue( ev.detail.payload )
        onStateChange?.(ev)
      }
    }

    const { current } = widgetRef

    if (current) {
      current.addEventListener('statechange', handleStateChange)
      return () => current.removeEventListener('statechange', handleStateChange)
    }
  }, [onStateChange])

  return (
    <altcha-widget
      challengeurl="/api/v1/user/challenge"
      ref={widgetRef}
      style={{
        '--altcha-max-width': '100%',
      }}
      debug
    ></altcha-widget>
  )
})

export default Altcha
