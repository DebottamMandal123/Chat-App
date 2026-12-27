import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, CameraIcon, Loader2, MailIcon, ShieldCheck, UserIcon } from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { validateProfileImageFile } from '@/lib/uploads'
import moment from 'moment'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

const Profile: React.FC = () => {
  const navigate = useNavigate()
  const { authUser, isUpdatingProfile, updateProfile } = useAuthStore()
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  const handleUploadProfile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]

    if (!file) return

    const validationError = validateProfileImageFile(file)
    if (validationError) {
      toast(validationError)
      e.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = () => setSelectedImage(reader.result as string)

    const profilePic = new FormData()
    profilePic.append('profilePic', file)

    await updateProfile(profilePic)
    e.target.value = ''
  }

  return (
    <main className='min-h-screen bg-[#eef1f6] p-4 text-slate-950'>
      <div className='mx-auto flex min-h-[calc(100vh-2rem)] max-w-5xl flex-col rounded-lg border border-slate-200 bg-white shadow-sm'>
        <header className='flex items-center justify-between border-b border-slate-200 px-5 py-4'>
          <div>
            <h1 className='text-xl font-semibold text-slate-950'>Profile</h1>
            <p className='mt-1 text-sm text-slate-500'>Manage your identity inside MessageHub.</p>
          </div>
          <Button onClick={() => navigate('/')} className='h-10 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'>
            <ArrowLeft className='mr-2 h-4 w-4' />
            Back
          </Button>
        </header>

        <section className='grid flex-1 gap-6 p-5 lg:grid-cols-[320px_minmax(0,1fr)]'>
          <aside className='rounded-lg border border-slate-200 bg-slate-50 p-5'>
            <div className='relative mx-auto h-32 w-32'>
              <img
                src={selectedImage || authUser?.profilePic || '/avatar.png'}
                alt='Profile'
                className='h-32 w-32 rounded-lg object-cover shadow-sm'
              />
              <label htmlFor='avatar-upload' className='absolute -bottom-2 -right-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-slate-950 text-white shadow-sm hover:bg-slate-800'>
                {isUpdatingProfile ? <Loader2 className='h-5 w-5 animate-spin' /> : <CameraIcon className='h-5 w-5' />}
              </label>
              <Input
                type='file'
                id='avatar-upload'
                className='hidden'
                accept='image/jpeg,image/png,image/gif,image/webp'
                onChange={handleUploadProfile}
                disabled={isUpdatingProfile}
              />
            </div>
            <div className='mt-6 text-center'>
              <h2 className='text-lg font-semibold text-slate-950'>{authUser?.fullName}</h2>
              <p className='mt-1 text-sm text-slate-500'>{authUser?.email}</p>
              <p className='mt-4 text-xs leading-5 text-slate-500'>
                {isUpdatingProfile ? 'Uploading profile photo...' : 'Use a clear image so people can recognize you in conversations.'}
              </p>
            </div>
          </aside>

          <div className='space-y-6'>
            <section className='rounded-lg border border-slate-200 bg-white p-5'>
              <h3 className='text-sm font-semibold uppercase tracking-wide text-slate-500'>Account Details</h3>
              <div className='mt-5 grid gap-4 md:grid-cols-2'>
                <label className='block'>
                  <span className='mb-2 block text-sm font-medium text-slate-700'>Full name</span>
                  <div className='relative'>
                    <UserIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                    <Input value={authUser?.fullName ?? ''} disabled className='h-11 rounded-lg border-slate-200 bg-slate-50 pl-10 text-slate-600' />
                  </div>
                </label>
                <label className='block'>
                  <span className='mb-2 block text-sm font-medium text-slate-700'>Email</span>
                  <div className='relative'>
                    <MailIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400' />
                    <Input value={authUser?.email ?? ''} disabled className='h-11 rounded-lg border-slate-200 bg-slate-50 pl-10 text-slate-600' />
                  </div>
                </label>
              </div>
            </section>

            <section className='rounded-lg border border-slate-200 bg-white p-5'>
              <h3 className='text-sm font-semibold uppercase tracking-wide text-slate-500'>Status</h3>
              <div className='mt-5 grid gap-3 md:grid-cols-2'>
                <div className='rounded-lg border border-slate-200 bg-slate-50 p-4'>
                  <p className='text-sm text-slate-500'>Member since</p>
                  <p className='mt-1 font-semibold text-slate-950'>{authUser?.createdAt ? moment(authUser.createdAt).format('MMMM D, YYYY') : 'Unknown'}</p>
                </div>
                <div className='rounded-lg border border-emerald-200 bg-emerald-50 p-4'>
                  <div className='flex items-center gap-2 text-emerald-700'>
                    <ShieldCheck className='h-5 w-5' />
                    <p className='font-semibold'>Active account</p>
                  </div>
                  <p className='mt-1 text-sm text-emerald-700/80'>Realtime messaging is enabled.</p>
                </div>
              </div>
            </section>
          </div>
        </section>
      </div>
    </main>
  )
}

export default Profile
