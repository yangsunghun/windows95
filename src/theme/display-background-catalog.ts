/** Installed Win95 wallpaper bitmap file names under `public/wallpapers/`. */

export type WallpaperId =
  | 'none'
  | 'black-thatch'
  | 'blue-rivets'
  | 'bubbles'
  | 'carved-stone'
  | 'circles'
  | 'clouds'
  | 'forest'
  | 'gold-weave'
  | 'houndstooth'
  | 'metal-links'
  | 'pinstripe'
  | 'red-blocks'
  | 'sandstone'
  | 'stitches'
  | 'straw-mat'
  | 'tiles'
  | 'triangles'
  | 'waves'

export const WALLPAPER_OPTIONS: readonly WallpaperId[] = [
  'none',
  'black-thatch',
  'blue-rivets',
  'bubbles',
  'carved-stone',
  'circles',
  'clouds',
  'forest',
  'gold-weave',
  'houndstooth',
  'metal-links',
  'pinstripe',
  'red-blocks',
  'sandstone',
  'stitches',
  'straw-mat',
  'tiles',
  'triangles',
  'waves',
] as const

export const WALLPAPER_IMAGE_SRC: Record<Exclude<WallpaperId, 'none'>, string> = {
  'black-thatch': '/wallpapers/black-thatch.bmp',
  'blue-rivets': '/wallpapers/blue-rivets.bmp',
  bubbles: '/wallpapers/bubbles.bmp',
  'carved-stone': '/wallpapers/carved-stone.bmp',
  circles: '/wallpapers/circles.bmp',
  clouds: '/wallpapers/clouds.bmp',
  forest: '/wallpapers/forest.bmp',
  'gold-weave': '/wallpapers/gold-weave.bmp',
  houndstooth: '/wallpapers/houndstooth.bmp',
  'metal-links': '/wallpapers/metal-links.bmp',
  pinstripe: '/wallpapers/pinstripe.bmp',
  'red-blocks': '/wallpapers/red-blocks.bmp',
  sandstone: '/wallpapers/sandstone.bmp',
  stitches: '/wallpapers/stitches.bmp',
  'straw-mat': '/wallpapers/straw-mat.bmp',
  tiles: '/wallpapers/tiles.bmp',
  triangles: '/wallpapers/triangles.bmp',
  waves: '/wallpapers/waves.bmp',
}

export function getWallpaperImageUrl(wallpaper: WallpaperId): string | null {
  if (wallpaper === 'none') return null
  return WALLPAPER_IMAGE_SRC[wallpaper]
}

/** Migrate legacy wallpaper ids from early builds of this project. */
export function migrateLegacyWallpaperId(value: string): WallpaperId {
  const map: Record<string, WallpaperId> = {
    none: 'none',
    clouds: 'clouds',
    tiles: 'circles',
    bricks: 'red-blocks',
    waves: 'waves',
  }
  if (value in WALLPAPER_IMAGE_SRC || value === 'none') {
    return value as WallpaperId
  }
  return map[value] ?? 'none'
}