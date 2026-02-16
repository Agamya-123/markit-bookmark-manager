import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { GoogleButton } from '@/components/GoogleButton'

export default async function LoginPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
        redirect('/')
    }

    return (
        <div className="flex-1 flex flex-col justify-center gap-10 items-center min-h-screen bg-gray-950 text-white selection:bg-indigo-500/30 overflow-hidden relative">

            {/* Background Elements */}
            <div className="absolute top-20 left-20 w-72 h-72 bg-purple-500/20 rounded-full blur-[100px]"></div>
            <div className="absolute bottom-20 right-20 w-72 h-72 bg-indigo-500/20 rounded-full blur-[100px]"></div>

            <div className="z-10 flex flex-col items-center text-center space-y-6 px-4">
                <div className="bg-white/5 p-5 rounded-3xl backdrop-blur-xl border border-white/10 shadow-2xl ring-1 ring-white/10">
                    <svg className="w-12 h-12 text-indigo-400 drop-shadow-[0_0_15px_rgba(129,140,248,0.5)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                </div>
                <div className="space-y-2">
                    <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-white drop-shadow-sm">
                        Smart Bookmarks
                    </h1>
                    <p className="text-lg text-gray-400 max-w-sm mx-auto leading-relaxed">
                        Curate your corner of the internet. Private, secure, and synced in real-time.
                    </p>
                </div>
            </div>

            <div className="z-10 w-full max-w-sm px-8">
                <GoogleButton />
            </div>

            <div className="absolute bottom-6 text-xs text-gray-600">
                Protected by Supabase Auth
            </div>
        </div>
    )
}
