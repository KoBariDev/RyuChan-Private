import { useState, useEffect } from 'react'
import ImageIcon from 'lucide-react/dist/esm/icons/image';
import type { Photo } from '@/data/albums'

export const VARIANT_LABELS: Record<string, string> = { '1x1': '1:1', '4x3': '4:3', '4x5': '4:5', '9x16': '9:16' }
export const VARIANT_OPTIONS: Photo['variant'][] = ['1x1', '4x3', '4x5', '9x16']

export type Tab = 'info' | 'photos'

export function AdminThumbnail({ src, alt, onLoadDimensions }: { src: string, alt: string, onLoadDimensions?: (w: number, h: number) => void }) {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  // Reset state when src changes
  useEffect(() => {
    setLoaded(false)
    setError(false)
  }, [src])

  return (
    <div className="w-[100px] h-[100px] rounded-lg overflow-hidden bg-base-300 shrink-0 my-[15px] relative">
      {!loaded && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-base-200/50 backdrop-blur-[2px] z-10">
          <span className="loading loading-infinity w-8 text-primary/80"></span>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-base-300 flex-col gap-1 text-base-content/40 text-xs">
          <ImageIcon className="w-5 h-5 opacity-50" />
          <span>失效</span>
        </div>
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`w-full h-full object-cover transition-opacity duration-300 ${loaded && !error ? 'opacity-100' : 'opacity-0'}`}
        onLoad={(e) => {
          setLoaded(true)
          if (onLoadDimensions) {
            onLoadDimensions(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)
          }
        }}
        onError={() => { setLoaded(true); setError(true) }}
      />
    </div>
  )
}
