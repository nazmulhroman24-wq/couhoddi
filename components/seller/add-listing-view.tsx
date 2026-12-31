'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Send,
  CheckCircle2,
  Loader2,
  UserCheck,
  MapPin,
  ImagePlus,
  FileUp,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Lock,
  Smartphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DISTRICTS, DIVISIONS } from '@/lib/data'
import {
  POSSESSION_CODES,
  getDistrictLabel,
  getDivisionLabel,
  getPossessionLabel,
  getUpazilaLabel,
  toBanglaDigits,
  useLanguage,
} from '@/lib/i18n'
import { useAuth } from '@/lib/use-auth'
import {
  createListing,
  generateListingId,
  updateListingMedia,
  uploadListingDocs,
  uploadListingPhotos,
} from '@/lib/firestore'
import type { SizeUnit } from '@/lib/types'
import { cn, normalizeDigits } from '@/lib/utils'
import { PhotoUpload } from '@/components/seller/photo-upload'
import { DocumentUpload } from '@/components/seller/document-upload'

type StepNum = 1 | 2 | 3 | 4

function Field({
  id,
  label,
  required,
  hint,
  hintIcon,
  children,
}: {
  id: string
  label: string
  required?: boolean
  hint?: string
  hintIcon?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </Label>
      {children}
      {hint && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {hintIcon}
          <span>{hint}</span>
        </p>
      )}
    </div>
  )
}

function normalizeBdPhone(raw: string): string | null {
  let digits = normalizeDigits(raw).replace(/\D/g, '')
  if (digits.startsWith('880')) digits = digits.slice(3)
  if (digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length !== 10) return null
  return `+880${digits}`
}

