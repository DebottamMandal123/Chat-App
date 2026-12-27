import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Contact, LogOut, MessageSquare, Search, Settings, User, UserPlus, X } from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { useChatStore, type User as ChatUser } from '@/store/useChatStore'

const avatarFallback = '/avatar.png'

const ContactItem = ({
  user,
  onClick,
  isSelected,
  isOnline,
}: {
  user: ChatUser
  onClick: (user: ChatUser) => void
  isSelected: boolean
  isOnline: boolean
}) => (
  <button
    className={`group flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors ${
      isSelected ? 'bg-slate-950 text-white' : 'text-slate-700 hover:bg-slate-100'
    }`}
    onClick={() => onClick(user)}
  >
    <div className='relative h-11 w-11 shrink-0'>
      <img src={user.profilePic || avatarFallback} alt={user.fullName} className='h-11 w-11 rounded-lg object-cover' />
      <span className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 ${isSelected ? 'border-slate-950' : 'border-white'} ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`} />
    </div>
    <div className='min-w-0 flex-1'>
      <div className='flex items-center justify-between gap-2'>
        <p className='truncate text-sm font-semibold'>{user.fullName}</p>
        <span className={`text-[11px] ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>{isOnline ? 'now' : ''}</span>
      </div>
      <p className={`mt-0.5 truncate text-xs ${isSelected ? 'text-slate-300' : isOnline ? 'text-emerald-600' : 'text-slate-400'}`}>
        {isOnline ? 'Online' : 'Offline'}
      </p>
    </div>
  </button>
)

