const ROLE_MAP = {
  kind: 'Child',
  ouder: 'Parent',
  admin: 'Admin',
}

export async function loginUser(email, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password }),
  })
  if (res.status === 401) throw new Error('Onjuist e-mailadres of wachtwoord.')
  if (!res.ok) throw new Error('Inloggen is mislukt. Probeer het later opnieuw.')
  return res.json()
}

export async function logoutUser() {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  })
}

export async function fetchCurrentUser() {
  const res = await fetch('/api/auth/me', {
    credentials: 'include',
  })
  if (!res.ok) return null
  return res.json()
}

export async function createUser(form) {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      username: form.username,
      email: form.email,
      password: form.password,
      birthDate: form.birthdate,
      phoneNumber: form.phoneNumber,
      address: form.address,
      role: ROLE_MAP[form.role] ?? 'Parent',
    }),
  })

  if (res.status === 401 || res.status === 403) {
    throw new Error('Alleen een administrator mag accounts aanmaken.')
  }
  if (res.status === 400) {
    const data = await res.json().catch(() => null)
    const details = Array.isArray(data)
      ? data.join(' ')
      : data?.errors
        ? Object.values(data.errors).flat().join(' ')
        : null
    throw new Error(details || 'Controleer de ingevulde gegevens.')
  }
  if (!res.ok) {
    throw new Error('Account aanmaken is mislukt. Probeer het later opnieuw.')
  }
  return res.json()
}
