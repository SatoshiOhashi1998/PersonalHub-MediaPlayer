import { useCallback, useEffect, useMemo, useState } from 'react'
import { commentApi } from '../../../services/api/commentApi.js'
import { youtubeCommentApi } from '../../../services/api/youtubeCommentApi.js'

export function useComments(mediaId, mediaType) {
  const [comments, setComments] = useState([])
  const [youtubeComments, setYoutubeComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [sourceFilter, setSourceFilter] = useState('all')
  const [youtubeOrder, setYoutubeOrder] = useState('relevance')
  const [nextPageToken, setNextPageToken] = useState(null)
  const [repliesByComment, setRepliesByComment] = useState({})
  const [expandedReplies, setExpandedReplies] = useState({})

  const isYouTube = mediaType === 'youtube'

  const fetchLocalComments = useCallback(async () => {
    if (!mediaId) return
    const data = await commentApi.list(mediaId)
    setComments(data.map((comment) => ({
      ...comment,
      source: 'local',
      content: comment.content,
      created_at: comment.created_at,
    })))
  }, [mediaId])

  const fetchYouTubeComments = useCallback(async ({ reset = true, pageToken } = {}) => {
    if (!mediaId || !isYouTube) return
    const result = await youtubeCommentApi.list(mediaId, {
      order: youtubeOrder,
      pageToken,
    })
    const mapped = (result.items || []).map((comment) => ({
      ...comment,
      source: 'youtube',
      content: comment.text_display || comment.text_original || '',
      created_at: comment.published_at,
      media_type: 'YouTube',
      reply_count: Number(comment.total_reply_count || 0),
    }))
    setYoutubeComments((current) => reset ? mapped : [...current, ...mapped])
    setNextPageToken(result.pagination?.next_page_token || null)
  }, [mediaId, isYouTube, youtubeOrder])

  const fetchComments = useCallback(async () => {
    if (!mediaId) return
    setLoading(true)
    setError(null)
    try {
      await fetchLocalComments()
      if (isYouTube) await fetchYouTubeComments({ reset: true })
    } catch (fetchError) {
      console.error('コメント取得失敗:', fetchError)
      setError('コメントの取得に失敗しました。')
    } finally {
      setLoading(false)
    }
  }, [mediaId, fetchLocalComments, fetchYouTubeComments, isYouTube])

  useEffect(() => {
    setComments([])
    setYoutubeComments([])
    setRepliesByComment({})
    setExpandedReplies({})
    setNextPageToken(null)
    setError(null)
    fetchComments()
  }, [fetchComments])

  const loadMore = async () => {
    if (!nextPageToken || loadingMore) return
    setLoadingMore(true)
    try {
      await fetchYouTubeComments({ reset: false, pageToken: nextPageToken })
    } catch (loadError) {
      console.error('YouTubeコメントの追加取得に失敗しました:', loadError)
      setError('YouTubeコメントの追加取得に失敗しました。')
    } finally {
      setLoadingMore(false)
    }
  }

  const toggleReplies = async (comment) => {
    const commentId = comment.id
    const willExpand = !expandedReplies[commentId]
    setExpandedReplies((current) => ({ ...current, [commentId]: willExpand }))
    if (willExpand && !repliesByComment[commentId]) {
      try {
        const result = await youtubeCommentApi.replies(commentId)
        setRepliesByComment((current) => ({
          ...current,
          [commentId]: result.items || [],
        }))
      } catch (replyError) {
        console.error('返信取得失敗:', replyError)
        setError('返信の取得に失敗しました。')
      }
    }
  }

  const saveComment = async () => {
    const content = newComment.trim()
    if (!content || !mediaId) return
    setLoading(true)
    setError(null)
    try {
      if (editingId) {
        await commentApi.update(editingId, content)
        setEditingId(null)
      } else {
        await commentApi.create(mediaId, content, mediaType)
      }
      setNewComment('')
      await fetchLocalComments()
    } catch (saveError) {
      console.error(editingId ? '更新失敗:' : '投稿失敗:', saveError)
      setError(editingId ? 'コメントの更新に失敗しました。' : 'コメントの投稿に失敗しました。')
    } finally {
      setLoading(false)
    }
  }

  const startEdit = (comment) => {
    setEditingId(comment.id)
    setNewComment(comment.content)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setNewComment('')
  }

  const deleteComment = async (commentId) => {
    if (!window.confirm('本当に削除しますか？')) return
    setLoading(true)
    setError(null)
    try {
      await commentApi.remove(commentId)
      await fetchLocalComments()
    } catch (deleteError) {
      console.error('削除失敗:', deleteError)
      setError('コメントの削除に失敗しました。')
    } finally {
      setLoading(false)
    }
  }

  const visibleComments = useMemo(() => {
    if (!isYouTube) return comments
    if (sourceFilter === 'local') return comments
    if (sourceFilter === 'youtube') return youtubeComments
    return [...comments, ...youtubeComments].sort((a, b) =>
      new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime(),
    )
  }, [comments, youtubeComments, sourceFilter, isYouTube])

  return {
    comments: visibleComments,
    newComment,
    setNewComment,
    editingId,
    loading,
    loadingMore,
    error,
    saveComment,
    startEdit,
    cancelEdit,
    deleteComment,
    sourceFilter,
    setSourceFilter,
    youtubeOrder,
    setYoutubeOrder,
    isYouTube,
    loadMore,
    hasMore: Boolean(nextPageToken),
    repliesByComment,
    expandedReplies,
    toggleReplies,
  }
}
