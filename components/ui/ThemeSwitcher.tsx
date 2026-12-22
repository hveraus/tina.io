import { Moon, Sun } from 'lucide-react';
import { SegmentedToggle } from './SegmentedToggle';

export type Theme = 'light' | 'dark';

/** The parent decides where the theme choice lives. */
export const ThemeSwitcher = ({
  value,
  onChange,
}: {
  value: Theme | null;
  onChange: (theme: Theme) => void;
}) => (
  <SegmentedToggle<Theme>
    label="Color theme"
    options={[
      { value: 'light', label: 'Light', icon: <Sun className="size-4" /> },
      { value: 'dark', label: 'Dark', icon: <Moon className="size-4" /> },
    ]}
    value={value}
    onChange={onChange}
    fill
  />
);
