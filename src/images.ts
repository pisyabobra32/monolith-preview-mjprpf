// The standalone build injects all seven original files as data URIs.
declare const __OFFLINE_IMAGES__: Record<string, string>

export function photo(name: string) {
  return import.meta.env.MODE === 'portable'
    ? __OFFLINE_IMAGES__[name]!
    : `${import.meta.env.BASE_URL}images/${name}.webp`
}
