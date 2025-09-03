import { Context, Next } from 'hono'
import { z } from 'zod'

export const errorHandler = async (c: Context, next: Next) => {
  try {
    await next()
  } catch (error) {
    if (error instanceof z.ZodError) {
      return c.json({
        success: false,
        message: 'Données invalides',
        errors: error.issues.map((err: any) => ({
          field: err.path.join('.'),
          message: err.message
        }))
      }, 400)
    }
    
    return c.json({
      success: false,
      message: 'Internal server error'
    }, 500)
  }
}

// Middleware pour logger les requêtes
export const requestLogger = async (c: Context, next: Next) => {
  const start = Date.now()
  const method = c.req.method
  const url = c.req.url

  console.log(`[${new Date().toISOString()}] ${method} ${url}`)

  await next()
  
  const end = Date.now()
  const duration = end - start
  
  console.log(`[${new Date().toISOString()}] ${method} ${url} - ${c.res.status} - ${duration}ms`)
}
