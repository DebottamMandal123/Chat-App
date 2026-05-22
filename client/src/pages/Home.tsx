import ChatContainer from '@/_components/ChatContainer'
import Sidebar from '@/_components/Sidebar'
import { useChatStore } from '@/store/useChatStore'
import { MessageSquareText } from 'lucide-react'
import React from 'react'

const Home: React.FC = () => {
  const { selectedUser } = useChatStore()

  return (
    <main className='flex h-screen overflow-hidden bg-[#eef1f6] text-slate-950'>
      <Sidebar />
      <section className='min-w-0 flex-1 p-3 md:p-4'>
        {selectedUser ? (
          <ChatContainer />
        ) : (
          <div className='flex h-full items-center justify-center rounded-lg border border-slate-200 bg-white'>
            <div className='max-w-sm px-6 text-center'>
              <div className='mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-slate-950 text-white'>
                <MessageSquareText className='h-7 w-7' />
              </div>
              <h1 className='mt-5 text-2xl font-semibold tracking-normal text-slate-950'>Select a conversation</h1>
              <p className='mt-2 text-sm leading-6 text-slate-500'>
                Choose a person from the sidebar to view messages, see presence, and send realtime updates.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}

export default Home
