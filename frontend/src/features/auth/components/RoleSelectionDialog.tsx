import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { AppModal } from '@/components/Blocks/Modals';

const ROLES: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
}[] = [
  {
    href: '/register/agent',
    icon: BriefcaseBusiness,
    title: 'Register as an Agent',
    description: 'Join an existing real estate company as an agent.',
  },
  {
    href: '/register/company',
    icon: Building2,
    title: 'Register as a Company',
    description: 'Register your real estate company and manage your team.',
  },
];

interface RoleSelectionDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Lets agents and companies go straight to their own registration form. */
export function RoleSelectionDialog({
  open,
  onClose,
}: RoleSelectionDialogProps) {
  return (
    <AppModal
      open={open}
      onClose={onClose}
      title="How would you like to register?"
      size="lg"
    >
      <ul className="grid auto-rows-fr gap-3">
        {ROLES.map(({ href, icon: Icon, title, description }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex h-full items-center gap-4 rounded-xl border border-base-300 bg-base-100 p-4 outline-offset-2 transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon size={22} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-base-content">
                  {title}
                </span>
                <span className="mt-0.5 block text-sm text-base-content/70">
                  {description}
                </span>
              </span>
              <ArrowRight
                size={18}
                aria-hidden
                className="shrink-0 text-base-content/60 transition group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transform-none"
              />
            </Link>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onClose}
        className="btn btn-ghost btn-sm mx-auto mt-4 flex rounded-lg"
      >
        Back to buyer registration
      </button>
    </AppModal>
  );
}
