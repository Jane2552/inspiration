import { saveAs } from 'file-saver'
import JSZip from 'jszip'

export type ArtworkFile = { id: string; dataUrl: string; date: string }

function dataUrlToJpegBlob(dataUrl: string) {
  return new Promise<Blob>((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth || 1
      canvas.height = image.naturalHeight || 1
      const context = canvas.getContext('2d')
      if (!context) {
        reject(new Error('Canvas is unavailable'))
        return
      }
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0)
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Failed to encode JPEG'))
      }, 'image/jpeg', 0.92)
    }
    image.onerror = () => reject(new Error('Failed to load image'))
    image.src = dataUrl
  })
}

function artworkFilename(date: string, index: number) {
  const value = new Date(date)
  const stamp = Number.isNaN(value.getTime()) ? 'undated' : `${value.getFullYear()}${String(value.getMonth() + 1).padStart(2, '0')}${String(value.getDate()).padStart(2, '0')}`
  return `artwork-${stamp}-${String(index + 1).padStart(2, '0')}.jpg`
}

export async function downloadArtworkJpeg(artwork: ArtworkFile, index: number) {
  const blob = await dataUrlToJpegBlob(artwork.dataUrl)
  saveAs(blob, artworkFilename(artwork.date, index))
}

export async function downloadArtworksZip(artworks: ArtworkFile[]) {
  const zip = new JSZip()
  for (const [index, artwork] of artworks.entries()) {
    zip.file(artworkFilename(artwork.date, index), await dataUrlToJpegBlob(artwork.dataUrl))
  }
  const blob = await zip.generateAsync({ type: 'blob' })
  saveAs(blob, 'artworks.zip')
}
