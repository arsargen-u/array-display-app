// Phase 1: PIN stored in localStorage. Phase 2: replace with Supabase auth.

const PIN_KEY = 'supervisorPin'

export const supervisorAuth = {
  getPin() { return localStorage.getItem(PIN_KEY) || '' },
  setPin(pin) {
    if (pin.trim()) localStorage.setItem(PIN_KEY, pin.trim())
    else localStorage.removeItem(PIN_KEY)
  },
  verify(input) {
    const pin = supervisorAuth.getPin()
    return pin.length > 0 && input === pin
  },
  hasPin() { return supervisorAuth.getPin().length > 0 },
}
