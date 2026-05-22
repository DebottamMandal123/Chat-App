import { useChatStore } from '@/store/useChatStore'
import { Info, MoreHorizontal, Search } from 'lucide-react'
import React from 'react'

const ChatHeader: React.FC = () => {
  const { selectedUser, onlineUserIds, typingUserIds } = useChatStore()

  if (!selectedUser) return null

  const isOnline = onlineUserIds.includes(selectedUser._id)
  const isTyping = typingUserIds.includes(selectedUser._id)

  return (
    <header className='flex h-18 items-center justify-between border-b border-slate-200 bg-white px-5 py-4'>
      <div className='flex min-w-0 items-center gap-3'>
        <div className='relative h-11 w-11 shrink-0'>
          <img
            src={selectedUser.profilePic || '/avatar.png'}
            alt={selectedUser.fullName}
            className='h-11 w-11 rounded-lg object-cover'
          />
          <span className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-white ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
        </div>
        <div className='min-w-0'>
          <h2 className='truncate text-base font-semibold text-slate-950'>{selectedUser.fullName}</h2>
          <p className={isTyping ? 'text-sm text-amber-600' : isOnline ? 'text-sm text-emerald-600' : 'text-sm text-slate-400'}>
            {isTyping ? 'Typing...' : isOnline ? 'Online' : 'Offline'}
          </p>
        </div>
      </div>
      <div className='flex items-center gap-1'>
        <button className='rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-950' aria-label='Search messages'>
          <Search className='h-5 w-5' />
        </button>
        <button className='rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-950' aria-label='Conversation details'>
          <Info className='h-5 w-5' />
        </button>
        <button className='rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-950' aria-label='More options'>
          <MoreHorizontal className='h-5 w-5' />
        </button>
      </div>
    </header>
  )
}

export default ChatHeader
