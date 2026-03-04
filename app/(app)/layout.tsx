import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AppNav from '@/components/AppNav'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('username, profile_image')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-cinema-black">
      <AppNav username={profile?.username ?? ''} profileImage={profile?.profile_image ?? null} />
      <main className="pb-24 pt-14">
        {children}
      </main>
    </div>
  )
}
