'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Send, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DISTRICTS } from '@/lib/data'
import {
  POSSESSION_CODES,
  getDistrictLabel,
  getPossessionLabel,
  getUpazilaLabel,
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
import { normalizeDigits } from '@/lib/utils'
import { PhotoUpload } from '@/components/seller/photo-upload'
import { DocumentUpload } from '@/components/seller/document-upload'

function FormSection({
  step,
  stepLabel,
  title,
  description,
  children,
}: {
  step: number
  stepLabel: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="grid gap-6 rounded-lg border bg-card p-5 md:grid-cols-3 md:p-6" aria-labelledby={`section-${step}`}>
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium text-primary">{stepLabel}</span>
        <h2 id={`section-${step}`} className="font-semibold">
          {title}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-col gap-4 md:col-span-2">{children}</div>
    </section>
  )
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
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

  const [ownerName, setOwnerName] = useState('')
  const [ownerNid, setOwnerNid] = useState('')
  const [ownerPhone, setOwnerPhone] = useState('')
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [size, setSize] = useState('')
  const [unit, setUnit] = useState<SizeUnit>('shatak')
  const [possession, setPossession] = useState('')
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
  // Reuse the same listing ID if a previous attempt created the doc but failed during upload.
  const draftIdRef = useRef<string | null>(null)

  function resetForm() {
    setOwnerName('')
    setOwnerNid('')
    setOwnerPhone('')
    setTitle('')
    setPrice('')
    setSize('')
    setUnit('shatak')
    setPossession('')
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) return

    const phone = normalizeBdPhone(ownerPhone)
    const nidDigits = normalizeDigits(ownerNid).replace(/\D/g, '')
    const numericPrice = Number(price)
    const numericSize = Number(size)

    const invalidFields: string[] = []
    if (!ownerName.trim()) invalidFields.push(t.seller.ownerLabel)
    if (nidDigits.length < 10 || nidDigits.length > 17) invalidFields.push(t.seller.nidLabel)
    if (!phone) invalidFields.push(t.seller.phoneLabel)
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) invalidFields.push(t.seller.priceLabel)
    if (!Number.isFinite(numericSize) || numericSize <= 0) invalidFields.push(t.seller.sizeLabel)
    if (!possession) invalidFields.push(t.seller.possessionLabel)
    if (!district) invalidFields.push(t.seller.districtLabel)
    if (!upazila) invalidFields.push(t.seller.upazilaLabel)
    if (!mouza.trim()) invalidFields.push(t.seller.mouzaLabel)
    if (!dagNo.trim()) invalidFields.push(t.seller.dagLabel)
    if (!khatianNo.trim()) invalidFields.push(t.seller.khatianLabel)

    if (invalidFields.length > 0) {
      setError(`${t.seller.requiredFields} (${invalidFields.join(', ')})`)
      return
    }
    if (!phone) return
    if (photoFiles.length === 0) {
      setError(t.seller.photosRequired)
      return
    }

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
        // Only reuse this ID on retry once the listing document actually exists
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
      setError(t.seller.submitError)
      setErrorDetail(err instanceof Error ? err.message : '')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-20 text-center">
        <CheckCircle2 className="size-12 text-primary" aria-hidden="true" />
        <h1 className="text-2xl font-semibold tracking-tight">{t.seller.submittedTitle}</h1>
        <p className="leading-relaxed text-muted-foreground">{t.seller.submittedDesc}</p>
        <Button
          variant="outline"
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
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:px-6 md:py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">{t.seller.pageTitle}</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">{t.seller.pageDesc}</p>
      </div>

      <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
        <FormSection
          step={1}
          stepLabel={t.seller.stepOf(1)}
          title={t.seller.step1Title}
          description={t.seller.step1Desc}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="owner" label={t.seller.ownerLabel}>
              <Input
                id="owner"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder={t.seller.ownerPlaceholder}
                autoComplete="name"
                className="h-9"
              />
            </Field>
            <Field id="nid" label={t.seller.nidLabel}>
              <Input
                id="nid"
                inputMode="numeric"
                required
                value={ownerNid}
                onChange={(e) => setOwnerNid(e.target.value)}
                placeholder={t.seller.nidPlaceholder}
                className="h-9 font-mono"
              />
            </Field>
          </div>
          <Field id="phone" label={t.seller.phoneLabel} hint={t.seller.phoneHint}>
            <div className="flex gap-2">
              <div className="flex h-9 items-center rounded-lg border bg-muted px-3 font-mono text-sm text-muted-foreground">
                +880
              </div>
              <Input
                id="phone"
                type="tel"
                inputMode="numeric"
                required
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                placeholder="17XX XXX XXX"
                autoComplete="tel-national"
                className="h-9 flex-1 font-mono"
              />
              <Button type="button" variant="outline" className="h-9 shrink-0" disabled>
                {t.seller.verifyOtpBtn}
              </Button>
            </div>
          </Field>
          <Field id="title" label={t.seller.titleLabel}>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.seller.titlePlaceholder}
              className="h-9"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="price" label={t.seller.priceLabel}>
              <Input
                id="price"
                type="number"
                min={0}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="4500000"
                className="h-9"
              />
            </Field>
            <Field id="size" label={t.seller.sizeLabel}>
              <div className="flex gap-2">
                <Input
                  id="size"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  placeholder="5"
                  className="h-9 flex-1"
                />
                <Select
                  items={[
                    { label: t.seller.unitShatak, value: 'shatak' },
                    { label: t.seller.unitAcre, value: 'acre' },
                  ]}
                  value={unit}
                  onValueChange={(v) => setUnit((v as SizeUnit) ?? 'shatak')}
                >
                  <SelectTrigger aria-label={t.seller.sizeLabel} className="h-9 w-28">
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
          <Field id="possession" label={t.seller.possessionLabel}>
            <Select
              items={POSSESSION_CODES.map((code) => ({
                label: getPossessionLabel(code, lang),
                value: code,
              }))}
              value={possession}
              onValueChange={(v) => setPossession((v as string) ?? '')}
            >
              <SelectTrigger id="possession" className="h-9 w-full">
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
        </FormSection>

        <FormSection
          step={2}
          stepLabel={t.seller.stepOf(2)}
          title={t.seller.step2Title}
          description={t.seller.step2Desc}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="s-district" label={t.seller.districtLabel}>
              <Select
                items={Object.keys(DISTRICTS).map((d) => ({ label: getDistrictLabel(d, lang), value: d }))}
                value={district}
                onValueChange={(v) => {
                  setDistrict((v as string) ?? '')
                  setUpazila('')
                }}
              >
                <SelectTrigger id="s-district" className="h-9 w-full">
                  <SelectValue placeholder={t.seller.districtPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(DISTRICTS).map((d) => (
                    <SelectItem key={d} value={d}>
                      {getDistrictLabel(d, lang)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="s-upazila" label={t.seller.upazilaLabel}>
              <Select
                items={(DISTRICTS[district] ?? []).map((u) => ({ label: getUpazilaLabel(u, lang), value: u }))}
                value={upazila}
                onValueChange={(v) => setUpazila((v as string) ?? '')}
                disabled={!district}
              >
                <SelectTrigger id="s-upazila" className="h-9 w-full">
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="mouza" label={t.seller.mouzaLabel}>
              <Input
                id="mouza"
                required
                value={mouza}
                onChange={(e) => setMouza(e.target.value)}
                placeholder={t.seller.mouzaPlaceholder}
                className="h-9"
              />
            </Field>
            <Field id="map" label={t.seller.mapLabel} hint={t.seller.mapHint}>
              <Input
                id="map"
                type="url"
                value={mapsLink}
                onChange={(e) => setMapsLink(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className="h-9"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="dag" label={t.seller.dagLabel}>
              <Input
                id="dag"
                required
                value={dagNo}
                onChange={(e) => setDagNo(e.target.value)}
                placeholder={t.seller.dagPlaceholder}
                className="h-9 font-mono"
              />
            </Field>
            <Field id="khatian" label={t.seller.khatianLabel}>
              <Input
                id="khatian"
                required
                value={khatianNo}
                onChange={(e) => setKhatianNo(e.target.value)}
                placeholder={t.seller.khatianPlaceholder}
                className="h-9 font-mono"
              />
            </Field>
          </div>
          <Field id="description" label={t.seller.descriptionLabel}>
            <textarea
              id="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.seller.descriptionPlaceholder}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </Field>
        </FormSection>

        <FormSection
          step={3}
          stepLabel={t.seller.stepOf(3)}
          title={t.seller.step3Title}
          description={t.seller.step3Desc}
        >
          <PhotoUpload key={`photos-${uploadKey}`} onChange={setPhotoFiles} />
        </FormSection>

        <FormSection
          step={4}
          stepLabel={t.seller.stepOf(4)}
          title={t.seller.step4Title}
          description={t.seller.step4Desc}
        >
          <DocumentUpload key={`docs-${uploadKey}`} onChange={setDocFiles} />
        </FormSection>

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-1 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <p>{error}</p>
            {errorDetail && (
              <p className="font-mono text-xs break-words opacity-80" dir="ltr">
                {errorDetail}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button type="button" variant="ghost" disabled>
            {t.seller.saveDraft}
          </Button>
          <Button type="submit" size="lg" className="h-11 px-6" disabled={submitting}>
            {submitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send aria-hidden="true" />
            )}
            {submitting ? t.seller.submitting : t.seller.submitBtn}
          </Button>
        </div>
      </form>
    </div>
  )
}
