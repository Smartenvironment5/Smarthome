export async function get(path) {
  const res = await fetch(`/api${path}`)
  if (!res.ok) throw new Error(`Backend gaf status ${res.status}`)
  return res.json()
}
