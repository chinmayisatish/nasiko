import { KeyRound, Mail, Phone, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import { Input } from '@nasiko/ui/primitives/input'
import { Label } from '@nasiko/ui/primitives/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@nasiko/ui/primitives/select'
import { useRegisterAccount, useSendOtp, useVerifyOtp } from './api'
import { Panel, SwitchSafeShell } from './SwitchSafeShell'

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+65', label: 'Singapore (+65)' },
] as const

export function SwitchSafeAuthPage() {
  const [channel, setChannel] = useState<'email' | 'phone'>('email')
  const [mode, setMode] = useState<'signin' | 'signup' | 'recover'>('signin')
  const [email, setEmail] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [phoneDigits, setPhoneDigits] = useState('')
  const [password, setPassword] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const registerMut = useRegisterAccount()
  const sendOtpMut = useSendOtp()
  const verifyOtpMut = useVerifyOtp()

  const target =
    channel === 'email' ? email.trim().toLowerCase() : `${countryCode}${phoneDigits.trim()}`

  const handleSendOtp = () => {
    setErrorMsg('')
    setStatusMsg('')
    if (!target || (channel === 'phone' && phoneDigits.trim().length < 7)) {
      setErrorMsg('Please enter a valid email address or mobile number.')
      return
    }
    const purpose = mode === 'recover' ? 'reset' : mode === 'signup' ? 'verify' : 'login'
    const dispatchOtp = () => {
      sendOtpMut.mutate(
        { target, purpose },
        {
          onSuccess: () => {
            setOtpSent(true)
            setStatusMsg(`Verification code sent to ${target}.`)
          },
          onError: (err) =>
            setErrorMsg(
              err instanceof Error && err.message
                ? err.message
                : 'Could not send verification code. Ensure OTP delivery provider is configured.',
            ),
        },
      )
    }

    if (mode === 'signup') {
      if (password && password.length < 8) {
        setErrorMsg('Password must be at least 8 characters.')
        return
      }
      registerMut.mutate(
        channel === 'email'
          ? { email: target, password: password || undefined }
          : { phone_e164: target, password: password || undefined },
        {
          onSuccess: dispatchOtp,
          onError: (err) =>
            setErrorMsg(
              err instanceof Error && err.message
                ? err.message
                : 'Registration failed. Account may already exist.',
            ),
        },
      )
      return
    }
    dispatchOtp()
  }

  const handleVerifyOtp = () => {
    setErrorMsg('')
    if (otpCode.trim().length < 4) {
      setErrorMsg('Please enter the verification code.')
      return
    }
    verifyOtpMut.mutate(
      { target, code: otpCode.trim() },
      {
        onSuccess: () => setStatusMsg('Verified and signed in successfully.'),
        onError: (err) =>
          setErrorMsg(
            err instanceof Error && err.message ? err.message : 'Invalid or expired verification code.',
          ),
      },
    )
  }

  return (
    <SwitchSafeShell
      title="Account Sign In & Verification"
      subtitle="Sign in or register using your email address or international mobile phone number."
      provenance="catalog"
    >
      <div className="mx-auto max-w-md">
        <Panel className="space-y-5 border-red-500/30 p-6">
          {/* Mode Switch */}
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
            {(
              [
                { id: 'signin', label: 'Sign In' },
                { id: 'signup', label: 'Create Account' },
                { id: 'recover', label: 'Recover' },
              ] as const
            ).map((m) => (
              <Button
                key={m.id}
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setMode(m.id)
                  setOtpSent(false)
                  setErrorMsg('')
                }}
                className={cn(
                  'h-8 rounded-lg text-xs font-medium',
                  mode === m.id
                    ? 'bg-red-600 text-white hover:bg-red-600 hover:text-white'
                    : 'text-zinc-400 hover:text-white',
                )}
              >
                {m.label}
              </Button>
            ))}
          </div>

          {/* Email vs Phone Channel */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setChannel('email')
                setOtpSent(false)
              }}
              className={cn(
                'h-9 gap-2 rounded-lg text-xs',
                channel === 'email'
                  ? 'border-red-500 bg-red-950/40 text-white'
                  : 'border-white/10 bg-black/30 text-zinc-400',
              )}
            >
              <Mail className="h-3.5 w-3.5" />
              Email Address
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setChannel('phone')
                setOtpSent(false)
              }}
              className={cn(
                'h-9 gap-2 rounded-lg text-xs',
                channel === 'phone'
                  ? 'border-red-500 bg-red-950/40 text-white'
                  : 'border-white/10 bg-black/30 text-zinc-400',
              )}
            >
              <Phone className="h-3.5 w-3.5" />
              Phone Number
            </Button>
          </div>

          {channel === 'email' ? (
            <div>
              <Label htmlFor="auth-email" className="mb-1 block text-xs text-zinc-400">
                Email Address
              </Label>
              <Input
                id="auth-email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-100"
              />
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              <div className="col-span-2">
                <Label htmlFor="auth-country" className="mb-1 block text-xs text-zinc-400">
                  Country
                </Label>
                <Select value={countryCode} onValueChange={setCountryCode}>
                  <SelectTrigger
                    id="auth-country"
                    className="h-9 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-100"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_CODES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-3">
                <Label htmlFor="auth-phone" className="mb-1 block text-xs text-zinc-400">
                  Mobile Number
                </Label>
                <Input
                  id="auth-phone"
                  type="tel"
                  placeholder="9876543210"
                  value={phoneDigits}
                  onChange={(e) => setPhoneDigits(e.target.value)}
                  className="h-9 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-100"
                />
              </div>
            </div>
          )}

          {mode !== 'recover' ? (
            <div>
              <Label htmlFor="auth-password" className="mb-1 block text-xs text-zinc-400">
                Password (optional for OTP sign-in, min 8 chars for signup)
              </Label>
              <Input
                id="auth-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-9 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-100"
              />
            </div>
          ) : null}

          {otpSent ? (
            <div className="space-y-3 rounded-lg border border-white/10 bg-black/30 p-3">
              <Label htmlFor="auth-otp" className="block text-xs text-zinc-300">
                Enter 6-Digit Verification Code
              </Label>
              <Input
                id="auth-otp"
                type="text"
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                className="h-9 rounded-lg border-white/10 bg-black/40 font-mono text-xs text-zinc-100"
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={handleVerifyOtp}
                  className="flex-1 gap-1.5 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verify Code
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSendOtp}
                  className="rounded-lg border-white/10 bg-white/5 text-xs text-zinc-300"
                >
                  Resend
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              onClick={handleSendOtp}
              className="w-full gap-2 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 py-2.5 text-xs font-semibold text-white hover:brightness-110"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {mode === 'recover' ? 'Send Recovery Code' : 'Continue with Verification Code'}
            </Button>
          )}

          {errorMsg ? <p className="text-xs text-red-400">{errorMsg}</p> : null}
          {statusMsg ? <p className="text-xs text-emerald-400">{statusMsg}</p> : null}
        </Panel>
      </div>
    </SwitchSafeShell>
  )
}
