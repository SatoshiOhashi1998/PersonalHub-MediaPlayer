import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { mediaApi } from '../../../services/api/mediaApi.js'
import { youtubeApi } from '../../../services/api/youtubeApi.js'
import { MEDIA_TYPES } from '../../../domain/mediaTypes.js'
import { useYouTubeSearchStore } from '../../../stores/youtubeSearchStore.js'

const LIMIT = 45

const normalizeDirpath = (value = '') =>
  String(value)
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')

const getDirectoryPrefixes = (dirpath) => {
  const normalized = normalizeDirpath(dirpath)
  if (!normalized) return []

  const segments = normalized.split('/').filter(Boolean)
  return segments.map((_, index) => segments.slice(0, index + 1).join('/'))
}

export function useMediaLibrary() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const searchType = searchParams.get('search_type') || 'default'
  const selectedDirpath = normalizeDirpath(searchParams.get('dirpath') || '')
  const page = Math.max(Number.parseInt(searchParams.get('page') || '1', 10) || 1, 1)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const cachedQuery = useYouTubeSearchStore((state) => state.query)
  const cachedItems = useYouTubeSearchStore((state) => state.items)
  const setSearchResults = useYouTubeSearchStore((state) => state.setSearchResults)

  useEffect(() => {
    let cancelled = false

    const fetchMedia = async () => {
      setLoading(true)
      setError(null)

      try {
        if (searchType === MEDIA_TYPES.YOUTUBE) {
          if (!query) {
            if (!cancelled) setItems([])
            return
          }

          if (cachedQuery === query) {
            if (!cancelled) setItems(cachedItems)
            return
          }

          const youtubeItems = await youtubeApi.search(query)

          if (!cancelled) {
            setSearchResults(query, youtubeItems)
            setItems(youtubeItems)
          }
          return
        }

        if (query.trim()) {
          const searchResults = await mediaApi.search(query.trim(), searchType)
          if (!cancelled) setItems(searchResults)
          return
        }

        const [videos, audios] = await Promise.all([
          mediaApi.getVideos(),
          mediaApi.getAudios(),
        ])

        if (!cancelled) setItems([...videos, ...audios])
      } catch (fetchError) {
        console.error('データ取得エラー:', fetchError)
        if (!cancelled) {
          setError('メディアデータの取得に失敗しました。')
          setItems([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchMedia()
    return () => {
      cancelled = true
    }
  }, [query, searchType])

  const directories = useMemo(() => {
    if (searchType === MEDIA_TYPES.YOUTUBE) return []

    const availableItems = items.filter((item) => {
      if (searchType === MEDIA_TYPES.VIDEO) return item.type === MEDIA_TYPES.VIDEO
      if (searchType === MEDIA_TYPES.AUDIO) return item.type === MEDIA_TYPES.AUDIO
      return item.type === MEDIA_TYPES.VIDEO || item.type === MEDIA_TYPES.AUDIO
    })

    const directorySet = new Set()
    availableItems.forEach((item) => {
      getDirectoryPrefixes(item.dirpath).forEach((path) => directorySet.add(path))
    })

    return [...directorySet]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
      .map((path) => ({
        value: path,
        depth: path.split('/').length - 1,
        label: path.split('/').at(-1),
      }))
  }, [items, searchType])

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.toLocaleLowerCase()
    const normalizedSelectedDirpath = selectedDirpath.toLocaleLowerCase()

    return items.filter((item) => {
      // YouTube API検索は従来どおりフロント側でもタイトルを絞り込む。
      // ローカルメディア検索はPersonalHub側でタイトル・チャンネル・タグを検索済み。
      if (
        searchType === MEDIA_TYPES.YOUTUBE &&
        !(item.filetitle || '').toLocaleLowerCase().includes(normalizedQuery)
      ) return false

      if (searchType === MEDIA_TYPES.VIDEO && item.type !== MEDIA_TYPES.VIDEO) return false
      if (searchType === MEDIA_TYPES.AUDIO && item.type !== MEDIA_TYPES.AUDIO) return false
      if (searchType === MEDIA_TYPES.YOUTUBE && item.type !== MEDIA_TYPES.YOUTUBE) return false

      if (normalizedSelectedDirpath) {
        const itemDirpath = normalizeDirpath(item.dirpath).toLocaleLowerCase()
        const matchesDirectory =
          itemDirpath === normalizedSelectedDirpath ||
          itemDirpath.startsWith(`${normalizedSelectedDirpath}/`)
        if (!matchesDirectory) return false
      }

      return true
    })
  }, [items, query, searchType, selectedDirpath])

  const totalPages = Math.ceil(filteredItems.length / LIMIT) || 1
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * LIMIT
  const currentItems = filteredItems.slice(startIndex, startIndex + LIMIT)

  const handlePageChange = (nextPage) => {
    const params = new URLSearchParams(searchParams)
    if (nextPage === 1) params.delete('page')
    else params.set('page', String(nextPage))
    setSearchParams(params)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDirectoryChange = (nextDirpath) => {
    const params = new URLSearchParams(searchParams)
    if (nextDirpath) params.set('dirpath', nextDirpath)
    else params.delete('dirpath')
    params.delete('page')
    setSearchParams(params)
  }

  return {
    query,
    searchType,
    selectedDirpath,
    directories,
    page: currentPage,
    items: currentItems,
    totalPages,
    loading,
    error,
    handlePageChange,
    handleDirectoryChange,
  }
}
