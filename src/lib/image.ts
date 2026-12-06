/** Kecilkan foto dari kamera HP (bisa 5–10MB) jadi JPEG ±100–200KB. */
export async function kompresFoto(file: File, maxSisi = 1080, kualitas = 0.75): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null)
  let w: number, h: number, src: CanvasImageSource
  if (bmp) {
    w = bmp.width
    h = bmp.height
    src = bmp
  } else {
    const img = new Image()
    img.src = URL.createObjectURL(file)
    await img.decode()
    w = img.naturalWidth
    h = img.naturalHeight
    src = img
  }
  const skala = Math.min(1, maxSisi / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * skala)
  canvas.height = Math.round(h * skala)
  canvas.getContext('2d')!.drawImage(src, 0, 0, canvas.width, canvas.height)
  return await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('Gagal kompres foto'))), 'image/jpeg', kualitas),
  )
}
