import { SegmentedControl } from "./SegmentedControl";

export type ChannelTab = "favorites" | "explore";

interface ChannelTabBarProps {
  active: ChannelTab;
  onChange: (tab: ChannelTab) => void;
}

export function ChannelTabBar({ active, onChange }: ChannelTabBarProps) {
  return (
    <SegmentedControl
      value={active}
      onChange={onChange}
      options={[
        { value: "favorites", label: "Favorites" },
        { value: "explore", label: "Explore" },
      ]}
    />
  );
}
