import AuthImagePattern from '@/_components/AuthImagePattern'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/store/useAuthStore'
import { Chrome, Eye, EyeOff, Loader2Icon, Lock, Mail, MessageSquare } from 'lucide-react'
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

const Login: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login, isLoggingIn } = useAuthStore()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email || !password) {
      toast('All fields are required')
      return
    }

    try {
      await login({ email, password })
    } catch {
      // Error toast is handled in useAuthStore
    }
  }

  const handleGoogleSignIn = () => {
    toast('Google sign-in will be enabled after OAuth credentials are configured.')
  }

  return (
    <main className='grid min-h-screen bg-[#f5f6f8] text-slate-950 lg:grid-cols-[minmax(0,1fr)_520px]'>
      <section className='flex min-h-screen items-center justify-center px-5 py-8 sm:px-8'>
        <div className='w-full max-w-md'>
          <Link to='/' className='mb-10 inline-flex items-center gap-3'>
            <span className='flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950 text-white'>
              <MessageSquare className='h-5 w-5' />
            </span>
            <span className='text-lg font-semibold'>MessageHub</span>
          </Link>

          <div className='mb-8'>
            <h1 className='text-3xl font-semibold tracking-normal text-slate-950'>Welcome back</h1>
            <p className='mt-2 text-sm leading-6 text-slate-500'>Sign in to continue your conversations.</p>
          </div>

          <button
            type='button'
            onClick={handleGoogleSignIn}
            className='mb-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50'
          >
            <Chrome className='h-4 w-4' />
            Continue with Google
          </button>

          <div className='mb-5 flex items-center gap-3'>
            <div className='h-px flex-1 bg-slate-200' />
            <span className='text-xs font-medium uppercase tracking-wide text-slate-400'>or</span>
            <div className='h-px flex-1 bg-slate-200' />
          </div>

          <form onSubmit={handleSubmit} className='space-y-5'>
            <label className='block'>
              <span className='mb-2 block text-sm font-medium text-slate-700'>Email</span>
              <div className='relative'>
                <Mail className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                <Input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder='you@example.com'
                  className='h-11 rounded-lg border-slate-300 bg-white pl-10 text-slate-950 shadow-sm placeholder:text-slate-400 focus-visible:ring-slate-950'
                  type='email'
                  spellCheck={false}
                />
              </div>
            </label>

            <label className='block'>
              <span className='mb-2 block text-sm font-medium text-slate-700'>Password</span>
              <div className='relative'>
                <Lock className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                <Input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder='Enter your password'
                  className='h-11 rounded-lg border-slate-300 bg-white px-10 text-slate-950 shadow-sm placeholder:text-slate-400 focus-visible:ring-slate-950'
                  type={showPassword ? 'text' : 'password'}
                />
                <button
                  type='button'
                  onClick={() => setShowPassword((current) => !current)}
                  className='absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
                </button>
              </div>
            </label>

            <Button className='h-11 w-full rounded-lg bg-slate-950 text-white shadow-sm hover:bg-slate-800' disabled={isLoggingIn}>
              {isLoggingIn ? <Loader2Icon className='h-4 w-4 animate-spin' /> : 'Log in'}
            </Button>
          </form>

          <p className='mt-6 text-center text-sm text-slate-500'>
            New to MessageHub?{' '}
            <Link to='/signup' className='font-medium text-slate-950 hover:underline'>
              Create an account
            </Link>
          </p>
        </div>
      </section>
      <AuthImagePattern />
    </main>
  )
}

export default Login
