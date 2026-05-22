import { Image, Laugh, Paperclip, Send, SmilePlus } from 'lucide-react'
import React, { useRef, useState } from 'react'
import { useChatStore } from '@/store/useChatStore'
import { uploadToCloudinary } from '@/lib/uploads'
import { toast } from 'sonner'

const ChatInput: React.FC = () => {
  const [message, setMessage] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const typingTimeoutRef = useRef<number | null>(null)
  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { sendMessages, isSendingMessage, selectedUser, startTyping, stopTyping } = useChatStore()

  const handleSendMessage = async () => {
    const text = message.trim()

    if (text && !isSendingMessage && !isUploading) {
      setMessage('')
      await sendMessages({ text })
      if (selectedUser) {
        stopTyping(selectedUser._id)
      }
    }
  }

  const handleAttachment = async (file: File | undefined) => {
    if (!file || isSendingMessage || isUploading) return;

    try {
      setIsUploading(true);
      const attachment = await uploadToCloudinary(file);
      await sendMessages({
        text: message.trim() || undefined,
        attachments: [attachment],
      });
      setMessage('');
    } catch (error) {
      console.error(error);
      toast('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  }

  const handleChange = (value: string) => {
    setMessage(value)

    if (!selectedUser) return

    startTyping(selectedUser._id)

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = window.setTimeout(() => {
      stopTyping(selectedUser._id)
    }, 900)
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <footer className='border-t border-slate-200 bg-white p-4'>
      <div className='flex items-end gap-2'>
        <div className='flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1'>
          <button type='button' onClick={() => fileInputRef.current?.click()} className='rounded-md p-2 text-slate-500 hover:bg-white hover:text-slate-950' aria-label='Attach file'>
            <Paperclip className='h-5 w-5' />
          </button>
          <button type='button' onClick={() => imageInputRef.current?.click()} className='rounded-md p-2 text-slate-500 hover:bg-white hover:text-slate-950' aria-label='Add image'>
            <Image className='h-5 w-5' />
          </button>
          <input ref={fileInputRef} type='file' className='hidden' onChange={(e) => handleAttachment(e.target.files?.[0])} />
          <input ref={imageInputRef} type='file' accept='image/*' className='hidden' onChange={(e) => handleAttachment(e.target.files?.[0])} />
        </div>

        <div className='relative min-w-0 flex-1'>
          <textarea
            placeholder='Message'
            value={message}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyPress}
            spellCheck={false}
            className='max-h-36 min-h-11 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 pr-20 text-sm leading-5 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white'
            rows={1}
          />
          <div className='absolute right-2 top-1.5 flex items-center gap-1'>
            <button className='rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-950' aria-label='Add emoji'>
              <SmilePlus className='h-5 w-5' />
            </button>
            <button className='rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-950' aria-label='Add GIF'>
              <Laugh className='h-5 w-5' />
            </button>
          </div>
        </div>

        <button
          onClick={handleSendMessage}
          disabled={!message.trim() || isSendingMessage || isUploading}
          className='flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300'
          aria-label='Send message'
        >
          <Send className={`h-5 w-5 ${isUploading ? 'animate-pulse' : ''}`} />
        </button>
      </div>
    </footer>
  )
}

export default ChatInput
