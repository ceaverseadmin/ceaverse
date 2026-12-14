export interface EmbedInfo {
  provider: 'youtube' | 'vimeo' | 'tiktok' | 'dailymotion' | 'facebook'
  providerLabel: string
  embedUrl: string
  thumbnailUrl?: string
}

function parseUrl(url: string): URL | null {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

function youtubeEmbedId(url: URL): string | null {
  const host = url.hostname.replace(/^(www\.|m\.)/, '')
  const parts = url.pathname.split('/').filter(Boolean)

  if (host === 'youtu.be') {
    return parts[0] || null
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (parts[0] === 'watch') {
      return url.searchParams.get('v')
    }
    if (['shorts', 'live', 'embed'].includes(parts[0]) && parts[1]) {
      return parts[1]
    }
  }
  return null
}

export function getEmbedInfo(rawUrl: string | null | undefined): EmbedInfo | null {
  if (!rawUrl) return null
  const url = parseUrl(rawUrl.trim())
  if (!url || !['http:', 'https:'].includes(url.protocol)) return null

  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '').toLowerCase()
  const parts = url.pathname.split('/').filter(Boolean)

  // YouTube
  const ytId = youtubeEmbedId(url)
  if (ytId) {
    return {
      provider: 'youtube',
      providerLabel: 'YouTube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    }
  }

  // Vimeo
  if (host === 'vimeo.com' && parts[0] && /^\d+$/.test(parts[0])) {
    return {
      provider: 'vimeo',
      providerLabel: 'Vimeo',
      embedUrl: `https://player.vimeo.com/video/${parts[0]}`,
    }
  }

  // TikTok — /@user/video/{id}
  if (host === 'tiktok.com' && parts.includes('video') && parts.length >= 3) {
    const videoId = parts[parts.length - 1]
    return {
      provider: 'tiktok',
      providerLabel: 'TikTok',
      embedUrl: `https://www.tiktok.com/embed/v2/${videoId}`,
    }
  }

  // Dailymotion — /video/{id}
  if (host === 'dailymotion.com' && parts[0] === 'video' && parts[1]) {
    return {
      provider: 'dailymotion',
      providerLabel: 'Dailymotion',
      embedUrl: `https://www.dailymotion.com/embed/video/${parts[1]}`,
    }
  }

  // Facebook — /videos/{id}, /watch/?v={id}, /{page}/videos/{id}
  if (host === 'facebook.com' || host === 'fb.watch') {
    const v = url.searchParams.get('v')
    if (v) {
      return {
        provider: 'facebook',
        providerLabel: 'Facebook',
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(rawUrl.trim())}`,
      }
    }
    if (parts.includes('videos') && parts.length >= 2) {
      return {
        provider: 'facebook',
        providerLabel: 'Facebook',
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(rawUrl.trim())}`,
      }
    }
  }

  return null
}
