'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Notification = {
  id: string
  title: string
  message: string
  link: string
  is_read: boolean
  created_at: string
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10)
      setNotifications(data || [])
    }
    load()
  }, [])

  async function markAllRead() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false)
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => {
          setOpen(!open)
          if (!open && unreadCount > 0) markAllRead()
        }}
        aria-label="Notifications"
        style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', fontSize: 20 }}
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: -4, right: -4, background: '#DC2626', color: 'white',
            fontSize: 10, fontWeight: 700, borderRadius: 999, padding: '2px 6px', minWidth: 16, textAlign: 'center',
          }}>
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute', right: 0, top: 36, width: 'min(320px, 85vw)', background: 'white',
          border: '1px solid var(--osc-border)', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
          zIndex: 100, maxHeight: 400, overflowY: 'auto',
        }}>
          <div style={{ padding: 16, borderBottom: '1px solid var(--osc-border)', fontWeight: 700, fontSize: 14 }}>
            Notifications
          </div>
          {notifications.length === 0 && (
            <p style={{ padding: 16, color: 'var(--osc-gray)', fontSize: 13 }}>No notifications yet.</p>
          )}
          {notifications.map((n) => (
            <a key={n.id} href={n.link} style={{
              display: 'block', padding: 14, borderBottom: '1px solid var(--osc-border)',
              background: n.is_read ? 'white' : '#EFF6FF',
            }}>
              <p style={{ fontWeight: 600, fontSize: 13 }}>{n.title}</p>
              <p style={{ color: 'var(--osc-gray)', fontSize: 12, marginTop: 2 }}>{n.message}</p>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}