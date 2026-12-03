import { get } from './apiClient.js'

export const POLL_MS = 30000


export const fetchLatest = () => get('/devices/latest')


export const fetchTelemetry = async (deviceId) =>
  (await get(`/devices/${encodeURIComponent(deviceId)}/telemetry`)).measurements.toReversed()
