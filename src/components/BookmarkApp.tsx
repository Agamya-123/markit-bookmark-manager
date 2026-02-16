'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Bookmark {
  id: string
  title: string
  url: string
  created_at: string
  user_id: string
  category?: string
  is_favorite?: boolean
  is_archived?: boolean
  archived_at?: string | null
}

export function BookmarkApp({ initialUser }: { initialUser?: any }) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [newBookmarkTitle, setNewBookmarkTitle] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [selectedCategory, setSelectedCategory] = useState<string>('') // Default empty for auto-detect
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null) // State for editing
  const [searchQuery, setSearchQuery] = useState('') // Search state
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid') // View mode state
  const [showNotifications, setShowNotifications] = useState(false) // Notifications state
  const [showUpgradeModal, setShowUpgradeModal] = useState(false) // Upgrade modal state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false) // Mobile menu state
  const [lastReadTime, setLastReadTime] = useState<Date>(new Date()) // Track when user last checked notifications
  const [mobileMenuId, setMobileMenuId] = useState<string | null>(null) // Track open mobile menu item

  const supabase = createClient()
  const router = useRouter()

  // Helper to determine category based on URL/Title (as a fallback)
  const getAutoCategory = (url: string, title?: string) => {
    const lower = (url + ' ' + (title || '')).toLowerCase()
    if (lower.includes('github') || lower.includes('stackoverflow') || lower.includes('linkedin') || lower.includes('docs') || lower.includes('jira')) return 'work'
    if (lower.includes('dribbble') || lower.includes('behance') || lower.includes('awwwards') || lower.includes('pinterest') || lower.includes('design')) return 'inspiration'
    if (lower.includes('youtube') || lower.includes('netflix') || lower.includes('twitch') || lower.includes('hulu')) return 'entertainment'
    if (lower.includes('recipe') || lower.includes('cook') || lower.includes('food') || lower.includes('kitchen')) return 'recipes'
    if (lower.includes('news') || lower.includes('article') || lower.includes('blog') || lower.includes('medium') || lower.includes('cnn') || lower.includes('bbc')) return 'news'
    return 'other'
  }

  // Helper to generate a consistent gradient class based on string
  const getGradientClass = (str: string) => {
    const hash = str.split('').reduce((acc, char) => char.charCodeAt(0) + ((acc << 5) - acc), 0)
    const gradients = [
      'bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500',
      'bg-gradient-to-br from-blue-400 via-teal-500 to-green-500',
      'bg-gradient-to-br from-red-500 via-orange-500 to-yellow-500',
      'bg-gradient-to-br from-emerald-500 via-green-600 to-teal-700',
      'bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-700',
      'bg-gradient-to-br from-fuchsia-500 via-pink-600 to-rose-600'
    ]
    return gradients[Math.abs(hash) % gradients.length]
  }

  // Helper to get screenshot URL (using a free screenshot API for demo)
  const getScreenshotUrl = (url: string) => {
    return `https://api.microlink.io?url=${encodeURIComponent(url)}&screenshot=true&meta=false&embed=screenshot.url`
  }

  useEffect(() => {
    const loadLastRead = () => {
      const saved = localStorage.getItem('markit_last_read')
      if (saved) setLastReadTime(new Date(saved))
      else {
        // If first time, set to yesterday so they see some recent activity as "new"
        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        setLastReadTime(yesterday)
      }
    }
    loadLastRead()

    const fetchBookmarks = async () => {
      const { data } = await supabase
        .from('bookmarks')
        .select('*')
        .order('created_at', { ascending: false })

      if (data) {
        // Use the stored category or fallback to auto-detection
        const processed = data.map(b => ({
          ...b,
          category: b.category || getAutoCategory(b.url, b.title),
          is_favorite: b.is_favorite || false,
          is_archived: b.is_archived || false,
          archived_at: b.archived_at || null
        }))
        setBookmarks(processed)
      }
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
          setBookmarks((prev) => {
            if (prev.some(b => b.id === payload.new.id)) return prev;
            const newBookmark = payload.new as Bookmark
            // Apply logic to ensure category is present
            const category = newBookmark.category || getAutoCategory(newBookmark.url, newBookmark.title)
            return [{ ...newBookmark, category }, ...prev]
          })
        } else if (payload.eventType === 'DELETE') {
          setBookmarks((prev) => prev.filter((b) => b.id !== payload.old.id))
        } else if (payload.eventType === 'UPDATE') {
          setBookmarks((prev) => prev.map((b) => {
            if (b.id === payload.new.id) {
              const updated = payload.new as Bookmark
              return { ...updated, category: updated.category || getAutoCategory(updated.url, updated.title) }
            }
            return b
          }))
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const addBookmark = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!urlInput) return

    setIsAdding(true)

    let formattedUrl = urlInput
    if (!/^https?:\/\//i.test(urlInput)) {
      formattedUrl = 'https://' + urlInput
    }

    const title = newBookmarkTitle || new URL(formattedUrl).hostname

    // Only use selectedCategory if it's not empty, otherwise auto-detect
    const category = selectedCategory !== '' ? selectedCategory : getAutoCategory(formattedUrl, title)

    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      if (editingBookmark) {
        // Optimistic Update for Edit
        setBookmarks(prev => prev.map(b => b.id === editingBookmark.id ? { ...b, title, url: formattedUrl, category } : b))

        try {
          await supabase.from('bookmarks').update({
            title,
            url: formattedUrl,
            category
          }).eq('id', editingBookmark.id)
        } catch (error) {
          console.error('Error updating bookmark:', error)
          alert('Failed to update bookmark')
        }
        setEditingBookmark(null)
      } else {
        // Optimistic Update for Add
        const optimisticId = Math.random().toString(36).substr(2, 9)
        const optimisticBookmark: Bookmark = {
          id: optimisticId,
          title,
          url: formattedUrl,
          user_id: user.id,
          created_at: new Date().toISOString(),
          category,
          is_favorite: false,
          is_archived: false,
          archived_at: null
        }

        setBookmarks(prev => [optimisticBookmark, ...prev])

        try {
          await supabase.from('bookmarks').insert({
            title,
            url: formattedUrl,
            user_id: user.id,
            category
          })
        } catch (error) {
          console.error('Error adding bookmark:', error)
          setBookmarks(prev => prev.filter(b => b.id !== optimisticId))
          alert('Failed to save bookmark')
        }
      }
      setShowAddModal(false)
      setUrlInput('')
      setNewBookmarkTitle('')
      setSelectedCategory('')
    }
    setIsAdding(false)
  }

  const deleteBookmark = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this bookmark?")) return;

    const previousBookmarks = [...bookmarks]
    setBookmarks(prev => prev.filter(b => b.id !== id))

    try {
      await supabase.from('bookmarks').delete().eq('id', id)
    } catch (error) {
      console.error('Error deleting bookmark:', error)
      setBookmarks(previousBookmarks)
    }
  }

  const toggleFavorite = async (id: string, currentStatus: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    // Optimistic
    setBookmarks(prev => prev.map(b => b.id === id ? { ...b, is_favorite: !currentStatus } : b))

    try {
      await supabase.from('bookmarks').update({ is_favorite: !currentStatus }).eq('id', id)
    } catch (error) {
      console.error('Error toggling favorite:', error)
      setBookmarks(prev => prev.map(b => b.id === id ? { ...b, is_favorite: currentStatus } : b))
    }
  }

  const toggleArchive = async (id: string, currentStatus: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    // Optimistic
    const now = new Date().toISOString()
    setBookmarks(prev => prev.map(b => b.id === id ? { ...b, is_archived: !currentStatus, archived_at: !currentStatus ? now : null } : b))

    try {
      await supabase.from('bookmarks').update({
        is_archived: !currentStatus,
        archived_at: !currentStatus ? now : null
      }).eq('id', id)
    } catch (error) {
      console.error('Error toggling archive:', error)
      setBookmarks(prev => prev.map(b => b.id === id ? { ...b, is_archived: currentStatus, archived_at: currentStatus ? b.archived_at : null } : b))
    }
  }

  const handleEditClick = (bookmark: Bookmark, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingBookmark(bookmark)
    setUrlInput(bookmark.url)
    setNewBookmarkTitle(bookmark.title)
    setSelectedCategory(bookmark.category || '')
    setShowAddModal(true)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.refresh()
  }

  const handleMarkAllRead = () => {
    const now = new Date()
    setLastReadTime(now)
    localStorage.setItem('markit_last_read', now.toISOString())
    setShowNotifications(false) // Optional: close on clear
  }

  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace('www.', '')
    } catch {
      return url
    }
  }

  const getFavicon = (url: string) => {
    try {
      return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=128`
    } catch {
      return `https://www.google.com/s2/favicons?domain=example.com`
    }
  }

  // Format relative time (e.g. "2 mins ago")
  const timeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (seconds < 60) return 'Just now'

    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`

    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`

    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`

    return date.toLocaleDateString()
  }

  // Search & Filter Logic
  const filteredBookmarks = bookmarks.filter(b => {
    // 1. Text Search Filter
    const searchLower = searchQuery.toLowerCase()
    const matchesSearch = b.title.toLowerCase().includes(searchLower) || b.url.toLowerCase().includes(searchLower)
    if (searchQuery && !matchesSearch) return false

    // 2. Category/Status Filter
    if (activeCategory === 'favorites') return b.is_favorite && !b.is_archived
    if (activeCategory === 'archive') return b.is_archived
    if (activeCategory === 'all') return !b.is_archived
    return b.category === activeCategory && !b.is_archived
  })

  // Recent activity excludes archived
  const recentActivity = bookmarks.filter(b => !b.is_archived).slice(0, 5)

  // Notification Logic: "New" if created after lastReadTime
  const notificationItems = bookmarks.filter(b => !b.is_archived).slice(0, 10) // Show last 10
  const unreadCount = notificationItems.filter(b => new Date(b.created_at) > lastReadTime).length

  return (
    <div className="bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-gray-100 overflow-hidden h-screen flex w-full relative">

      {/* Mobile Menu Backdrop (for card actions) */}
      {mobileMenuId && <div className="fixed inset-0 z-[25]" onClick={(e) => { e.stopPropagation(); setMobileMenuId(null); }}></div>}


      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}></div>
          <aside className="relative w-64 bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col animate-in slide-in-from-left duration-200">
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-white">
                  <span className="material-symbols-outlined text-[20px]">bookmarks</span>
                </div>
                <h1 className="text-xl font-bold tracking-tight text-foreground">MarkIt</h1>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="text-slate-500">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="px-4 mb-6">
              <button
                onClick={() => {
                  setEditingBookmark(null)
                  setUrlInput('')
                  setNewBookmarkTitle('')
                  setSelectedCategory('')
                  setShowAddModal(true)
                  setMobileMenuOpen(false)
                }}
                className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-primary/20"
              >
                <span className="material-symbols-outlined">add_circle</span>
                <span>Add New</span>
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 custom-scrollbar">
              <div className="space-y-1 mb-8">
                <p className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Library</p>
                <button onClick={() => { setActiveCategory('all'); setMobileMenuOpen(false) }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${activeCategory === 'all' ? 'bg-primary/10 text-primary' : 'text-slate-600 dark:text-slate-400'}`}><span className="material-symbols-outlined text-xl">all_inclusive</span><span className="text-sm">All Bookmarks</span></button>
                <button onClick={() => { setActiveCategory('favorites'); setMobileMenuOpen(false) }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${activeCategory === 'favorites' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-500' : 'text-slate-600 dark:text-slate-400'}`}><span className="material-symbols-outlined text-xl">star</span><span className="text-sm">Favorites</span></button>
                <button onClick={() => { setActiveCategory('archive'); setMobileMenuOpen(false) }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${activeCategory === 'archive' ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}><span className="material-symbols-outlined text-xl">archive</span><span className="text-sm">Archives</span></button>
              </div>
              <div className="space-y-1 mb-8">
                <div className="flex items-center justify-between px-2 mb-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">AI Collections</p>
                </div>
                {['work', 'inspiration', 'recipes', 'news', 'entertainment', 'other'].map(cat => (
                  <button key={cat} onClick={() => { setActiveCategory(cat); setMobileMenuOpen(false) }} className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors font-medium ${activeCategory === cat ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                    <div className="flex items-center gap-3">
                      <span className={`material-symbols-outlined text-xl ${cat === 'work' ? 'text-indigo-500' : cat === 'inspiration' ? 'text-amber-500' : cat === 'recipes' ? 'text-green-500' : cat === 'news' ? 'text-blue-500' : cat === 'entertainment' ? 'text-purple-500' : 'text-slate-500'}`}>{cat === 'work' ? 'work' : cat === 'inspiration' ? 'lightbulb' : cat === 'recipes' ? 'restaurant' : cat === 'news' ? 'newspaper' : cat === 'entertainment' ? 'movie' : 'grid_view'}</span>
                      <span className="text-sm capitalize">{cat}</span>
                    </div>
                    <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">{bookmarks.filter(b => b.category === cat && !b.is_archived).length}</span>
                  </button>
                ))}
              </div>
              <div className="mt-auto px-1 mb-4">
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Storage Usage</p>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mb-2">
                    <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min((bookmarks.length / 50) * 100, 100)}%` }}></div>
                  </div>
                  <p className="text-[10px] text-slate-500 mb-3">{bookmarks.length} / 50 Bookmarks</p>
                  <button onClick={() => { setShowUpgradeModal(true); setMobileMenuOpen(false) }} className="w-full py-2 text-[10px] font-black text-primary border border-primary/20 hover:bg-primary/5 rounded-lg transition-colors uppercase tracking-widest">Upgrade Space</button>
                </div>
              </div>
            </nav>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 mt-auto">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-slate-200 flex items-center justify-center text-primary font-bold text-lg">
                  {initialUser?.email?.[0].toUpperCase()}
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-bold truncate text-foreground">{initialUser?.email?.split('@')[0]}</p>
                  <p className="text-[10px] text-slate-500 font-medium">Free Plan</p>
                </div>
                <button onClick={handleSignOut} title="Sign Out">
                  <span className="material-symbols-outlined text-slate-400 cursor-pointer hover:text-red-500">logout</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Menu Backdrop - Action Menu Overlay */}
      {mobileMenuId && (
        <div className="fixed inset-0 z-50 md:hidden flex items-center justify-center p-4" onClick={() => setMobileMenuId(null)}>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm"></div>
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-white/20 dark:border-slate-700 shadow-2xl rounded-2xl p-2 flex flex-col gap-1 items-stretch animate-in fade-in zoom-in-95 duration-200 min-w-[200px]"
          >
            {filteredBookmarks.find(b => b.id === mobileMenuId) && (() => {
              const bookmark = filteredBookmarks.find(b => b.id === mobileMenuId)!;
              return (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleEditClick(bookmark, e); setMobileMenuId(null); }}
                    className="p-3 rounded-xl text-slate-500 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-3 justify-start"
                  >
                    <span className="material-symbols-outlined text-xl">edit</span>
                    <span className="text-sm font-medium">Edit</span>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleArchive(bookmark.id, !!bookmark.is_archived, e); setMobileMenuId(null); }}
                    className={`p-3 rounded-xl transition-colors flex items-center gap-3 justify-start ${bookmark.is_archived ? 'text-orange-500 bg-orange-50 dark:bg-orange-900/20' : 'text-slate-500 hover:text-orange-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  >
                    <span className="material-symbols-outlined text-xl">{bookmark.is_archived ? 'unarchive' : 'archive'}</span>
                    <span className="text-sm font-medium">{bookmark.is_archived ? 'Unarchive' : 'Archive'}</span>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(bookmark.id, !!bookmark.is_favorite, e); setMobileMenuId(null); }}
                    className={`p-3 rounded-xl transition-colors flex items-center gap-3 justify-start ${bookmark.is_favorite ? 'text-amber-500 bg-amber-50 dark:bg-amber-900/20' : 'text-slate-500 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  >
                    <span className={`material-symbols-outlined text-xl ${bookmark.is_favorite ? 'filled' : ''}`}>star</span>
                    <span className="text-sm font-medium">{bookmark.is_favorite ? 'Unfavorite' : 'Favorite'}</span>
                  </button>
                  <div className="w-full h-[1px] bg-slate-200 dark:bg-slate-700 my-1"></div>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteBookmark(bookmark.id, e); setMobileMenuId(null); }}
                    className="p-3 rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex items-center gap-3 justify-start"
                  >
                    <span className="material-symbols-outlined text-xl">delete</span>
                    <span className="text-sm font-medium">Delete</span>
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-64 flex-shrink-0 bg-white dark:bg-gray-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full hidden md:flex">
        <div className="p-6 flex items-center gap-3">
          <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-white">
            <span className="material-symbols-outlined text-[20px]">bookmarks</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">MarkIt</h1>
        </div>

        <div className="px-4 mb-6">
          <button
            onClick={() => {
              setEditingBookmark(null)
              setUrlInput('')
              setNewBookmarkTitle('')
              setSelectedCategory('')
              setShowAddModal(true)
            }}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-primary/20"
          >
            <span className="material-symbols-outlined">add_circle</span>
            <span>Add New</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 custom-scrollbar">
          <div className="space-y-1 mb-8">
            <p className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Library</p>
            <button
              onClick={() => setActiveCategory('all')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium cursor-pointer transition-colors ${activeCategory === 'all' ? 'bg-primary/10 text-primary' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <span className="material-symbols-outlined text-xl">all_inclusive</span>
              <span className="text-sm">All Bookmarks</span>
            </button>
            <button
              onClick={() => setActiveCategory('favorites')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium cursor-pointer transition-colors ${activeCategory === 'favorites' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-500' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <span className="material-symbols-outlined text-xl">star</span>
              <span className="text-sm">Favorites</span>
            </button>
            <button
              onClick={() => setActiveCategory('archive')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium cursor-pointer transition-colors ${activeCategory === 'archive' ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            >
              <span className="material-symbols-outlined text-xl">archive</span>
              <span className="text-sm">Archives</span>
            </button>
          </div>

          <div className="space-y-1 mb-8">
            <div className="flex items-center justify-between px-2 mb-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">AI Collections</p>
              <span className="material-symbols-outlined text-xs text-slate-400 cursor-pointer">auto_awesome</span>
            </div>

            {['work', 'inspiration', 'recipes', 'news', 'entertainment', 'other'].map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors font-medium cursor-pointer ${activeCategory === cat
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`material-symbols-outlined text-xl ${cat === 'work' ? 'text-indigo-500' :
                    cat === 'inspiration' ? 'text-amber-500' :
                      cat === 'recipes' ? 'text-green-500' :
                        cat === 'news' ? 'text-blue-500' :
                          cat === 'entertainment' ? 'text-purple-500' : 'text-slate-500'
                    }`}>
                    {cat === 'work' ? 'work' :
                      cat === 'inspiration' ? 'lightbulb' :
                        cat === 'recipes' ? 'restaurant' :
                          cat === 'news' ? 'newspaper' :
                            cat === 'entertainment' ? 'movie' : 'grid_view'}
                  </span>
                  <span className="text-sm capitalize">{cat}</span>
                </div>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                  {bookmarks.filter(b => b.category === cat && !b.is_archived).length}
                </span>
              </button>
            ))}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 mt-auto">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-slate-200 flex items-center justify-center text-primary font-bold text-lg">
              {initialUser?.email?.[0].toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold truncate text-foreground">{initialUser?.email?.split('@')[0]}</p>
              <p className="text-[10px] text-slate-500 font-medium">Free Plan</p>
            </div>
            <button onClick={handleSignOut} title="Sign Out">
              <span className="material-symbols-outlined text-slate-400 cursor-pointer hover:text-red-500">logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-background-light dark:bg-background-dark">
        {/* Header/Search Area */}
        <header className="h-16 flex-shrink-0 bg-white dark:bg-gray-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 md:px-8 z-20 sticky top-0">
          <div className="flex items-center gap-2 md:hidden mr-4">
            <button onClick={() => setMobileMenuOpen(true)} className="text-slate-500 p-2 -ml-2">
              <span className="material-symbols-outlined text-2xl">menu</span>
            </button>
          </div>
          <div className="flex-1 max-w-2xl">
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">search</span>
              <input
                className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-lg py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary focus:bg-white dark:focus:bg-slate-800 transition-all outline-none text-foreground"
                placeholder="Search your bookmarks..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-4 ml-8 relative">
            <button
              onClick={() => setViewMode(prev => prev === 'grid' ? 'list' : 'grid')}
              className={`flex items-center gap-1 p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'text-primary bg-primary/10' : 'text-slate-500 hover:text-primary'}`}
              title={viewMode === 'grid' ? "Switch to List View" : "Switch to Grid View"}
            >
              <span className="material-symbols-outlined">{viewMode === 'grid' ? 'view_list' : 'grid_view'}</span>
            </button>
            <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-700 mx-2"></div>

            {/* Notifications Button */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg relative"
              >
                <span className={`material-symbols-outlined ${showNotifications ? 'text-primary' : ''}`}>notifications</span>
                {unreadCount > 0 && <span className="absolute top-2 right-2 size-2 bg-red-500 border-2 border-white dark:border-gray-900 rounded-full animate-pulse"></span>}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-96 bg-white dark:bg-gray-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-200">
                  <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20 backdrop-blur-sm">
                    <div className="flex gap-2 items-center">
                      <h4 className="font-bold text-sm text-foreground">Notifications</h4>
                      {unreadCount > 0 && <span className="bg-primary text-white text-[10px] font-bold px-1.5 rounded-full">{unreadCount}</span>}
                    </div>
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[10px] font-bold text-primary hover:text-primary/80 uppercase tracking-wider"
                    >
                      Mark all as read
                    </button>
                  </div>
                  <div className="max-h-[24rem] overflow-y-auto">
                    {notificationItems.length > 0 ? (
                      notificationItems.map((b, i) => {
                        const isUnread = new Date(b.created_at) > lastReadTime
                        return (
                          <div key={i} className={`p-4 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex gap-3 ${isUnread ? 'bg-primary/5 dark:bg-primary/10' : ''}`}>
                            <div className={`mt-1 h-8 w-8 rounded-full flex-shrink-0 flex items-center justify-center ${isUnread ? 'bg-primary/20 text-primary' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                              <span className="material-symbols-outlined text-sm">bookmark_added</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-slate-800 dark:text-slate-200 leading-snug">
                                You added <span className="font-bold text-foreground">{b.title || 'a new bookmark'}</span> to <span className="text-primary">#{b.category || 'library'}</span>
                              </p>
                              <p className="text-[11px] text-slate-400 mt-1 font-medium">{timeAgo(b.created_at)}</p>
                            </div>
                            {isUnread && <div className="mt-2 h-2 w-2 rounded-full bg-primary shrink-0"></div>}
                          </div>
                        )
                      })
                    ) : (
                      <div className="p-8 text-center flex flex-col items-center justify-center text-slate-500">
                        <span className="material-symbols-outlined text-4xl mb-2 opacity-20">notifications_off</span>
                        <p className="text-sm">No notifications yet</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {activeCategory === 'favorites' ? 'Your Favorites' : activeCategory === 'archive' ? 'Archived Bookmarks' : activeCategory === 'all' ? 'Your Library' : activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1)}
                </h2>
                {activeCategory !== 'all' && (
                  <span className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-500">Filtered</span>
                )}
                {activeCategory === 'archive' && (
                  <span className="text-[10px] bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-2 py-1 rounded font-bold whitespace-nowrap">Auto-deleted after 15 days</span>
                )}
              </div>
              <div className="flex gap-2 self-start md:self-auto">
                <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1 rounded-full cursor-pointer whitespace-nowrap">Recently Added</span>
              </div>
            </div>

            {/* Quick Add/Edit Modal */}
            {showAddModal && (
              <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
                <div className="bg-white dark:bg-slate-900 rounded-xl p-6 w-full max-w-md shadow-2xl border border-white/10" onClick={(e) => e.stopPropagation()}>
                  <h3 className="text-lg font-bold mb-4 text-foreground">{editingBookmark ? 'Edit Bookmark' : 'Add New Bookmark'}</h3>
                  <form onSubmit={addBookmark} className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold uppercase text-slate-500">URL</label>
                      <input
                        type="text"
                        className="w-full mt-1 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg border-none focus:ring-2 focus:ring-primary text-foreground outline-none"
                        placeholder="https://example.com"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        autoFocus
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold uppercase text-slate-500">Title (Optional)</label>
                      <input
                        type="text"
                        className="w-full mt-1 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg border-none focus:ring-2 focus:ring-primary text-foreground"
                        placeholder="My Awesome Bookmark"
                        value={newBookmarkTitle}
                        onChange={(e) => setNewBookmarkTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold uppercase text-slate-500">Category</label>
                      <select
                        className="w-full mt-1 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg border-none focus:ring-2 focus:ring-primary text-foreground appearance-none"
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                      >
                        <option value="">Auto-Detect (AI)</option>
                        <option value="work">Work</option>
                        <option value="inspiration">Inspiration</option>
                        <option value="recipes">Recipes</option>
                        <option value="news">News</option>
                        <option value="entertainment">Entertainment</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div className="flex gap-2 justify-end mt-6">
                      <button
                        type="button"
                        onClick={() => setShowAddModal(false)}
                        className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isAdding}
                        className="px-6 py-2 text-sm bg-primary text-white rounded-lg font-bold hover:bg-primary/90 disabled:opacity-50"
                      >
                        {isAdding ? 'Saving...' : 'Save Bookmark'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Bookmark Grid / List */}
            <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6" : "flex flex-col gap-4"}>

              {/* Add New Placeholder - adapt for list view */}
              {activeCategory !== 'favorites' && activeCategory !== 'archive' && (
                <div
                  onClick={() => {
                    setEditingBookmark(null)
                    setUrlInput('')
                    setNewBookmarkTitle('')
                    setSelectedCategory('')
                    setShowAddModal(true)
                  }}
                  className={`group border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl flex flex-col items-center justify-center p-8 hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer ${viewMode === 'grid' ? 'h-48 md:min-h-[16rem]' : 'h-24 flex-row gap-4'}`}

                >
                  <div className="size-8 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 group-hover:text-primary group-hover:scale-110 transition-all">
                    <span className="material-symbols-outlined text-xl">add</span>
                  </div>
                  <div>
                    <p className="font-bold text-slate-400 group-hover:text-primary text-sm">New Bookmark</p>
                  </div>
                </div>
              )}

              {loading ? (
                <div className="col-span-full flex justify-center p-12">
                  <span className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></span>
                </div>
              ) : filteredBookmarks.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-500">
                  <span className="material-symbols-outlined text-4xl mb-2 opacity-50">search_off</span>
                  <p>No bookmarks found matching your search.</p>
                </div>
              ) : filteredBookmarks.map((bookmark) => (
                <div
                  key={bookmark.id}
                  onClick={() => window.open(bookmark.url, '_blank')}
                  className={`group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all cursor-pointer flex ${viewMode === 'grid' ? 'flex-col h-64 hover:-translate-y-1' : 'flex-row h-24 items-center hover:translate-x-1'}`}
                >
                  <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 group ${viewMode === 'grid' ? 'h-32 w-full' : 'h-full w-32 flex-shrink-0'}`}>
                    {/* Actual Screenshot/Banner */}
                    <img
                      src={getScreenshotUrl(bookmark.url)}
                      alt={bookmark.title}
                      className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${bookmark.is_archived ? 'grayscale' : ''}`}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                        (e.target as HTMLImageElement).parentElement!.classList.add(...getGradientClass(bookmark.title + bookmark.url).split(' '));
                      }}
                    />

                    {/* Gradient Fallback */}
                    <div className={`absolute inset-0 flex items-center justify-center z-0 ${getGradientClass(bookmark.title || bookmark.url)} ${bookmark.is_archived ? 'grayscale' : ''}`} style={{ display: 'none' }}>
                      <span className="material-symbols-outlined text-white opacity-90 drop-shadow-md text-3xl">image</span>
                    </div>


                    {/* Top Right Action Buttons */}
                    <div className={`absolute z-30 flex flex-col gap-2 ${viewMode === 'list' ? 'top-2 left-2 items-start md:hidden' : 'top-3 right-3 items-end'}`}>
                      {/* Mobile Trigger Button */}
                      <button
                        onClick={(e) => { e.stopPropagation(); setMobileMenuId(mobileMenuId === bookmark.id ? null : bookmark.id); }}
                        className="md:hidden size-8 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center transition-all hover:bg-black/60"
                      >
                        <span className="material-symbols-outlined text-[20px]">more_vert</span>
                      </button>

                      {/* Desktop Hover Menu (Grid View) */}
                      {viewMode === 'grid' && (
                        <div className="hidden md:flex md:opacity-0 md:group-hover:opacity-100 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-white/20 dark:border-slate-700 shadow-lg rounded-full p-1 gap-1 items-center transition-all">
                          <button onClick={(e) => { e.stopPropagation(); handleEditClick(bookmark, e); }} className="p-1.5 rounded-full text-slate-500 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" title="Edit">
                            <span className="material-symbols-outlined text-lg">edit</span>
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); toggleArchive(bookmark.id, !!bookmark.is_archived, e); }} className={`p-1.5 rounded-full transition-colors ${bookmark.is_archived ? 'text-orange-500 bg-orange-50 dark:bg-orange-900/20' : 'text-slate-500 hover:text-orange-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`} title={bookmark.is_archived ? "Unarchive" : "Archive"}>
                            <span className="material-symbols-outlined text-lg">{bookmark.is_archived ? 'unarchive' : 'archive'}</span>
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); toggleFavorite(bookmark.id, !!bookmark.is_favorite, e); }} className={`p-1.5 rounded-full transition-colors ${bookmark.is_favorite ? 'text-amber-500 bg-amber-50 dark:bg-amber-900/20' : 'text-slate-500 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`} title={bookmark.is_favorite ? "Remove from Favorites" : "Add to Favorites"}>
                            <span className={`material-symbols-outlined text-lg ${bookmark.is_favorite ? 'filled' : ''}`}>star</span>
                          </button>
                          <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-700 mx-0.5"></div>
                          <button onClick={(e) => { e.stopPropagation(); deleteBookmark(bookmark.id, e); }} className="p-1.5 rounded-full text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
                            <span className="material-symbols-outlined text-lg">delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex flex-col flex-1 min-w-0 justify-center">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className={`font-bold text-slate-900 dark:text-white line-clamp-1 truncate ${bookmark.is_archived ? 'line-through text-slate-400' : ''}`}>{bookmark.title || getDomain(bookmark.url)}</h3>
                    </div>

                    <p className="text-xs text-slate-400 mb-2 truncate">{getDomain(bookmark.url)}</p>

                    <div className="flex items-center justify-between mt-auto">
                      <div className="flex gap-1.5 ">
                        <span className="text-[10px] font-bold text-primary dark:text-primary bg-primary/10 dark:bg-primary/20 px-2 py-0.5 rounded uppercase tracking-wider">#Bookmark</span>
                        {bookmark.category && bookmark.category !== 'other' && (
                          <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded uppercase tracking-wider">#{bookmark.category}</span>
                        )}
                      </div>

                      {/* List View Actions (Desktop Only) */}
                      {viewMode === 'list' && (
                        <div className="hidden md:flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-100 dark:bg-slate-800 rounded-lg p-1" onClick={(e) => e.stopPropagation()}>
                          <button onClick={(e) => handleEditClick(bookmark, e)} className="p-1 hover:text-blue-500 text-slate-400 transition-colors" title="Edit"><span className="material-symbols-outlined text-lg">edit</span></button>
                          <button onClick={(e) => toggleArchive(bookmark.id, !!bookmark.is_archived, e)} className={`p-1 transition-colors ${bookmark.is_archived ? 'text-orange-500' : 'text-slate-400 hover:text-orange-500'}`} title={bookmark.is_archived ? 'Unarchive' : 'Archive'}><span className="material-symbols-outlined text-lg">{bookmark.is_archived ? 'unarchive' : 'archive'}</span></button>
                          <button onClick={(e) => toggleFavorite(bookmark.id, !!bookmark.is_favorite, e)} className={`p-1 transition-colors ${bookmark.is_favorite ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'}`} title={bookmark.is_favorite ? 'Unfavorite' : 'Favorite'}><span className={`material-symbols-outlined text-lg ${bookmark.is_favorite ? 'filled' : ''}`}>star</span></button>
                          <button onClick={(e) => deleteBookmark(bookmark.id, e)} className="p-1 hover:text-red-500 text-slate-400 transition-colors" title="Delete"><span className="material-symbols-outlined text-lg">delete</span></button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <aside className="w-80 flex-shrink-0 bg-white dark:bg-gray-900 border-l border-slate-200 dark:border-slate-800 h-full hidden xl:flex flex-col">
        <div className="p-6">
          {/* ... Discovery Section ... */}
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-6">Discovery</h3>

          <div className="mb-10">
            <div className="flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-primary text-lg">history</span>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recent Activity</p>
            </div>
            {notificationItems.length > 0 ? (
              <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-[1px] before:bg-slate-100 dark:before:bg-slate-800">
                {notificationItems.slice(0, 3).map((mark, i) => (
                  <div key={i} className="relative pl-10">
                    <div className="absolute left-0 top-1 size-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full flex items-center justify-center z-10 shadow-sm">
                      <span className="material-symbols-outlined text-sm text-primary">add_link</span>
                    </div>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-300">Saved <span className="font-bold">{mark.title || 'a bookmark'}</span></p>
                    <p className="text-[10px] text-slate-400 mt-1">{new Date(mark.created_at).toLocaleTimeString()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No recent activity.</p>
            )}
          </div>

          {/* Storage Info */}
          <div className="mt-12 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Storage Usage</p>
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mb-2">
              <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min((bookmarks.length / 50) * 100, 100)}%` }}></div>
            </div>
            <p className="text-[10px] text-slate-500">{bookmarks.length} / 50 Bookmarks ({Math.min((bookmarks.length / 50) * 100, 100).toFixed(0)}%)</p>
            <button
              onClick={() => setShowUpgradeModal(true)}
              className="w-full mt-4 py-2 text-[10px] font-black text-primary border border-primary/20 hover:bg-primary/5 rounded-lg transition-colors uppercase tracking-widest"
            >
              Upgrade Space
            </button>
          </div>
        </div>
      </aside>

      {/* Upgrade Modal */}
      {
        showUpgradeModal && (
          <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-[#0f1016] border border-white/10 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="fixed md:absolute top-4 right-4 p-2 bg-slate-800/80 hover:bg-slate-700 text-white rounded-full transition-colors z-[110] backdrop-blur-md shadow-lg border border-white/10"
              >
                <span className="material-symbols-outlined font-bold">close</span>
              </button>

              <div className="p-6 md:p-12 text-center">
                <h2 className="text-2xl md:text-3xl font-black text-white mb-2 md:mb-4">Simple, Transparent Pricing</h2>
                <p className="text-slate-400 text-sm md:text-base mb-8 md:mb-12 max-w-2xl mx-auto">Start for free and store up to 50 bookmarks. Upgrade only when you need more space.</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 max-w-3xl mx-auto">
                  <div className="border border-primary/50 bg-primary/5 rounded-2xl p-6 md:p-8 flex flex-col items-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-primary text-white text-[10px] md:text-xs font-bold px-3 py-1 rounded-bl-xl">POPULAR</div>
                    <h3 className="text-lg md:text-xl font-bold text-white mb-2">Personal</h3>
                    <div className="text-3xl md:text-4xl font-black text-white mb-2">$0</div>
                    <p className="text-slate-400 text-xs md:text-sm mb-4 md:mb-6">Forever free for individuals</p>
                    <ul className="space-y-2 md:space-y-3 text-left w-full mb-6 md:mb-8">
                      <li className="flex items-center gap-2 text-sm text-slate-300">
                        <span className="material-symbols-outlined text-primary text-xs md:text-sm">check</span>
                        <span className="text-xs md:text-sm">50 Bookmarks Limit</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm text-slate-300">
                        <span className="material-symbols-outlined text-primary text-xs md:text-sm">check</span>
                        <span className="text-xs md:text-sm">Real-time Sync</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm text-slate-300">
                        <span className="material-symbols-outlined text-primary text-xs md:text-sm">check</span>
                        <span className="text-xs md:text-sm">Auto-Categorization</span>
                      </li>
                    </ul>
                    <button className="mt-auto w-full bg-primary hover:bg-primary/90 text-white text-sm font-bold py-2 md:py-3 rounded-xl transition-colors">Current Plan</button>
                  </div>

                  <div className="border border-white/10 bg-white/5 rounded-2xl p-6 md:p-8 flex flex-col items-center">
                    <h3 className="text-lg md:text-xl font-bold text-white mb-2">Pro</h3>
                    <div className="text-3xl md:text-4xl font-black text-white mb-2">$5<span className="text-base md:text-lg text-slate-500 font-normal">/mo</span></div>
                    <p className="text-slate-400 text-xs md:text-sm mb-4 md:mb-6">For power users</p>
                    <ul className="space-y-2 md:space-y-3 text-left w-full mb-6 md:mb-8">
                      <li className="flex items-center gap-2 text-sm text-slate-300">
                        <span className="material-symbols-outlined text-primary text-xs md:text-sm">check</span>
                        <span className="text-xs md:text-sm">Unlimited Bookmarks</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm text-slate-300">
                        <span className="material-symbols-outlined text-primary text-xs md:text-sm">check</span>
                        <span className="text-xs md:text-sm">Priority Support</span>
                      </li>
                      <li className="flex items-center gap-2 text-sm text-slate-300">
                        <span className="material-symbols-outlined text-primary text-xs md:text-sm">check</span>
                        <span className="text-xs md:text-sm">Advanced AI Analysis</span>
                      </li>
                    </ul>
                    <button className="mt-auto w-full border border-white/20 hover:bg-white/10 text-white text-sm font-bold py-2 md:py-3 rounded-xl transition-colors"
                      onClick={() => alert("Pro plan coming soon!")}
                    >
                      Upgrade Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      }
    </div >
  )
}
