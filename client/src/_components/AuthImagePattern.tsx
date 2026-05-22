import { CheckCircle2, MessageCircle, ShieldCheck } from 'lucide-react'
import React from 'react'

const previewMessages = [
  { author: 'Aarav', text: 'Design review moved to 4:30.', time: '2m' },
  { author: 'Mira', text: 'Sending the final mock now.', time: '8m' },
  { author: 'Dev', text: 'The release checklist is done.', time: '12m' },
]

const AuthImagePattern: React.FC = () => {
  return (
    <aside className='hidden min-h-screen flex-col justify-between border-l border-slate-200 bg-white p-10 text-slate-950 lg:flex'>
      <div>
        <div className='max-w-lg'>
          <h2 className='text-4xl font-semibold leading-tight tracking-normal text-slate-950'>
            Clean messaging for focused conversations.
          </h2>
          <p className='mt-4 text-base leading-7 text-slate-600'>
            Minimal interface, realtime presence, and a foundation for images, GIFs, emoji, and reactions.
          </p>
        </div>
      </div>

      <div className='space-y-3'>
        <div className='rounded-lg border border-slate-200 bg-[#f8fafc] p-4'>
          <div className='mb-4 flex items-center justify-between'>
            <div className='flex items-center gap-3'>
              <div className='flex h-10 w-10 items-center justify-center rounded-lg bg-slate-950 text-white'>
                <MessageCircle className='h-5 w-5' />
              </div>
              <div>
                <p className='text-sm font-semibold text-slate-950'>Product launch</p>
                <p className='text-xs text-slate-500'>3 active members</p>
              </div>
            </div>
            <span className='rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700'>Online</span>
          </div>
          <div className='space-y-2'>
            {previewMessages.map((message) => (
              <div key={message.author} className='rounded-md border border-slate-200 bg-white px-3 py-2'>
                <div className='flex items-center justify-between text-xs'>
                  <span className='font-semibold text-slate-700'>{message.author}</span>
                  <span className='text-slate-400'>{message.time}</span>
                </div>
                <p className='mt-1 text-sm text-slate-600'>{message.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className='grid grid-cols-2 gap-3'>
          <div className='rounded-lg border border-slate-200 bg-[#f8fafc] p-4'>
            <ShieldCheck className='h-5 w-5 text-slate-700' />
            <p className='mt-3 text-sm font-semibold text-slate-950'>Secure sessions</p>
            <p className='mt-1 text-xs leading-5 text-slate-500'>Cookie-based auth with server-verified sockets.</p>
          </div>
          <div className='rounded-lg border border-slate-200 bg-[#f8fafc] p-4'>
            <CheckCircle2 className='h-5 w-5 text-slate-700' />
            <p className='mt-3 text-sm font-semibold text-slate-950'>Realtime ready</p>
            <p className='mt-1 text-xs leading-5 text-slate-500'>Presence, typing, and delivery hooks are already in place.</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default AuthImagePattern
