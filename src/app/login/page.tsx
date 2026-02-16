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
        <div className="bg-[#0f1016] font-display text-white antialiased min-h-screen selection:bg-primary/30 scroll-smooth">
            {/* Navbar */}
            <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#0f1016]/80 backdrop-blur-md">
                <div className="flex h-16 w-full items-center justify-between px-6 lg:px-12">
                    <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                            <span className="material-symbols-outlined text-[20px]">bookmark_manager</span>
                        </div>
                        <span className="text-xl font-black tracking-tight text-white">MarkIt</span>
                    </div>
                    <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
                        <a href="#features" className="hover:text-white transition-colors cursor-pointer">Features</a>
                        <a href="#pricing" className="hover:text-white transition-colors cursor-pointer">Pricing</a>
                        <a href="#security" className="hover:text-white transition-colors cursor-pointer">Security</a>
                    </div>
                </div>
            </nav>

            <main className="relative pt-16">
                {/* Background Decorations */}
                <div className="absolute inset-0 -z-10 h-full w-full bg-[#0f1016]">
                    <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-transparent opacity-40"></div>
                    <div className="absolute right-0 top-0 h-[500px] w-[500px] bg-primary/5 blur-[120px] rounded-full"></div>
                    <div className="absolute left-0 bottom-0 h-[500px] w-[500px] bg-indigo-500/5 blur-[120px] rounded-full"></div>
                </div>

                {/* Hero Section */}
                <section className="flex min-h-[90vh] flex-col items-center justify-center px-6 text-center relative overflow-hidden">
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-1000 relative z-10">
                        <div className="mb-8 mt-5 inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary shadow-lg shadow-primary/5 hover:bg-white/10 transition-colors cursor-default">
                            <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                            Smart Bookmarking for the Modern Web
                        </div>
                        <h1 className="mx-auto max-w-5xl text-5xl font-black leading-[1.1] tracking-tight text-white sm:text-7xl lg:text-8xl mb-8 drop-shadow-sm">
                            Save anything. <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-400">Organize everything.</span>
                        </h1>
                        <p className="mx-auto max-w-2xl text-lg leading-relaxed text-slate-400 sm:text-xl mb-12">
                            The simplest way to manage your bookmarks in real-time. <br className="hidden sm:block" />
                            Secure, private, and always in sync across all your devices.
                        </p>
                        <div className="flex flex-col items-center justify-center gap-5">
                            {/* Google Sign In Button */}
                            <GoogleButton />
                            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">No credit card required • Free forever</p>
                        </div>
                    </div>

                    {/* Preview/Abstract UI */}
                    <div className="mt-24 w-full max-w-6xl relative z-10 perspective-1000">
                        <div className="rounded-xl border border-white/10 bg-[#161821] p-2 shadow-2xl shadow-primary/10 rotate-x-12 transform-gpu transition-all hover:rotate-0 hover:scale-[1.02] duration-700">
                            <div className="aspect-video overflow-hidden rounded-lg bg-[#0f1016] border border-white/5 relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent"></div>
                                <div className="flex h-full w-full flex-col">
                                    {/* Mockup Header */}
                                    <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3 bg-white/5">
                                        <div className="h-3 w-3 rounded-full bg-[#ff5f56]"></div>
                                        <div className="h-3 w-3 rounded-full bg-[#ffbd2e]"></div>
                                        <div className="h-3 w-3 rounded-full bg-[#27c93f]"></div>
                                        <div className="ml-4 h-6 w-1/3 rounded bg-white/5"></div>
                                    </div>
                                    {/* Mockup Content */}
                                    <div className="flex flex-1 overflow-hidden relative">
                                        <div className="w-56 border-r border-white/5 p-4 hidden sm:block bg-[#12131a]">
                                            <div className="space-y-4">
                                                <div className="h-4 w-full rounded bg-primary/20"></div>
                                                <div className="h-4 w-3/4 rounded bg-white/5"></div>
                                                <div className="h-4 w-4/5 rounded bg-white/5"></div>
                                                <div className="h-4 w-full rounded bg-white/5"></div>
                                            </div>
                                        </div>
                                        <div className="flex-1 p-8 bg-[#0f1016]">
                                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
                                                {[...Array(6)].map((_, i) => (
                                                    <div key={i} className={`h-40 rounded-xl bg-[#161821] border border-white/5 p-4 shadow-lg ${i > 3 ? 'hidden sm:block' : ''}`}>
                                                        <div className={`h-20 w-full rounded-lg mb-4 opacity-50 bg-gradient-to-br ${i % 2 === 0 ? 'from-primary/20 to-purple-500/20' : 'from-blue-500/20 to-teal-500/20'}`}></div>
                                                        <div className="h-3 w-3/4 rounded bg-white/10 mb-2"></div>
                                                        <div className="h-2 w-1/2 rounded bg-white/5"></div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Features Section */}
                <section id="features" className="border-t border-white/5 bg-[#12131a] py-24 relative z-20">
                    <div className="mx-auto max-w-7xl px-6 lg:px-12">
                        <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
                            <div className="group flex flex-col items-start gap-4 p-6 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20 text-primary group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined">sync</span>
                                </div>
                                <h3 className="text-xl font-bold text-white">Real-time Sync</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">Your bookmarks are available instantly across all your devices, browsers, and mobile apps without refreshing.</p>
                            </div>
                            
                            {/* Security Section (linked via Features) */}
                            <div id="security" className="group flex flex-col items-start gap-4 p-6 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors scroll-mt-24">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20 text-primary group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined">shield_person</span>
                                </div>
                                <h3 className="text-xl font-bold text-white">Privacy First</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">End-to-end encryption for your private bookmarks. We never track your browsing behavior or sell your data.</p>
                            </div>

                            <div className="group flex flex-col items-start gap-4 p-6 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20 text-primary group-hover:scale-110 transition-transform">
                                    <span className="material-symbols-outlined">label</span>
                                </div>
                                <h3 className="text-xl font-bold text-white">Smart Tagging</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">Auto-categorization powered by AI helps you find what you need without manual sorting or organization.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Pricing Section */}
                <section id="pricing" className="bg-[#0f1016] py-24 relative z-20 border-t border-white/5 scroll-mt-24">
                    <div className="mx-auto max-w-7xl px-6 lg:px-12 text-center">
                        <h2 className="text-3xl font-black text-white mb-6">Simple, Transparent Pricing</h2>
                        <p className="text-slate-400 mb-12 max-w-2xl mx-auto">Start for free and store up to 50 bookmarks. Upgrade only when you need more space.</p>
                        
                        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                             <div className="border border-primary/50 bg-primary/5 rounded-2xl p-8 flex flex-col items-center relative overflow-hidden">
                                <div className="absolute top-0 right-0 bg-primary text-white text-xs font-bold px-3 py-1 rounded-bl-xl">POPULAR</div>
                                <h3 className="text-xl font-bold text-white mb-2">Personal</h3>
                                <div className="text-4xl font-black text-white mb-2">$0</div>
                                <p className="text-slate-400 text-sm mb-6">Forever free for individuals</p>
                                <ul className="space-y-3 text-left w-full mb-8">
                                    <li className="flex items-center gap-2 text-sm text-slate-300">
                                        <span className="material-symbols-outlined text-primary text-sm">check</span>
                                        50 Bookmarks Limit
                                    </li>
                                    <li className="flex items-center gap-2 text-sm text-slate-300">
                                        <span className="material-symbols-outlined text-primary text-sm">check</span>
                                        Real-time Sync
                                    </li>
                                    <li className="flex items-center gap-2 text-sm text-slate-300">
                                        <span className="material-symbols-outlined text-primary text-sm">check</span>
                                        Auto-Categorization
                                    </li>
                                </ul>
                                <button className="mt-auto w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 rounded-xl transition-colors">Start Free</button>
                             </div>

                             <div className="border border-white/10 bg-white/5 rounded-2xl p-8 flex flex-col items-center opacity-75">
                                <h3 className="text-xl font-bold text-white mb-2">Pro</h3>
                                <div className="text-4xl font-black text-white mb-2">$5<span className="text-lg text-slate-500 font-normal">/mo</span></div>
                                <p className="text-slate-400 text-sm mb-6">For power users</p>
                                <ul className="space-y-3 text-left w-full mb-8">
                                    <li className="flex items-center gap-2 text-sm text-slate-300">
                                        <span className="material-symbols-outlined text-primary text-sm">check</span>
                                        Unlimited Bookmarks
                                    </li>
                                    <li className="flex items-center gap-2 text-sm text-slate-300">
                                        <span className="material-symbols-outlined text-primary text-sm">check</span>
                                        Priority Support
                                    </li>
                                     <li className="flex items-center gap-2 text-sm text-slate-300">
                                        <span className="material-symbols-outlined text-primary text-sm">check</span>
                                        Advanced Analytics
                                    </li>
                                </ul>
                                <button className="mt-auto w-full bg-white/10 hover:bg-white/20 text-white font-bold py-3 rounded-xl transition-colors">Coming Soon</button>
                             </div>
                        </div>
                    </div>
                </section>

            </main>

            {/* Footer */}
            <footer className="border-t border-white/5 bg-[#0f1016] py-12 relative z-20">
                <div className="w-full px-6 lg:px-12">
                    <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
                        <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded bg-primary text-white">
                                <span className="material-symbols-outlined text-[14px]">bookmark_manager</span>
                            </div>
                            <span className="font-bold tracking-tight text-white">MarkIt</span>
                        </div>
                        <div className="flex gap-8 text-sm text-slate-400">
                            <a className="hover:text-primary transition-colors cursor-pointer">Privacy Policy</a>
                            <a className="hover:text-primary transition-colors cursor-pointer">Terms of Service</a>
                            <a className="hover:text-primary transition-colors cursor-pointer">Contact</a>
                            <a className="hover:text-primary transition-colors cursor-pointer">Twitter</a>
                        </div>
                        <p className="text-sm text-slate-500">© 2024 MarkIt Inc.</p>
                    </div>
                </div>
            </footer>
        </div>
    )
}
