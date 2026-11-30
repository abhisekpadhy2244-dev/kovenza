/** Asks Cloudinary for a web-friendly, resized version of an uploaded image. */
export function optimizedImage(url: string, width = 1200): string {
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width}/`);
  }
  return url;
}