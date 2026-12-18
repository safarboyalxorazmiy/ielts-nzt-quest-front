import { ICONS, type IconName } from './icons';

/** Decorative inline icon (the label lives on the button). */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return <svg className={className ? `ico ${className}` : 'ico'} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />;
}
