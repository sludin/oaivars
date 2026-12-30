import 'dotenv/config'
import express from 'express'
import bodyparser from 'body-parser'
import logger, { requestLogger as log, infoLogger as info } from './lib/logger.js'
import cors from 'cors'
import helmet from 'helmet'

import server        from './server.js'
import redirect      from './middleware/redirect.js'
import requestid     from './middleware/requestid.js'
import session       from './middleware/session.js'
import cerberus      from './middleware/cerberus.js'
import varRoutes     from './routes/varRoutes.js'
import sessionRoutes from './routes/sessionRoutes.js'
import userRoutes    from './routes/userRoutes.js'

var app = express();
server(app)

app.set( 'trust proxy', 1 )

const corsOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split( ',' ).map( s => s.trim() )
  : [ `https://${process.env.HOST_NAME}` ]

app.use( requestid(app) )
app.use( cors( { origin: corsOrigins, credentials: true } ) )
app.use( helmet() )
app.use( logger() )
app.use( express.json() )
app.use( redirect() )

app.use( ( req, res, next ) => {
  const clientip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  req.clientip = clientip;
  next();
})


app.use( bodyparser.urlencoded( { extended: false } ) )

app.use( session( process.env.SESSION_COOKIE_NAME ) )




app.use( '/api/v1/vars',    cerberus(varRoutes), varRoutes         )
app.use( '/api/v1/user',    cerberus(userRoutes), userRoutes       )
app.use( '/api/v1/session', cerberus(sessionRoutes), sessionRoutes )




app.use( express.static('public') )
