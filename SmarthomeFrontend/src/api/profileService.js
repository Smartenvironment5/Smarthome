import { get } from './apiClient.js'

// Backend (ProfileEndpoints): gegevens van de ingelogde gebruiker
export const fetchProfile = () => get('/profile')
