import express, { Application } from 'express'
import cors from 'cors'
import compression from 'compression'
import 'express-async-errors'
import { env } from './config/env'
import { errorHandler } from './middleware/errorHandler'
import { httpLogger } from './middleware/logger'
import { systemRouter } from './modules/system'
import { authRouter } from './modules/auth'
import { videoRouter } from './modules/video'
import { dictionaryRouter } from './modules/dictionary'
import { adminRouter } from './modules/admin'

export const createApp = (): Application => {
  const app = express()

  // HTTP request logging
  app.use(httpLogger)

  app.use(
    cors({
      origin: env.CORS_ORIGIN === '*' ? '*' : env.CORS_ORIGIN,
      credentials: env.CORS_ORIGIN !== '*',
    })
  )

  // Body parsing and compression
  app.use(express.json({ limit: '50mb' }))
  app.use(express.urlencoded({ extended: true, limit: '50mb' }))
  app.use(compression())

  // API routes - System & Health
  app.use(env.API_PREFIX, systemRouter)

  // Authentication routes
  app.use(`${env.API_PREFIX}/auth`, authRouter)

  // Video routes
  app.use(`${env.API_PREFIX}/videos`, videoRouter)

  // Dictionary & Favorites routes
  app.use(`${env.API_PREFIX}/dictionary`, dictionaryRouter)

  // Admin routes
  app.use(`${env.API_PREFIX}/admin`, adminRouter)

  // Error handling
  app.use(errorHandler)

  return app
}
