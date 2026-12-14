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

export interface EmbedMetadata {
  title?: string
  author?: string
  thumbnailUrl?: string
}

function oembedEndpoint(info: EmbedInfo, rawUrl: string): string | null {
  const encoded = encodeURIComponent(rawUrl.trim())
  switch (info.provider) {
    case 'youtube':
      return `https://www.youtube.com/oembed?url=${encoded}&format=json`
    case 'vimeo':
      return `https://vimeo.com/api/oembed.json?url=${encoded}`
    case 'tiktok':
      return `https://www.tiktok.com/oembed?url=${encoded}`
    case 'dailymotion':
      return `https://www.dailymotion.com/services/oembed?url=${encoded}&format=json`
    default:
      return null
  }
}

async function fetchJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    return (await res.json()) as Record<string, unknown>
  } catch {
    return null
  }
}

function mapOembedResponse(data: Record<string, unknown>): EmbedMetadata | null {
  const title = typeof data.title === 'string' ? data.title : undefined
  const author =
    typeof data.author_name === 'string'
      ? data.author_name
      : typeof data.author === 'string'
        ? data.author
        : undefined
  const thumbnailUrl =
    typeof data.thumbnail_url === 'string' ? data.thumbnail_url : undefined
  if (!title && !author && !thumbnailUrl) return null
  return { title, author, thumbnailUrl }
}

export async function fetchEmbedMetadata(
  rawUrl: string,
): Promise<EmbedMetadata | null> {
  const info = getEmbedInfo(rawUrl)
  if (!info) return null

  const endpoint = oembedEndpoint(info, rawUrl)
  if (endpoint) {
    const data = await fetchJson(endpoint)
    if (data) {
      const mapped = mapOembedResponse(data)
      if (mapped) return mapped
    }
  }

  // Generic oEmbed fallback (covers providers without a dedicated endpoint
  // and Facebook, which has no public oEmbed).
  const fallback = await fetchJson(
    `https://noembed.com/embed?url=${encodeURIComponent(rawUrl.trim())}`,
  )
  return fallback ? mapOembedResponse(fallback) : null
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
