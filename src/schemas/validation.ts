import { z } from 'zod'
import config from '../config'

// Schéma de validation pour les données de connexion
export const LoginRequestSchema = z.object({
  username: z.string()
    .min(config.validation.username.minLength, 'Le nom d\'utilisateur est requis')
    .max(config.validation.username.maxLength, `Le nom d'utilisateur ne peut pas dépasser ${config.validation.username.maxLength} caractères`)
    .regex(config.validation.username.pattern, 'Le nom d\'utilisateur ne peut contenir que des lettres, chiffres, points, tirets et underscores'),
  browser: z.string(),
  os: z.string(),
  ap: z.string(),
  id: z.string(),
  ssid: z.string().optional(),
  timestamp: z.string().optional(),
  redirectUrl: z.string().optional(),
})

// Type inféré du schéma
export type LoginRequest = z.infer<typeof LoginRequestSchema>
