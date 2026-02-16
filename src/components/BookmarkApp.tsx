'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import { Plus, Trash2, Globe, LogOut, Loader2, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'

interface Bookmark {
  id: string
  title: string
  url: string
  created_at: string
  user_id: string
}

export function BookmarkApp({ initialUser }: { initialUser?: any }) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const fetchBookmarks = async () => {
      const { data } = await supabase
        .from('bookmarks')
        .select('*')
        .order('created_at', { ascending: false })

      if (data) setBookmarks(data)
      setLoading(false)
    }

    fetchBookmarks()

    const channel = supabase
      .channel('realtime bookmarks')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'bookmarks'
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setBookmarks((prev) => [payload.new as Bookmark, ...prev])
        } else if (payload.eventType === 'DELETE') {
          setBookmarks((prev) => prev.filter((b) => b.id !== payload.old.id))
        } else if (payload.eventType === 'UPDATE') {
           setBookmarks((prev) => prev.map((b) => b.id === payload.new.id ? payload.new as Bookmark : b))
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const addBookmark = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !url) return

    setIsAdding(true)
    
    // Validate URL
    let formattedUrl = url
    if (!/^https?:\/\//i.test(url)) {
        formattedUrl = 'https://' + url
    }

    const { data: { user } } = await supabase.auth.getUser()
    
    if (user) {
         try {
             await supabase.from('bookmarks').insert({
                title,
                url: formattedUrl,
                user_id: user.id
             })
             // Clear form immediately for better UX, list updates via Realtime
             setTitle('')
             setUrl('')
         } catch (error) {
             console.error('Error adding bookmark:', error)
         }
    }
    setIsAdding(false)
  }

  const deleteBookmark = async (id: string) => {
    try {
        await supabase.from('bookmarks').delete().eq('id', id)
    } catch (error) {
        console.error('Error deleting bookmark:', error)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans selection:bg-indigo-500/30">
      {/* Navbar */}
      <nav className="border-b border-white/10 bg-black/20 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-500 p-2 rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-600">
               <Globe className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
              Bookmarks
            </h1>
          </div>
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors px-3 py-1.5 rounded-full hover:bg-white/5"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-8">
        
        {/* Add Bookmark Form */}
        <div className="mb-12">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm shadow-xl shadow-black/20">
                <h2 className="text-lg font-semibold mb-4 text-gray-200">Add New Bookmark</h2>
                <form onSubmit={addBookmark} className="flex flex-col md:flex-row gap-4">
                    <input 
                        type="text" 
                        placeholder="Title (e.g. My Portfolio)" 
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="flex-1 bg-black/20 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-gray-600 text-sm"
                        required
                    />
                    <input 
                        type="text" 
                        placeholder="URL (e.g. portfolio.com)" 
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        className="flex-1 bg-black/20 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-gray-600 text-sm"
                        required
                    />
                    <button 
                        type="submit" 
                        disabled={isAdding}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-medium transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-w-[120px] shadow-lg shadow-indigo-500/20"
                    >
                        {isAdding ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Plus className="w-5 h-5" /> Add</>}
                    </button>
                </form>
            </div>
        </div>

        {/* Bookmarks List */}
        <div className="space-y-4">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-4 px-2">Your Collection</h3>
            
            {loading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                </div>
            ) : bookmarks.length === 0 ? (
                <div className="text-center py-12 text-gray-500 bg-white/5 rounded-2xl border border-white/5 border-dashed">
                    <p>No bookmarks yet. Add your first one above!</p>
                </div>
            ) : (
                <div className="grid gap-3">
                    <AnimatePresence mode="popLayout">
                        {bookmarks.map((bookmark) => (
                            <motion.div 
                                key={bookmark.id}
                                layout
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="group bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-4 flex items-center justify-between transition-all backdrop-blur-md"
                            >
                                <div className="flex items-center gap-4 overflow-hidden">
                                     <div className="bg-indigo-500/10 p-2.5 rounded-lg shrink-0">
                                        <Globe className="w-5 h-5 text-indigo-400" />
                                     </div>
                                     <div className="min-w-0">
                                         <h4 className="font-medium text-gray-200 truncate pr-4">{bookmark.title}</h4>
                                         <a 
                                            href={bookmark.url} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="text-xs text-gray-500 hover:text-indigo-400 transition-colors truncate block flex items-center gap-1"
                                         >
                                            {bookmark.url}
                                            <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                         </a>
                                     </div>
                                </div>
                                <button 
                                    onClick={() => deleteBookmark(bookmark.id)}
                                    className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                                    title="Delete bookmark"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </div>
      </main>
    </div>
  )
}
