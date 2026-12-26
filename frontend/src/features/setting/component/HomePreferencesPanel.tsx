import Link from 'next/link';
import { AppBox } from '@/components/Blocks/Box';

/** Preferences are edited in one place, so recommendations always use them. */
export default function HomePreferencesPanel() {
  return (
    <AppBox
      bordered
      radius="xl"
      padding={6}
      className="max-w-[960px] border-base-content/10 shadow-sm"
    >
      <h1 className="text-base font-bold text-base-content">
        Home preferences
      </h1>
      <p className="mt-1 text-sm text-base-content/60">
        Your budget, areas, property types, bedrooms and size decide which homes
        we recommend to you.
      </p>
      <Link href="/preferences" className="btn btn-primary btn-sm mt-5">
        Edit home preferences
      </Link>
    </AppBox>
  );
}
