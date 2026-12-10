import * as z from 'zod'

// Without this, zod probes for eval support with `Function('')`, which the
// Content Security Policy reports (and would block once enforced). Its
// non-JIT parser is plenty fast for these small forms.
z.config({ jitless: true })

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

export type LoginValues = z.infer<typeof loginSchema>

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email'),
})

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(50, 'Password must be at most 50 characters'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>

export const step1Schema = z
  .object({
    userName: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(20, 'Username must be at most 20 characters')
      .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores'),
    email: z.string().email('Please enter a valid email'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(50, 'Password must be at most 50 characters'),
    confirmPassword: z.string(),
    consent: z.boolean().refine((v) => v, {
      message: 'You must accept the Terms and Privacy Policy to continue',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const step2Schema = z.object({
  gender: z.enum(['male', 'female', 'other'], {
    error: 'Please select your gender',
  }),
  age: z
    .number({ error: 'Enter your age' })
    .min(13, 'Must be at least 13')
    .max(120, 'Age must be 120 or less'),
  height: z
    .number({ error: 'Enter your height in cm' })
    .min(100, 'Height must be at least 100 cm')
    .max(250, 'Height must be 250 cm or less'),
  weight: z
    .number({ error: 'Enter your weight in kg' })
    .min(30, 'Weight must be at least 30 kg')
    .max(300, 'Weight must be 300 kg or less'),
  goalWeight: z
    .number({ error: 'Enter a goal weight in kg, or leave it empty' })
    .min(30, 'Goal weight must be at least 30 kg')
    .max(300, 'Goal weight must be 300 kg or less')
    .optional(),
  activityLevel: z.enum([
    'sedentary',
    'light',
    'moderate',
    'active',
    'very_active',
  ]),
  goal: z.enum(['lose_weight', 'maintain', 'gain_weight', 'build_muscle']),
})

export type Step1Values = z.infer<typeof step1Schema>
export type Step2Values = z.infer<typeof step2Schema>
