const urls = new WeakMap<Blob, string>();
const released = new FinalizationRegistry<string>((url) => URL.revokeObjectURL(url));

/** One address per photo, released when the photo is no longer in use. */
export function photoUrl(photo: Blob) {
  let url = urls.get(photo);
  if (!url) {
    url = URL.createObjectURL(photo);
    urls.set(photo, url);
    released.register(photo, url);
  }
  return url;
}
