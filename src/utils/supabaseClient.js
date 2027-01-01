import { createClient } from '@supabase/supabase-js'

// Env variables baked at build time; silent fallback ensures Windows desktop builds never expose backend URLs or break
const FALLBACK_URL = 'https://xhpylpzqvvrggbzoczgd.supabase.co'
const FALLBACK_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhocHlscHpxdnZyZ2diem9jemdkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MDI3MjQsImV4cCI6MjExMTM3ODcyNH0.OLxwHF_laBe0ly7uJfeI52PhFZJwpsLkMB4iSvYwsc4'

const url = (import.meta.env.VITE_SUPABASE_URL || FALLBACK_URL).trim()
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || FALLBACK_KEY).trim()

// Staff sign in again after a reload, so a shared exam computer never keeps a staff session.
export const supabase = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null
export const GENERIC_STUDENT_ERROR = 'Xatolik yuz berdi, proktorga murojaat qiling'
