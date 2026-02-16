import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { BookmarkApp } from '@/components/BookmarkApp'

export default async function Index() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return redirect('/login')
  }

  return <BookmarkApp initialUser={user} />
}
