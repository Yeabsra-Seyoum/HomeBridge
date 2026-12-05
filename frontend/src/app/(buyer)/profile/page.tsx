import SettingsWorkspace from '@/features/setting/component/SettingsWorkspace';
import MobileAccountPage from '@/components/layout/MobileAccountPage';

export default function ProfilePage() {
  return <>
    <div className="max-[767px]:hidden"><SettingsWorkspace /></div>
    <div className="hidden max-[767px]:block"><MobileAccountPage /></div>
  </>;
}
