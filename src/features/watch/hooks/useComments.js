import { useCallback, useEffect, useMemo, useState } from 'react'
import { commentApi } from '../../../services/api/commentApi.js'
import { youtubeCommentApi } from '../../../services/api/youtubeCommentApi.js'

export function useComments(mediaId, mediaType, enabled = true, isLive = false, isLiveKnown = false) {
  const [comments, setComments] = useState([])
  const [youtubeComments, setYoutubeComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingYouTube, setLoadingYouTube] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [sourceFilter, setSourceFilter] = useState('all')
  const [youtubeOrder, setYoutubeOrder] = useState('relevance')
  const [youtubeLoaded, setYoutubeLoaded] = useState(false)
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

  const fetchYouTubeComments = useCallback(async ({ reset = true, pageToken, forceRefresh = false } = {}) => {
    if (!mediaId || !isYouTube) return
    const result = await youtubeCommentApi.list(mediaId, {
      order: youtubeOrder,
      pageToken,
      forceRefresh,
    })
    const mapped = (result.items || []).map((comment) => ({
      ...comment,
      source: 'youtube',
      content: comment.text_display || comment.text_original || '',
      created_at: comment.published_at,
      reply_count: Number(comment.total_reply_count || 0),
    }))
    setYoutubeComments((current) => reset ? mapped : [...current, ...mapped])
    setNextPageToken(result.pagination?.next_page_token || null)
    setYoutubeLoaded(true)
  }, [mediaId, isYouTube, youtubeOrder])

  // Reset and load local comments independently of YouTube live detection.
  useEffect(() => {
    setComments([])
    setYoutubeComments([])
    setYoutubeLoaded(false)
    setRepliesByComment({})
    setExpandedReplies({})
    setNextPageToken(null)
    setError(null)

    if (!mediaId || !enabled) return undefined
    let cancelled = false

    setLoading(true)
    commentApi.list(mediaId)
      .then((data) => {
        if (!cancelled) {
          setComments(data.map((comment) => ({
            ...comment,
            source: 'local',
            content: comment.content,
            created_at: comment.created_at,
          })))
        }
      })
      .catch((fetchError) => {
        console.error('ローカルコメント取得失敗:', fetchError)
        if (!cancelled) setError('ローカルコメントの取得に失敗しました。')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [mediaId, enabled])

  // Do not call the YouTube Data API until the player has classified the media.
  // Live streams are skipped because they may not have an available comment thread.
  const canFetchYouTubeComments = isYouTube && isLiveKnown && !isLive

  useEffect(() => {
    if (!mediaId || !enabled || !canFetchYouTubeComments) {
      setYoutubeComments([])
      setYoutubeLoaded(false)
      setNextPageToken(null)
      setLoadingYouTube(false)
      return undefined
    }

    let cancelled = false
    setLoadingYouTube(true)
    fetchYouTubeComments({ reset: true })
      .catch((fetchError) => {
        console.error('YouTubeコメント取得失敗:', fetchError)
        if (!cancelled) setError('YouTubeコメントの取得に失敗しました。')
      })
      .finally(() => {
        if (!cancelled) setLoadingYouTube(false)
      })

    return () => { cancelled = true }
  }, [mediaId, enabled, canFetchYouTubeComments, fetchYouTubeComments])

  const loadYouTubeComments = async () => {
    if (!canFetchYouTubeComments || loadingYouTube) return
    setLoadingYouTube(true)
    setError(null)
    try {
      await fetchYouTubeComments({ reset: true, forceRefresh: true })
    } catch (fetchError) {
      console.error('YouTubeコメント取得失敗:', fetchError)
      setError('YouTubeコメントの取得に失敗しました。')
    } finally {
      setLoadingYouTube(false)
    }
  }

  const loadMore = async () => {
    if (!canFetchYouTubeComments || !nextPageToken || loadingMore || !youtubeLoaded) return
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
    return [...comments, ...youtubeComments]
  }, [comments, youtubeComments, sourceFilter, isYouTube])

  return {
    comments: visibleComments,
    newComment,
    setNewComment,
    editingId,
    loading,
    loadingYouTube,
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
    youtubeLoaded,
    canFetchYouTubeComments,
    loadYouTubeComments,
    loadMore,
    hasMore: Boolean(nextPageToken),
    repliesByComment,
    expandedReplies,
    toggleReplies,
  }
}
