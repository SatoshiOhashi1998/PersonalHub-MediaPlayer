import { create } from 'zustand'

export const usePlaybackStore = create((set) => ({
  currentMedia: null,
  seekRequest: null,
  playbackInfo: {
    currentTime: 0,
    isLive: false,
  },

  setCurrentMedia: (media) => set({ currentMedia: media }),

  setPlaybackInfo: (playbackInfo) => set({
    playbackInfo: {
      currentTime: Math.max(Number(playbackInfo?.currentTime) || 0, 0),
      isLive: Boolean(playbackInfo?.isLive),
    },
  }),

  requestSeek: (seconds) =>
    set((state) => ({
      seekRequest: {
        seconds: Number(seconds),
        token: (state.seekRequest?.token || 0) + 1,
      },
    })),
}))
