'use client';

import {
  Building2,
  CircleCheck,
  Lock,
  Mail,
  MapPin,
  RotateCw,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Skeleton } from '@/components/Blocks/Skeleton';
import { useAuthContext } from '@/providers/AuthProvider';
import { registerAgent } from '@/features/auth/actions/auth';
import { AuthField, PasswordField } from '@/features/auth/components/AuthField';
import { AuthShell } from '@/features/auth/components/AuthShell';
import { FormBanner } from '@/features/auth/components/FormBanner';
import { PhonePrefix } from '@/features/auth/components/PhonePrefix';
import { SubmitButton } from '@/features/auth/components/SubmitButton';
import {
  GENERIC_ERROR,
  mapAuthError,
  type AuthErrorView,
} from '@/features/auth/lib/auth-errors';
import {
  fieldErrorsFrom,
  focusFirstError,
  type FieldErrors,
} from '@/features/auth/lib/form-errors';
import { ROLE_HOME } from '@/features/auth/lib/role-home';
import { PASSWORD_MESSAGE } from '@/features/auth/schemas/register';
import {
  listApprovedCompanies,
  type ApprovedCompany,
} from '../actions/companies';
import {
  agentRegisterSchema,
  type AgentRegisterField,
  type AgentRegisterValues,
} from '../schemas/register';

const FIELD_ORDER: AgentRegisterField[] = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'password',
  'companyId',
  'terms',
];
const fieldId = (field: AgentRegisterField) => `agent-${field}`;

const EMPTY: AgentRegisterValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  companyId: '',
  terms: false,
};

type CompaniesState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; companies: ApprovedCompany[] };

// Validate one field on blur. The password is checked only on submit.
function validateField(
  field: AgentRegisterField,
  values: AgentRegisterValues,
) {
  if (field === 'password') return undefined;
  const result = agentRegisterSchema.shape[field].safeParse(values[field]);
  return result.success ? undefined : result.error.issues[0]?.message;
}

