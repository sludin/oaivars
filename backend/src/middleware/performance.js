
import StopWatch from '../lib/stopwatch.js'

export default () => {
  return ( req, res, next ) => {
    req.perf = {}
    req.perf.startTime = new StopWatch()
    next();
  }
}

function metrics( req ) {
  return [ req.perf.startTime.elapsed() ]
}
