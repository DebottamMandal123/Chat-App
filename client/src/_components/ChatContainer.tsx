import React from 'react';
import ChatHeader from './ChatHeader';
import ChatBody from './ChatBody';
import ChatInput from './ChatInput';

const ChatContainer: React.FC = () => {
  return (
    <div className='flex h-full w-full flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm'>
      <ChatHeader />
      <ChatBody />
      <ChatInput />
    </div>
  );
};

export default ChatContainer;