const Sidebar: React.FC = () => {
  const navigate = useNavigate()
  const { authUser, logout } = useAuthStore()
  const { users, getUsers, lookupContactsByPhoneNumbers, isUsersLoading, isPhoneFiltered, selectedUser, setSelectedUser, onlineUserIds } = useChatStore()
  const [showLogoutDialog, setShowLogoutDialog] = useState(false)
  const [showContactsDialog, setShowContactsDialog] = useState(false)
  const [phoneNumbersText, setPhoneNumbersText] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    getUsers()
  }, [getUsers])

  const filteredContacts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return users
    return users.filter((contact) => contact.fullName.toLowerCase().includes(query) || contact.email.toLowerCase().includes(query))
  }, [searchQuery, users])

  const handleLogoutClick = () => {
    logout()
    setShowLogoutDialog(false)
  }

  const handleFindContacts = async () => {
    const phoneNumbers = phoneNumbersText
      .split(/[\n,]/)
      .map((value) => value.trim())
      .filter(Boolean)

    if (phoneNumbers.length === 0) return

    await lookupContactsByPhoneNumbers(phoneNumbers)
    setShowContactsDialog(false)
  }

  const isEmptyBecauseNoUsers = !isUsersLoading && users.length === 0
  const isEmptyBecauseSearch = !isUsersLoading && users.length > 0 && filteredContacts.length === 0

  return (
    <aside className='flex h-screen w-[360px] shrink-0 flex-col border-r border-slate-200 bg-white max-md:w-[92px]'>
      <div className='border-b border-slate-200 p-4'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-lg bg-slate-950 text-white'>
              <MessageSquare className='h-5 w-5' />
            </div>
            <div className='max-md:hidden'>
              <p className='text-sm font-semibold text-slate-950'>MessageHub</p>
              <p className='text-xs text-slate-500'>1-to-1 chat</p>
            </div>
          </div>
          <button onClick={() => navigate('/profile')} className='rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-950 max-md:hidden' aria-label='Open profile'>
            <Settings className='h-5 w-5' />
          </button>
        </div>

        <div className='relative mt-4 max-md:hidden'>
          <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
          <input
            type='text'
            placeholder='Search people'
            value={searchQuery}
            spellCheck={false}
            onChange={(e) => setSearchQuery(e.target.value)}
            className='h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-950 outline-none transition focus:border-slate-400 focus:bg-white'
          />
        </div>
        <div className='mt-3 flex gap-2 max-md:hidden'>
          <button onClick={() => setShowContactsDialog(true)} className='flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50'>
            <Contact className='h-4 w-4' />
            Find phone contacts
          </button>
          {isPhoneFiltered && (
            <button onClick={() => getUsers()} className='h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100'>
              Show all
            </button>
          )}
        </div>
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto p-3'>
        {isUsersLoading ? (
          <p className='px-3 py-4 text-center text-sm text-slate-400 max-md:hidden'>Loading contacts...</p>
        ) : filteredContacts.length > 0 ? (
          <div className='space-y-1'>
            {filteredContacts.map((contact) => (
              <ContactItem
                key={contact._id}
                user={contact}
                onClick={setSelectedUser}
                isSelected={selectedUser?._id === contact._id}
                isOnline={onlineUserIds.includes(contact._id)}
              />
            ))}
          </div>
        ) : isEmptyBecauseNoUsers ? (
          <div className='mx-1 mt-8 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center max-md:hidden'>
            <div className='mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-white text-slate-500'>
              <UserPlus className='h-5 w-5' />
            </div>
            <p className='mt-3 text-sm font-semibold text-slate-700'>{isPhoneFiltered ? 'No matching contacts' : 'No people yet'}</p>
            <p className='mt-1 text-xs leading-5 text-slate-500'>
              {isPhoneFiltered
                ? 'None of those phone numbers matched an account.'
                : 'Create another account in a private window, or run the demo seed command to add test users.'}
            </p>
          </div>
        ) : isEmptyBecauseSearch ? (
          <p className='px-3 py-4 text-center text-sm text-slate-400 max-md:hidden'>No matching people.</p>
        ) : (
          <p className='px-3 py-4 text-center text-sm text-slate-400 max-md:hidden'>No contacts found.</p>
        )}
      </div>

      <div className='border-t border-slate-200 p-3'>
        <div className='mb-3 flex items-center gap-3 rounded-lg bg-slate-50 p-3 max-md:justify-center'>
          <img src={authUser?.profilePic || avatarFallback} alt={authUser?.fullName || 'Profile'} className='h-10 w-10 rounded-lg object-cover' />
          <div className='min-w-0 flex-1 max-md:hidden'>
            <p className='truncate text-sm font-semibold text-slate-950'>{authUser?.fullName}</p>
            <p className='truncate text-xs text-slate-500'>{authUser?.email}</p>
          </div>
        </div>
        <div className='grid grid-cols-2 gap-2 max-md:grid-cols-1'>
          <button onClick={() => navigate('/profile')} className='flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50' aria-label='Profile'>
            <User className='h-4 w-4' />
            <span className='max-md:hidden'>Profile</span>
          </button>
          <button onClick={() => setShowLogoutDialog(true)} className='flex h-10 items-center justify-center gap-2 rounded-lg border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50' aria-label='Logout'>
            <LogOut className='h-4 w-4' />
            <span className='max-md:hidden'>Logout</span>
          </button>
        </div>
      </div>

      {showLogoutDialog && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm'>
          <div className='w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-xl'>
            <div className='mb-4 flex items-center justify-between'>
              <h3 className='text-lg font-semibold text-slate-950'>Log out?</h3>
              <button onClick={() => setShowLogoutDialog(false)} className='rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700' aria-label='Close'>
                <X className='h-5 w-5' />
              </button>
            </div>
            <p className='text-sm leading-6 text-slate-500'>You will need to sign in again to continue messaging.</p>
            <div className='mt-6 flex gap-2'>
              <button onClick={() => setShowLogoutDialog(false)} className='h-10 flex-1 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50'>Cancel</button>
              <button onClick={handleLogoutClick} className='h-10 flex-1 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700'>Log out</button>
            </div>
          </div>
        </div>
      )}

      {showContactsDialog && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm'>
          <div className='w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-xl'>
            <div className='mb-4 flex items-center justify-between'>
              <h3 className='text-lg font-semibold text-slate-950'>Find contacts</h3>
              <button onClick={() => setShowContactsDialog(false)} className='rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700' aria-label='Close'>
                <X className='h-5 w-5' />
              </button>
            </div>
            <p className='text-sm leading-6 text-slate-500'>Paste phone numbers from your contacts. Put one number per line or separate them with commas.</p>
            <textarea
              value={phoneNumbersText}
              onChange={(e) => setPhoneNumbersText(e.target.value)}
              placeholder={'+91 98765 43210\n+1 555 0100'}
              className='mt-4 min-h-32 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-950 outline-none focus:border-slate-400 focus:bg-white'
            />
            <div className='mt-5 flex gap-2'>
              <button onClick={() => setShowContactsDialog(false)} className='h-10 flex-1 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50'>Cancel</button>
              <button onClick={handleFindContacts} className='h-10 flex-1 rounded-lg bg-slate-950 text-sm font-medium text-white hover:bg-slate-800'>Find contacts</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}

export default Sidebar