export function AgentRegisterForm() {
  const { reload } = useAuthContext();

  const [values, setValues] = useState<AgentRegisterValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<AgentRegisterField>>({});
  const [banner, setBanner] =
    useState<Extract<AuthErrorView, { type: 'banner' }>>();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<{ company?: ApprovedCompany }>();

  const [companies, setCompanies] = useState<CompaniesState>({
    status: 'loading',
  });
  const [query, setQuery] = useState('');

  async function loadCompanies() {
    setCompanies({ status: 'loading' });
    try {
      const result = await listApprovedCompanies();
      setCompanies(
        result.ok
          ? { status: 'ready', companies: result.companies }
          : { status: 'error', message: result.message },
      );
    } catch {
      setCompanies({ status: 'error', message: GENERIC_ERROR });
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    void loadCompanies();
  }, []);

  const companyList = useMemo(
    () => (companies.status === 'ready' ? companies.companies : []),
    [companies],
  );
  const visibleCompanies = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return companyList;
    return companyList.filter((company) =>
      `${company.legalName} ${company.address ?? ''}`
        .toLowerCase()
        .includes(needle),
    );
  }, [companyList, query]);
  const selectedCompany = companyList.find(
    (company) => company.id === values.companyId,
  );

  function update<K extends AgentRegisterField>(
    field: K,
    value: AgentRegisterValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field])
      setErrors((current) => ({ ...current, [field]: undefined }));
    if (field === 'email' && banner?.kind === 'email-in-use')
      setBanner(undefined);
  }

  function blur(field: AgentRegisterField) {
    const value = values[field];
    if (typeof value === 'string' && value.trim() === '') return;
    setErrors((current) => ({
      ...current,
      [field]: validateField(field, values),
    }));
  }

  function showFieldError(field: AgentRegisterField, message: string) {
    const next = { [field]: message };
    setErrors(next);
    focusFirstError(FIELD_ORDER, next, fieldId);
  }

  function showError(view: AuthErrorView) {
    if (view.type === 'banner') {
      setBanner(view);
      return;
    }
    showFieldError(view.field, view.message);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setBanner(undefined);

    const parsed = agentRegisterSchema.safeParse(values);
    if (!parsed.success) {
      const next = fieldErrorsFrom<AgentRegisterField>(parsed.error);
      setErrors(next);
      focusFirstError(FIELD_ORDER, next, fieldId);
      return;
    }
    setErrors({});
    setSubmitting(true);

    const data = parsed.data;
    try {
      const result = await registerAgent({
        fullName: `${data.firstName} ${data.lastName}`,
        email: data.email,
        password: data.password,
        phone: `+251${data.phone}`,
        companyId: data.companyId,
      });
      if (!result.ok) {
        setSubmitting(false);
        const { status, details, message } = result.error;
        const first = details?.[0] ?? message;
        const companyProblem =
          status === 404 ||
          (status === 400 &&
            (first.startsWith('companyId') || /approved company/i.test(first)));
        if (companyProblem) {
          // The company disappeared or is no longer approved: refresh the list.
          update('companyId', '');
          void loadCompanies();
          showFieldError(
            'companyId',
            'This company is no longer available. Choose another one.',
          );
          return;
        }
        showError(mapAuthError(result.error, 'sign-up'));
        return;
      }
      await reload();
      // No router.refresh(): /register is guest-only, so a refresh would
      // redirect the new agent before they see this confirmation.
      setSent({ company: selectedCompany });
    } catch {
      setSubmitting(false);
      showError({ type: 'banner', kind: 'generic', message: GENERIC_ERROR });
    }
  }

  if (sent) {
    return <RequestSent company={sent.company} />;
  }

  return (
    <AuthShell
      cardClassName="max-w-2xl"
      headerAside={
        <p className="text-sm text-base-content/65">
          Have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Log in
          </Link>
        </p>
      }
    >
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Join HomeBridge as an agent
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-base-content/65 sm:text-base">
        Create your account and choose the company you work for. You can list
        homes and chat with buyers once that company confirms you.
      </p>

      <div className="mt-7 grid gap-7">
        {banner && (
          <FormBanner title={banner.message}>
            {banner.kind === 'email-in-use' && (
              <>
                <Link
                  href={`/login?email=${encodeURIComponent(values.email.trim())}`}
                  className="font-semibold text-error underline"
                >
                  Log in instead
                </Link>{' '}
                or use another email.
              </>
            )}
          </FormBanner>
        )}

        <form noValidate onSubmit={submit} className="grid gap-7">
          {/* Section 1: the agent */}
          <section aria-labelledby="agent-details-heading" className="grid gap-4">
            <SectionHeading
              id="agent-details-heading"
              title="Your details"
              description="Buyers see your name. Your company uses your phone number to confirm you."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <AuthField
                id={fieldId('firstName')}
                label="First name"
                autoComplete="given-name"
                value={values.firstName}
                error={errors.firstName}
                readOnly={submitting}
                onChange={(event) => update('firstName', event.target.value)}
                onBlur={() => blur('firstName')}
              />
              <AuthField
                id={fieldId('lastName')}
                label="Last name"
                autoComplete="family-name"
                value={values.lastName}
                error={errors.lastName}
                readOnly={submitting}
                onChange={(event) => update('lastName', event.target.value)}
                onBlur={() => blur('lastName')}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <AuthField
                id={fieldId('email')}
                label="Work email"
                type="email"
                inputMode="email"
                autoComplete="email"
                icon={Mail}
                placeholder="name@company.et"
                value={values.email}
                error={errors.email}
                invalid={banner?.kind === 'email-in-use'}
                readOnly={submitting}
                onChange={(event) => update('email', event.target.value)}
                onBlur={() => blur('email')}
              />
              <AuthField
                id={fieldId('phone')}
                label="Mobile number"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                leading={<PhonePrefix />}
                placeholder="91 234 5678"
                value={values.phone}
                error={errors.phone}
                readOnly={submitting}
                onChange={(event) => update('phone', event.target.value)}
                onBlur={() => blur('phone')}
              />
            </div>

            <PasswordField
              id={fieldId('password')}
              label="Password"
              autoComplete="new-password"
              icon={Lock}
              value={values.password}
              error={errors.password}
              hint={errors.password ? undefined : PASSWORD_MESSAGE}
              readOnly={submitting}
              onChange={(event) => update('password', event.target.value)}
            />
          </section>

          {/* Section 2: the company */}
          <section aria-labelledby="agent-company-heading" className="grid gap-4">
            <SectionHeading
              id="agent-company-heading"
              title="Your company"
              description="Only companies verified by HomeBridge are listed."
            />

            <CompanyPicker
              state={companies}
              companies={visibleCompanies}
              hasAny={companyList.length > 0}
              query={query}
              onQueryChange={setQuery}
              selectedId={values.companyId}
              onSelect={(id) => update('companyId', id)}
              onRetry={() => void loadCompanies()}
              error={errors.companyId}
              disabled={submitting}
            />
          </section>

          <div className="grid gap-1.5">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-base-content/80">
              <input
                id={fieldId('terms')}
                type="checkbox"
                className={`checkbox checkbox-sm checkbox-primary mt-0.5 ${errors.terms ? 'border-error' : ''}`}
                checked={values.terms}
                disabled={submitting}
                aria-invalid={errors.terms ? true : undefined}
                aria-describedby={
                  errors.terms ? 'agent-terms-message' : undefined
                }
                onChange={(event) => update('terms', event.target.checked)}
              />
              <span>
                I agree to the{' '}
                <a
                  href="/about#trust-and-safety"
                  className="font-semibold text-primary hover:underline"
                >
                  Terms of Service
                </a>{' '}
                and{' '}
                <a
                  href="/about#trust-and-safety"
                  className="font-semibold text-primary hover:underline"
                >
                  Privacy Policy
                </a>
                , and confirm I work for the company I chose.
              </span>
            </label>
            {errors.terms && (
              <p id="agent-terms-message" className="text-sm text-error">
                {errors.terms}
              </p>
            )}
          </div>

          <SubmitButton
            loading={submitting}
            loadingLabel="Creating your account…"
          >
            Create agent account
          </SubmitButton>
        </form>

        <p className="text-center text-sm text-base-content/65">
          Registering a company?{' '}
          <Link
            href="/register/company"
            className="font-semibold text-primary hover:underline"
          >
            Register your company
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

function SectionHeading({
  id,
  title,
  description,
}: {
  id: string;
  title: string;
  description: string;
}) {
  return (
    <div className="border-b border-base-content/10 pb-3">
      <h2 id={id} className="text-base font-bold text-base-content">
        {title}
      </h2>
      <p className="mt-0.5 text-xs text-base-content/60">{description}</p>
    </div>
  );
}

function CompanyPicker({
  state,
  companies,
  hasAny,
  query,
  onQueryChange,
  selectedId,
  onSelect,
  onRetry,
  error,
  disabled,
}: {
  state: CompaniesState;
  companies: ApprovedCompany[];
  hasAny: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  selectedId: string;
  onSelect: (id: string) => void;
  onRetry: () => void;
  error?: string;
  disabled: boolean;
}) {
  const messageId = 'agent-companyId-message';

  if (state.status === 'loading') {
    return (
      <div className="grid gap-2" aria-busy="true" aria-label="Loading companies">
        <Skeleton className="h-12 w-full rounded-field" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error/30 bg-error/5 px-4 py-3.5">
        <p className="text-sm text-base-content/80">{state.message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="btn btn-sm btn-ghost gap-1.5 text-primary"
        >
          <RotateCw size={15} aria-hidden />
          Try again
        </button>
      </div>
    );
  }

  if (!hasAny) {
    return (
      <div className="rounded-xl border border-dashed border-base-content/20 bg-base-200/40 px-5 py-6 text-center">
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-primary/10 text-primary">
          <Building2 size={20} aria-hidden />
        </span>
        <p className="mt-3 text-sm font-semibold text-base-content">
          No verified companies yet
        </p>
        <p className="mt-1 text-xs text-base-content/60">
          Your company has to register and be approved before you can join it.
        </p>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2.5">
      <AuthField
        id="agent-company-search"
        label="Find your company"
        type="search"
        icon={Search}
        placeholder="Search by name or area"
        value={query}
        readOnly={disabled}
        onChange={(event) => onQueryChange(event.target.value)}
      />

      <div
        id="agent-companyId"
        role="radiogroup"
        aria-label="Company"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? messageId : undefined}
        tabIndex={-1}
        className={`grid max-h-72 grid-cols-[minmax(0,1fr)] gap-2 overflow-y-auto rounded-xl p-0.5 outline-none ${error ? 'ring-2 ring-error/40' : ''}`}
      >
        {companies.length === 0 ? (
          <p className="px-1 py-4 text-center text-sm text-base-content/60">
            No company matches &ldquo;{query.trim()}&rdquo;.
          </p>
        ) : (
          companies.map((company) => {
            const checked = company.id === selectedId;
            return (
              <label
                key={company.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                  checked
                    ? 'border-primary bg-primary/5'
                    : 'border-base-content/15 hover:border-primary/50 hover:bg-base-200/40'
                }`}
              >
                <input
                  type="radio"
                  name="companyId"
                  value={company.id}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => onSelect(company.id)}
                  className="radio radio-sm radio-primary"
                />
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Building2 size={18} aria-hidden />
                </span>
                <span className="min-w-0 grow">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-base-content">
                      {company.legalName}
                    </span>
                    <CircleCheck
                      size={14}
                      className="shrink-0 text-success"
                      aria-label="Verified"
                    />
                  </span>
                  {company.address && (
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-base-content/60">
                      <MapPin size={12} className="shrink-0" aria-hidden />
                      <span className="truncate">{company.address}</span>
                    </span>
                  )}
                </span>
                <span className="hidden shrink-0 text-xs text-base-content/55 sm:block">
                  {company.activeListingsCount}{' '}
                  {company.activeListingsCount === 1 ? 'listing' : 'listings'}
                </span>
              </label>
            );
          })
        )}
      </div>

      {error && (
        <p id={messageId} className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}

function RequestSent({ company }: { company?: ApprovedCompany }) {
  const name = company?.legalName ?? 'your company';
  return (
    <AuthShell>
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-success/15 text-success">
          <CircleCheck size={28} aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
          Request sent to {name}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-base-content/65 sm:text-base">
          Your account is <strong className="text-base-content">pending</strong>{' '}
          until {name} confirms that you work there. You can sign in any time to
          check your status.
        </p>
        <Link
          href={ROLE_HOME.AGENT}
          className="btn btn-primary mt-7 h-11 rounded-lg px-6 text-sm font-semibold shadow-none"
        >
          See my verification status
        </Link>
      </div>
    </AuthShell>
  );
}
