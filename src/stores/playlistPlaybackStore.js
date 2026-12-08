import { create } from 'zustand'

export const usePlaylistPlaybackStore = create((set) => ({
  playlistId: null,
  playlistName: '',
  items: [],
  currentIndex: -1,

  startPlaylist: (playlist, currentIndex = 0) => set({
    playlistId: playlist.id,
    playlistName: playlist.name || '',
    items: playlist.items || [],
    currentIndex,
  }),

  setCurrentIndex: (currentIndex) => set((state) => {
    if (currentIndex < 0 || currentIndex >= state.items.length) return state
    return { currentIndex }
  }),

  clearPlaylist: () => set({
    playlistId: null,
    playlistName: '',
    items: [],
    currentIndex: -1,
  }),
}))
