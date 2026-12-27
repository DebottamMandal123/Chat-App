import { isSafeHttpUrl } from '@/lib/uploads'
import { useAuthStore } from '@/store/useAuthStore'
import { useChatStore } from '@/store/useChatStore'
import { FileText } from 'lucide-react'
import moment from 'moment'
import React, { useEffect, useRef } from 'react'

const ChatBody: React.FC = () => {
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const { authUser } = useAuthStore()
  const { selectedUser, messages, getMessages, isMessagesLoading, typingUserIds } = useChatStore()

  useEffect(() => {
    if (selectedUser) {
      getMessages(selectedUser._id)
    }
  }, [getMessages, selectedUser])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typingUserIds])

  if (!selectedUser) return null

  if (isMessagesLoading) {
    return (
      <div className='flex flex-1 items-center justify-center bg-[#f8fafc]'>
        <p className='text-sm text-slate-400'>Loading messages...</p>
      </div>
    )
  }

  return (
    <div className='min-h-0 flex-1 overflow-y-auto bg-[#f8fafc] px-5 py-6'>
      {messages.length === 0 ? (
        <div className='flex h-full items-center justify-center'>
          <div className='max-w-xs text-center'>
            <img src={selectedUser.profilePic || '/avatar.png'} alt={selectedUser.fullName} className='mx-auto h-16 w-16 rounded-lg object-cover' />
            <h3 className='mt-4 text-lg font-semibold text-slate-950'>Start the conversation</h3>
            <p className='mt-2 text-sm leading-6 text-slate-500'>Send a message to {selectedUser.fullName}. Replies will arrive here in realtime.</p>
          </div>
        </div>
      ) : (
        <div className='space-y-4'>
          {messages.map((message) => {
            const isMine = message.senderId === authUser?._id || message.status === 'sending' || message.status === 'failed'
            const rawImageUrl = message.image ?? message.attachments?.find((attachment) => attachment.type === 'IMAGE')?.url
            const imageUrl = isSafeHttpUrl(rawImageUrl) ? rawImageUrl : undefined
            const fileAttachments = message.attachments?.filter((attachment) => attachment.type === 'FILE' && isSafeHttpUrl(attachment.url)) ?? []

            return (
              <div key={message._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[min(72%,560px)] rounded-lg px-3 py-2 shadow-sm ${isMine ? 'bg-slate-950 text-white' : 'border border-slate-200 bg-white text-slate-800'}`}>
                  {imageUrl && (
                    <img src={imageUrl} alt='' className='mb-2 max-h-72 rounded-md object-cover' />
                  )}
                  {message.text && <p className='whitespace-pre-wrap break-words text-sm leading-6'>{message.text}</p>}
                  {fileAttachments.map((attachment) => {
                    const metadata = attachment.metadata as { originalName?: string } | undefined;
                    return (
                      <a
                        key={attachment._id}
                        href={attachment.url}
                        target='_blank'
                        rel='noreferrer'
                        className={`mt-2 flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${isMine ? 'border-white/20 bg-white/10 text-white' : 'border-slate-200 bg-slate-50 text-slate-700'}`}
                      >
                        <FileText className='h-4 w-4 shrink-0' />
                        <span className='truncate'>{metadata?.originalName ?? attachment.originalName ?? 'Attachment'}</span>
                      </a>
                    )
                  })}
                  <span className={`mt-1 block text-right text-[11px] ${isMine ? 'text-slate-300' : 'text-slate-400'}`}>
                    {message.status === 'sending' ? 'Sending...' : message.status === 'failed' ? 'Failed' : moment(message.createdAt).format('h:mm A')}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {typingUserIds.includes(selectedUser._id) && (
        <div className='mt-4 flex justify-start'>
          <div className='rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500 shadow-sm'>Typing...</div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  )
}

export default ChatBody
