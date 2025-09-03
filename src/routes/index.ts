import { Hono } from 'hono'
import apiRoutes from './api'
import webRoutes from './web'

const routes = new Hono()

// Monter les routes API sous le préfixe /api
routes.route('/api', apiRoutes)

// Monter les routes web à la racine
routes.route('/', webRoutes)

export default routes