export function AddListingView({ onSubmitted }: { onSubmitted?: () => void }) {
  const { lang, t } = useLanguage()
  const { user, getIdToken } = useAuth()

  const [step, setStep] = useState<StepNum>(1)

  const [ownerName, setOwnerName] = useState('')
  const [ownerNid, setOwnerNid] = useState('')
  const [ownerPhone, setOwnerPhone] = useState('')
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [size, setSize] = useState('')
  const [unit, setUnit] = useState<SizeUnit>('shatak')
  const [possession, setPossession] = useState('')
  const [division, setDivision] = useState('')
  const [district, setDistrict] = useState('')
  const [upazila, setUpazila] = useState('')
  const [mouza, setMouza] = useState('')
  const [dagNo, setDagNo] = useState('')
  const [khatianNo, setKhatianNo] = useState('')
  const [mapsLink, setMapsLink] = useState('')
  const [description, setDescription] = useState('')

  const [photoFiles, setPhotoFiles] = useState<File[]>([])
  const [docFiles, setDocFiles] = useState<File[]>([])
  const [uploadKey, setUploadKey] = useState(0)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [errorDetail, setErrorDetail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const draftIdRef = useRef<string | null>(null)

  const stepsMeta = [
    { num: 1 as StepNum, shortLabel: t.seller.stepLabels[0], title: t.seller.step1Title, desc: t.seller.step1Desc, icon: UserCheck },
    { num: 2 as StepNum, shortLabel: t.seller.stepLabels[1], title: t.seller.step2Title, desc: t.seller.step2Desc, icon: MapPin },
    { num: 3 as StepNum, shortLabel: t.seller.stepLabels[2], title: t.seller.step3Title, desc: t.seller.step3Desc, icon: ImagePlus },
    { num: 4 as StepNum, shortLabel: t.seller.stepLabels[3], title: t.seller.step4Title, desc: t.seller.step4Desc, icon: FileUp },
  ]

  const currentMeta = stepsMeta[step - 1]
  const CurrentIcon = currentMeta.icon
  const progressPct = (step / 4) * 100

  function resetForm() {
    setStep(1)
    setOwnerName('')
    setOwnerNid('')
    setOwnerPhone('')
    setTitle('')
    setPrice('')
    setSize('')
    setUnit('shatak')
    setPossession('')
    setDivision('')
    setDistrict('')
    setUpazila('')
    setMouza('')
    setDagNo('')
    setKhatianNo('')
    setMapsLink('')
    setDescription('')
    setPhotoFiles([])
    setDocFiles([])
    setUploadKey((k) => k + 1)
    setError('')
    setErrorDetail('')
    draftIdRef.current = null
  }

  function validateStep(target: StepNum): boolean {
    const missing: string[] = []
    if (target === 1) {
      const nidDigits = normalizeDigits(ownerNid).replace(/\D/g, '')
      const phone = normalizeBdPhone(ownerPhone)
      const numericPrice = Number(price)
      const numericSize = Number(size)
      if (!ownerName.trim()) missing.push(t.seller.ownerLabel)
      if (nidDigits.length < 10 || nidDigits.length > 17) missing.push(t.seller.nidLabel)
      if (!phone) missing.push(t.seller.phoneLabel)
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) missing.push(t.seller.priceLabel)
      if (!Number.isFinite(numericSize) || numericSize <= 0) missing.push(t.seller.sizeLabel)
      if (!possession) missing.push(t.seller.possessionLabel)
    } else if (target === 2) {
      if (!district) missing.push(t.seller.districtLabel)
      if (!upazila) missing.push(t.seller.upazilaLabel)
      if (!mouza.trim()) missing.push(t.seller.mouzaLabel)
      if (!dagNo.trim()) missing.push(t.seller.dagLabel)
      if (!khatianNo.trim()) missing.push(t.seller.khatianLabel)
    } else if (target === 3) {
      if (photoFiles.length === 0) {
        setError(t.seller.photosRequired)
        return false
      }
    } else if (target === 4) {
      if (docFiles.length === 0) {
        setError(t.seller.docsRequired)
        return false
      }
    }

    if (missing.length > 0) {
      setError(`${t.seller.requiredFields} (${missing.join(', ')})`)
      return false
    }
    setError('')
    return true
  }

  function handleNext() {
    if (!validateStep(step)) return
    setStep((prev) => (prev < 4 ? ((prev + 1) as StepNum) : prev))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handlePrev() {
    setError('')
    setStep((prev) => (prev > 1 ? ((prev - 1) as StepNum) : prev))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function jumpToStep(target: StepNum) {
    if (target === step) return
    if (target < step) {
      setError('')
      setStep(target)
      return
    }
    for (let s = step; s < target; s++) {
      if (!validateStep(s as StepNum)) return
    }
    setStep(target)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (step < 4) {
      handleNext()
      return
    }
    if (!user) return

    if (!validateStep(1)) {
      setStep(1)
      return
    }
    if (!validateStep(2)) {
      setStep(2)
      return
    }
    if (!validateStep(3)) {
      setStep(3)
      return
    }
    // Documents are the core paid content — never submit a listing without any PDF.
    if (!validateStep(4)) {
      setStep(4)
      return
    }

    const phone = normalizeBdPhone(ownerPhone)
    const nidDigits = normalizeDigits(ownerNid).replace(/\D/g, '')
    const numericPrice = Number(price)
    const numericSize = Number(size)
    if (!phone) return

    setSubmitting(true)
    setError('')
    setErrorDetail('')
    try {
      const listingId = draftIdRef.current ?? generateListingId()
      if (!draftIdRef.current) {
        await createListing({
          id: listingId,
          title: title.trim(),
          ownerName: ownerName.trim(),
          ownerPhone: phone,
          ownerNid: nidDigits,
          possession,
          price: numericPrice,
          size: numericSize,
          sizeUnit: unit,
          district,
          upazila,
          mouza: mouza.trim(),
          mapsLink: mapsLink.trim(),
          dagNo: dagNo.trim(),
          khatianNo: khatianNo.trim(),
          description: description.trim(),
          images: [],
          docPaths: [],
          submittedBy: user.id,
        })
        draftIdRef.current = listingId
      }

      const idToken = await getIdToken()
      if (!idToken) throw new Error('Not authenticated.')

      const [images, docPaths] = await Promise.all([
        uploadListingPhotos(listingId, photoFiles, idToken),
        uploadListingDocs(listingId, docFiles, idToken),
      ])
      await updateListingMedia(listingId, { images, docPaths })

      draftIdRef.current = null
      onSubmitted?.()
      setSubmitted(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      console.error('Failed to submit listing:', err)
      const code = (err as { code?: string } | null)?.code
      setError(code === 'permission-denied' ? t.seller.submitPermissionError : t.seller.submitError)
      setErrorDetail(err instanceof Error ? err.message : '')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-20 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-primary">
          <CheckCircle2 className="size-9" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">{t.seller.submittedTitle}</h1>
        <p className="leading-relaxed text-muted-foreground">{t.seller.submittedDesc}</p>
        <Button
          variant="outline"
          size="lg"
          onClick={() => {
            resetForm()
            setSubmitted(false)
          }}
        >
          {t.seller.addAnother}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <section className="border-b border-border/60 bg-[radial-gradient(ellipse_75%_65%_at_12%_12%,rgba(16,185,129,0.12),transparent_65%),radial-gradient(ellipse_60%_55%_at_92%_85%,rgba(245,158,11,0.08),transparent_65%),linear-gradient(180deg,#f6fbf9_0%,#ffffff_100%)]">
        <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 py-10 md:px-6 md:py-12">
          <h1 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            {t.seller.headingStart}{' '}
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 bg-clip-text text-transparent">
              {t.seller.headingHighlight}
            </span>
          </h1>
          <p className="max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground md:text-base">
            {t.seller.pageDesc}
          </p>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
        {/* Stepper & progress card */}
        <div className="flex flex-col gap-5 rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
              {t.seller.stepOf(step)}
            </span>
            <span className="text-sm font-bold text-foreground">{currentMeta.title}</span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <ol className="grid grid-cols-4 gap-2" aria-label="Form steps">
            {stepsMeta.map((item) => {
              const active = step === item.num
              const completed = step > item.num
              const labelNum = lang === 'bn' ? toBanglaDigits(item.num) : String(item.num)
              return (
                <li key={item.num} className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => jumpToStep(item.num)}
                    aria-current={active ? 'step' : undefined}
                    className="group flex flex-col items-center gap-2 focus-visible:outline-2"
                  >
                    <span
                      className={cn(
                        'flex size-9 items-center justify-center rounded-full border text-sm font-bold transition-all',
                        active
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25 ring-4 ring-primary/15'
                          : completed
                            ? 'border-primary bg-secondary text-primary'
                            : 'border-border bg-card text-muted-foreground group-hover:border-primary/40',
                      )}
                    >
                      {completed ? <Check className="size-4" strokeWidth={2.5} aria-hidden="true" /> : labelNum}
                    </span>
                    <span
                      className={cn(
                        'text-xs font-medium transition-colors',
                        active
                          ? 'font-bold text-primary'
                          : completed
                            ? 'text-foreground'
                            : 'text-muted-foreground',
                      )}
                    >
                      {item.shortLabel}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>

        {/* Active step form card */}
        <form
          className="flex flex-col gap-6 rounded-2xl border border-border/80 bg-card p-5 shadow-xs sm:p-7"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="flex items-start gap-3.5 border-b border-border/70 pb-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <CurrentIcon className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 className="text-lg font-bold text-foreground">{currentMeta.title}</h2>
              <p className="text-sm text-muted-foreground">{currentMeta.desc}</p>
            </div>
          </div>

          {/* Step 1: Identity & Price */}
          <div className={step === 1 ? 'flex flex-col gap-5' : 'hidden'}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="owner"
                label={t.seller.ownerLabel}
                required
                hint={t.seller.ownerHint}
                hintIcon={<FileText className="size-3.5 shrink-0 text-primary/70" aria-hidden="true" />}
              >
                <Input
                  id="owner"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder={t.seller.ownerPlaceholder}
                  autoComplete="name"
                  className="h-10 rounded-lg"
                />
              </Field>
              <Field id="nid" label={t.seller.nidLabel} required>
                <Input
                  id="nid"
                  inputMode="numeric"
                  value={ownerNid}
                  onChange={(e) => setOwnerNid(e.target.value)}
                  placeholder={t.seller.nidPlaceholder}
                  className="h-10 rounded-lg font-mono"
                />
              </Field>
            </div>

            <Field
              id="phone"
              label={t.seller.phoneLabel}
              required
              hint={t.seller.phoneHint}
              hintIcon={<Lock className="size-3.5 shrink-0 text-amber-500" aria-hidden="true" />}
            >
              <div className="flex gap-2">
                <div className="flex h-10 items-center rounded-lg border border-input bg-muted/60 px-3 font-mono text-sm text-muted-foreground">
                  +880
                </div>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="17XX XXX XXX"
                  autoComplete="tel-national"
                  className="h-10 flex-1 rounded-lg font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 shrink-0 rounded-lg border-primary/30 bg-secondary/40 text-primary"
                  disabled
                >
                  <Smartphone className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.seller.verifyOtpBtn}</span>
                </Button>
              </div>
            </Field>

            <Field id="title" label={t.seller.titleLabel}>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.seller.titlePlaceholder}
                className="h-10 rounded-lg"
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="price" label={t.seller.priceLabel} required>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="4500000"
                  className="h-10 rounded-lg font-mono"
                />
              </Field>
              <Field id="size" label={t.seller.sizeLabel} required>
                <div className="flex gap-2">
                  <Input
                    id="size"
                    type="number"
                    min={0}
                    step="0.01"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    placeholder="5"
                    className="h-10 flex-1 rounded-lg font-mono"
                  />
                  <Select
                    items={[
                      { label: t.seller.unitShatak, value: 'shatak' },
                      { label: t.seller.unitAcre, value: 'acre' },
                    ]}
                    value={unit}
                    onValueChange={(v) => setUnit((v as SizeUnit) ?? 'shatak')}
                  >
                    <SelectTrigger aria-label={t.seller.sizeLabel} className="h-10 w-28 rounded-lg">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="shatak">{t.seller.unitShatak}</SelectItem>
                      <SelectItem value="acre">{t.seller.unitAcre}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </Field>
            </div>

            <Field id="possession" label={t.seller.possessionLabel} required>
              <Select
                items={POSSESSION_CODES.map((code) => ({
                  label: getPossessionLabel(code, lang),
                  value: code,
                }))}
                value={possession}
                onValueChange={(v) => setPossession((v as string) ?? '')}
              >
                <SelectTrigger id="possession" className="h-10 w-full rounded-lg">
                  <SelectValue placeholder={getPossessionLabel(POSSESSION_CODES[0], lang)} />
                </SelectTrigger>
                <SelectContent>
                  {POSSESSION_CODES.map((code) => (
                    <SelectItem key={code} value={code}>
                      {getPossessionLabel(code, lang)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          {/* Step 2: Location & Land Records */}
          <div className={step === 2 ? 'flex flex-col gap-5' : 'hidden'}>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field id="s-division" label={t.seller.divisionLabel} required>
                <Select
                  items={Object.keys(DIVISIONS).map((div) => ({
                    label: getDivisionLabel(div, lang),
                    value: div,
                  }))}
                  value={division}
                  onValueChange={(v) => {
                    setDivision((v as string) ?? '')
                    setDistrict('')
                    setUpazila('')
                  }}
                >
                  <SelectTrigger id="s-division" className="h-10 w-full rounded-lg">
                    <SelectValue placeholder={t.seller.divisionPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(DIVISIONS).map((div) => (
                      <SelectItem key={div} value={div}>
                        {getDivisionLabel(div, lang)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="s-district" label={t.seller.districtLabel} required>
                <Select
                  items={(DIVISIONS[division] ?? []).map((d) => ({
                    label: getDistrictLabel(d, lang),
                    value: d,
                  }))}
                  value={district}
                  onValueChange={(v) => {
                    setDistrict((v as string) ?? '')
                    setUpazila('')
                  }}
                  disabled={!division}
                >
                  <SelectTrigger id="s-district" className="h-10 w-full rounded-lg">
                    <SelectValue
                      placeholder={division ? t.seller.districtPlaceholder : t.seller.districtSelectFirst}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {(DIVISIONS[division] ?? []).map((d) => (
                      <SelectItem key={d} value={d}>
                        {getDistrictLabel(d, lang)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="s-upazila" label={t.seller.upazilaLabel} required>
                <Select
                  items={(DISTRICTS[district] ?? []).map((u) => ({ label: getUpazilaLabel(u, lang), value: u }))}
                  value={upazila}
                  onValueChange={(v) => setUpazila((v as string) ?? '')}
                  disabled={!district}
                >
                  <SelectTrigger id="s-upazila" className="h-10 w-full rounded-lg">
                    <SelectValue placeholder={district ? t.seller.upazilaPlaceholder : t.seller.upazilaSelectFirst} />
                  </SelectTrigger>
                  <SelectContent>
                    {(DISTRICTS[district] ?? []).map((u) => (
                      <SelectItem key={u} value={u}>
                        {getUpazilaLabel(u, lang)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="mouza" label={t.seller.mouzaLabel} required>
                <Input
                  id="mouza"
                  value={mouza}
                  onChange={(e) => setMouza(e.target.value)}
                  placeholder={t.seller.mouzaPlaceholder}
                  className="h-10 rounded-lg"
                />
              </Field>
              <Field id="map" label={t.seller.mapLabel} hint={t.seller.mapHint}>
                <Input
                  id="map"
                  type="url"
                  value={mapsLink}
                  onChange={(e) => setMapsLink(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className="h-10 rounded-lg"
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="dag" label={t.seller.dagLabel} required>
                <Input
                  id="dag"
                  value={dagNo}
                  onChange={(e) => setDagNo(e.target.value)}
                  placeholder={t.seller.dagPlaceholder}
                  className="h-10 rounded-lg font-mono"
                />
              </Field>
              <Field id="khatian" label={t.seller.khatianLabel} required>
                <Input
                  id="khatian"
                  value={khatianNo}
                  onChange={(e) => setKhatianNo(e.target.value)}
                  placeholder={t.seller.khatianPlaceholder}
                  className="h-10 rounded-lg font-mono"
                />
              </Field>
            </div>

            <Field id="description" label={t.seller.descriptionLabel}>
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.seller.descriptionPlaceholder}
                className="w-full rounded-lg border border-input bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </Field>
          </div>

          {/* Step 3: Photos (kept mounted to preserve selections across steps) */}
          <div className={step === 3 ? 'block' : 'hidden'}>
            <PhotoUpload key={`photos-${uploadKey}`} onChange={setPhotoFiles} />
          </div>

          {/* Step 4: Documents PDF (kept mounted to preserve selections across steps) */}
          <div className={step === 4 ? 'block' : 'hidden'}>
            <DocumentUpload key={`docs-${uploadKey}`} onChange={setDocFiles} />
          </div>

          {error && (
            <div
              role="alert"
              className="flex flex-col gap-1 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              <p>{error}</p>
              {errorDetail && (
                <p className="font-mono text-xs break-words opacity-80" dir="ltr">
                  {errorDetail}
                </p>
              )}
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
            {step > 1 ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-11 rounded-xl px-5"
                onClick={handlePrev}
                disabled={submitting}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t.seller.prevBtn}
              </Button>
            ) : (
              <span />
            )}

            {step < 4 ? (
              <Button
                key="wizard-next"
                type="button"
                size="lg"
                className="h-11 rounded-xl px-7 font-semibold shadow-sm shadow-primary/25"
                onClick={(e) => {
                  // Without this, React reuses the same <button> node for the submit
                  // button on step 4 and flips its type to "submit" during this click,
                  // so the browser's default action submits the form immediately
                  // (skipping the PDF step).
                  e.preventDefault()
                  handleNext()
                }}
              >
                {t.seller.nextBtn}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                key="wizard-submit"
                type="submit"
                size="lg"
                className="h-11 rounded-xl px-7 font-semibold shadow-sm shadow-primary/25"
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
                {submitting ? t.seller.submitting : t.seller.submitBtn}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
